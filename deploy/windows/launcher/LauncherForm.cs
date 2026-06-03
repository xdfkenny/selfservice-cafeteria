using System;
using System.Diagnostics;
using System.Drawing;
using System.IO;
using System.Net.Http;
using System.Threading.Tasks;
using System.Windows.Forms;

namespace CafeteriaLauncher;

internal sealed class LauncherForm : Form
{
    private static readonly Color SurfaceColor = Color.FromArgb(30, 30, 46);
    private static readonly Color PanelColor = Color.FromArgb(24, 24, 37);
    private static readonly Color ForegroundColor = Color.FromArgb(205, 214, 244);
    private static readonly Color AccentColor = Color.FromArgb(137, 180, 250);
    private static readonly Color SuccessColor = Color.FromArgb(166, 227, 161);
    private static readonly Color WarningColor = Color.FromArgb(249, 226, 175);
    private static readonly Color ErrorColor = Color.FromArgb(243, 139, 168);

    private readonly BundledAppLayout layout;
    private readonly HttpClient httpClient;
    private readonly Timer statusTimer;
    private readonly Label titleLabel;
    private readonly Label statusLabel;
    private readonly Label appRootLabel;
    private readonly Label endpointLabel;
    private readonly Button startButton;
    private readonly Button stopButton;
    private readonly Button restartButton;
    private readonly Button openButton;
    private readonly Button smokeButton;
    private readonly Button updateButton;
    private readonly Button clearLogButton;
    private readonly RichTextBox logBox;
    private readonly Timer updateTimer;
    private readonly GitHubReleaseUpdater updater;

    private Process appProcess;
    private Process smokeProcess;
    private bool stopRequested;
    private bool restartPending;
    private bool keepServerRunningOnClose;
    private bool updateInProgress;
    private int restartAttempts;

    public LauncherForm()
    {
        layout = BundledAppLayout.Resolve(AppDomain.CurrentDomain.BaseDirectory);
        updater = GitHubReleaseUpdater.FromLayout(layout);
        httpClient = new HttpClient
        {
            Timeout = TimeSpan.FromSeconds(3),
        };

        Text = "Self-Service Cafeteria Launcher";
        Size = new Size(960, 720);
        StartPosition = FormStartPosition.CenterScreen;
        BackColor = SurfaceColor;
        ForeColor = ForegroundColor;
        Font = new Font("Segoe UI", 9F);
        FormBorderStyle = FormBorderStyle.FixedDialog;
        MaximizeBox = false;

        titleLabel = new Label
        {
            Text = "Self-Service Cafeteria Launcher",
            Location = new Point(28, 20),
            Size = new Size(880, 38),
            Font = new Font("Segoe UI", 18F, FontStyle.Bold),
            ForeColor = AccentColor,
        };

        statusLabel = new Label
        {
            Text = "Checking bundled app layout...",
            Location = new Point(30, 72),
            Size = new Size(880, 24),
            Font = new Font("Segoe UI", 10F, FontStyle.Regular),
        };

        appRootLabel = new Label
        {
            Text = string.Empty,
            Location = new Point(30, 104),
            Size = new Size(880, 36),
        };

        endpointLabel = new Label
        {
            Text = string.Empty,
            Location = new Point(30, 140),
            Size = new Size(880, 36),
        };

        startButton = CreateButton("Start", new Point(30, 188), AccentColor);
        startButton.Click += async (_, _) => await StartAppAsync(false);

        stopButton = CreateButton("Stop", new Point(150, 188), ErrorColor);
        stopButton.Click += async (_, _) => await StopAppAsync();

        restartButton = CreateButton("Restart", new Point(270, 188), WarningColor);
        restartButton.Click += async (_, _) => await RestartAppAsync();

        openButton = CreateButton("Open App", new Point(390, 188), SuccessColor);
        openButton.Click += (_, _) => OpenEndpoint();

        smokeButton = CreateButton("Run Smoke", new Point(510, 188), AccentColor);
        smokeButton.Click += async (_, _) => await RunSmokeTestAsync();

        updateButton = CreateButton("Update", new Point(630, 188), SuccessColor);
        updateButton.Click += async (_, _) => await CheckForUpdatesAsync(true);

        clearLogButton = CreateButton("Clear Log", new Point(750, 188), PanelColor);
        clearLogButton.ForeColor = ForegroundColor;
        clearLogButton.Click += (_, _) => logBox.Clear();

        logBox = new RichTextBox
        {
            Location = new Point(30, 240),
            Size = new Size(880, 420),
            BackColor = PanelColor,
            ForeColor = ForegroundColor,
            Font = new Font("Consolas", 9F),
            ReadOnly = true,
            BorderStyle = BorderStyle.FixedSingle,
        };

        Controls.Add(titleLabel);
        Controls.Add(statusLabel);
        Controls.Add(appRootLabel);
        Controls.Add(endpointLabel);
        Controls.Add(startButton);
        Controls.Add(stopButton);
        Controls.Add(restartButton);
        Controls.Add(openButton);
        Controls.Add(smokeButton);
        Controls.Add(updateButton);
        Controls.Add(clearLogButton);
        Controls.Add(logBox);

        statusTimer = new Timer
        {
            Interval = 3000,
        };
        statusTimer.Tick += async (_, _) => await RefreshStatusAsync();

        updateTimer = new Timer
        {
            Interval = (int)Math.Min(int.MaxValue, updater.PollInterval.TotalMilliseconds),
        };
        updateTimer.Tick += async (_, _) => await CheckForUpdatesAsync(false);

        Load += async (_, _) => await OnLoadAsync();
        FormClosing += LauncherForm_FormClosing;
        FormClosed += LauncherForm_FormClosed;
    }

    private async Task OnLoadAsync()
    {
        appRootLabel.Text = $"Bundled app root: {layout.AppRoot}";
        endpointLabel.Text = $"Main endpoint: {layout.BaseUrl}    P2P endpoint: {layout.P2PUrl}";

        try
        {
            layout.Validate();
            Log("Bundled app layout is valid.", SuccessColor);
            Log($"Launcher version: {updater.CurrentVersion}");
            Log($"Node runtime: {layout.NodeExe}");
            Log($"Dependency bootstrap: {layout.FirstRunInstallScript}");
            Log($"Production entrypoint: {layout.EntryScript}");
            Log(updater.Enabled
                ? $"Updates enabled from {updater.SourceDescription} ({(updater.AutoApply ? "auto" : "prompt")})."
                : "Updates are disabled.", updater.Enabled ? ForegroundColor : WarningColor);
            UpdateStatus("Starting bundled app...", AccentColor);
            statusTimer.Start();
            if (updater.Enabled)
            {
                updateTimer.Start();
            }
            await StartAppAsync(true);
            await CheckForUpdatesAsync(false);
        }
        catch (Exception ex)
        {
            UpdateStatus("Bundled app files are missing.", ErrorColor);
            Log(ex.Message, ErrorColor);
            ToggleButtons(false, false, false);
        }
    }

    private void LauncherForm_FormClosing(object sender, FormClosingEventArgs eventArgs)
    {
        statusTimer.Stop();
        StopSmokeProcess();

        if (appProcess == null || appProcess.HasExited || keepServerRunningOnClose)
        {
            return;
        }

        var result = MessageBox.Show(
            "The bundled kiosk app is still running.\n\nDo you want to stop it before closing the launcher?\n\nYes = stop the app and exit\nNo = keep it running and exit\nCancel = stay in the launcher",
            "Close launcher?",
            MessageBoxButtons.YesNoCancel,
            MessageBoxIcon.Question);

        if (result == DialogResult.Cancel)
        {
            eventArgs.Cancel = true;
            statusTimer.Start();
            return;
        }

        if (result == DialogResult.No)
        {
            keepServerRunningOnClose = true;
            return;
        }

        try
        {
            stopRequested = true;
            StopProcessTree(appProcess);
        }
        catch (Exception ex)
        {
            Log(ex.Message, ErrorColor);
        }
    }

    private void LauncherForm_FormClosed(object sender, FormClosedEventArgs eventArgs)
    {
        statusTimer.Dispose();
        updateTimer.Dispose();
        httpClient.Dispose();
        updater.Dispose();
    }

    private Button CreateButton(string text, Point location, Color backColor)
    {
        return new Button
        {
            Text = text,
            Location = location,
            Size = new Size(104, 34),
            BackColor = backColor,
            ForeColor = Color.White,
            FlatStyle = FlatStyle.Flat,
        };
    }

    private async Task StartAppAsync(bool autoStarted)
    {
        if (appProcess != null && !appProcess.HasExited)
        {
            await RefreshStatusAsync();
            return;
        }

        try
        {
            layout.Validate();
            stopRequested = false;
            restartPending = false;
            keepServerRunningOnClose = false;

            UpdateStatus(autoStarted ? "Restarting bundled app..." : "Starting bundled app...", AccentColor);
            await EnsureNodeDependenciesAsync();

            var startInfo = new ProcessStartInfo
            {
                FileName = layout.NodeExe,
                Arguments = Quote(layout.EntryScript),
                WorkingDirectory = layout.AppRoot,
                UseShellExecute = false,
                RedirectStandardOutput = true,
                RedirectStandardError = true,
                CreateNoWindow = true,
            };

            ApplyRuntimeEnvironment(startInfo);

            appProcess = new Process
            {
                StartInfo = startInfo,
                EnableRaisingEvents = true,
            };
            appProcess.OutputDataReceived += (_, eventArgs) =>
            {
                if (eventArgs.Data != null)
                {
                    SafeLog(eventArgs.Data, ForegroundColor);
                }
            };
            appProcess.ErrorDataReceived += (_, eventArgs) =>
            {
                if (eventArgs.Data != null)
                {
                    SafeLog(eventArgs.Data, ErrorColor);
                }
            };
            appProcess.Exited += (_, _) => BeginInvoke((Action)(() => _ = OnAppExitedAsync()));

            if (!appProcess.Start())
            {
                throw new InvalidOperationException("The launcher could not start the bundled app process.");
            }

            appProcess.BeginOutputReadLine();
            appProcess.BeginErrorReadLine();

            Log($"Bundled app process started with PID {appProcess.Id}.", SuccessColor);
            ToggleButtons(true, true, smokeProcess != null && !smokeProcess.HasExited);

            if (await WaitForHealthyAsync(TimeSpan.FromSeconds(20)))
            {
                restartAttempts = 0;
                UpdateStatus($"Bundled app is running and responding at {layout.BaseUrl}.", SuccessColor);
            }
            else
            {
                UpdateStatus("Bundled app process is running but the health check is still warming up.", WarningColor);
            }
        }
        catch (Exception ex)
        {
            UpdateStatus("Bundled app failed to start.", ErrorColor);
            Log(ex.Message, ErrorColor);
            ToggleButtons(true, false, smokeProcess != null && !smokeProcess.HasExited);
        }
    }

    private async Task EnsureNodeDependenciesAsync()
    {
        UpdateStatus("Preparing Node dependencies...", AccentColor);
        ToggleButtons(false, false, smokeProcess != null && !smokeProcess.HasExited);

        var startInfo = new ProcessStartInfo
        {
            FileName = layout.NodeExe,
            Arguments = Quote(layout.FirstRunInstallScript),
            WorkingDirectory = layout.AppRoot,
            UseShellExecute = false,
            RedirectStandardOutput = true,
            RedirectStandardError = true,
            CreateNoWindow = true,
        };

        ApplyRuntimeEnvironment(startInfo);

        using (var installProcess = new Process { StartInfo = startInfo, EnableRaisingEvents = true })
        {
            var completion = new TaskCompletionSource<int>();
            installProcess.OutputDataReceived += (_, eventArgs) =>
            {
                if (eventArgs.Data != null)
                {
                    SafeLog(eventArgs.Data, ForegroundColor);
                }
            };
            installProcess.ErrorDataReceived += (_, eventArgs) =>
            {
                if (eventArgs.Data != null)
                {
                    SafeLog(eventArgs.Data, ErrorColor);
                }
            };
            installProcess.Exited += (_, _) => completion.TrySetResult(installProcess.ExitCode);

            Log("Checking production Node dependencies before startup...");
            if (!installProcess.Start())
            {
                throw new InvalidOperationException("The launcher could not start the dependency bootstrap process.");
            }

            installProcess.BeginOutputReadLine();
            installProcess.BeginErrorReadLine();
            var exitCode = await completion.Task;
            installProcess.WaitForExit();

            if (exitCode != 0)
            {
                throw new InvalidOperationException($"Dependency bootstrap failed with exit code {exitCode}.");
            }
        }
    }

    private void ApplyRuntimeEnvironment(ProcessStartInfo startInfo)
    {
        startInfo.EnvironmentVariables["KIOSK_ROOT"] = layout.AppRoot;
        if (File.Exists(layout.PythonExe))
        {
            startInfo.EnvironmentVariables["KIOSK_PYTHON_EXE"] = layout.PythonExe;
        }

        if (Directory.Exists(layout.ModelRoot))
        {
            startInfo.EnvironmentVariables["KIOSK_INSIGHTFACE_ROOT"] = layout.ModelRoot;
        }
    }

    private async Task StopAppAsync()
    {
        if (appProcess == null || appProcess.HasExited)
        {
            ToggleButtons(true, false, smokeProcess != null && !smokeProcess.HasExited);
            UpdateStatus("Bundled app is not running.", WarningColor);
            return;
        }

        stopRequested = true;
        restartPending = false;
        UpdateStatus("Stopping bundled app...", WarningColor);

        try
        {
            StopProcessTree(appProcess);
            Log("Bundled app process stopped.", WarningColor);
        }
        catch (Exception ex)
        {
            Log(ex.Message, ErrorColor);
        }
        finally
        {
            appProcess = null;
            ToggleButtons(true, false, smokeProcess != null && !smokeProcess.HasExited);
            await RefreshStatusAsync();
        }
    }

    private async Task RestartAppAsync()
    {
        restartPending = false;
        await StopAppAsync();
        await StartAppAsync(false);
    }

    private async Task RunSmokeTestAsync()
    {
        if (smokeProcess != null && !smokeProcess.HasExited)
        {
            return;
        }

        var smokeScript = Path.Combine(layout.AppRoot, "tools", "smoke-test.ps1");
        if (!File.Exists(smokeScript))
        {
            Log($"Smoke test script not found: {smokeScript}", ErrorColor);
            return;
        }

        if (!await IsHealthyAsync())
        {
            await StartAppAsync(true);
        }

        try
        {
            UpdateStatus("Running bundled smoke test...", AccentColor);

            var startInfo = new ProcessStartInfo
            {
                FileName = "powershell.exe",
                Arguments = string.Format(
                    "-NoProfile -ExecutionPolicy Bypass -File {0} -BaseUrl {1} -P2PUrl {2} -TimeoutSeconds 20 -MaxWaitSeconds 180",
                    Quote(smokeScript),
                    Quote(layout.BaseUrl),
                    Quote(layout.P2PUrl)),
                WorkingDirectory = layout.AppRoot,
                UseShellExecute = false,
                RedirectStandardOutput = true,
                RedirectStandardError = true,
                CreateNoWindow = true,
            };

            smokeProcess = new Process
            {
                StartInfo = startInfo,
                EnableRaisingEvents = true,
            };
            smokeProcess.OutputDataReceived += (_, eventArgs) =>
            {
                if (eventArgs.Data != null)
                {
                    SafeLog(eventArgs.Data, eventArgs.Data.IndexOf("[FAIL]", StringComparison.Ordinal) >= 0
                        ? ErrorColor
                        : eventArgs.Data.IndexOf("[WARN]", StringComparison.Ordinal) >= 0
                            ? WarningColor
                            : eventArgs.Data.IndexOf("[PASS]", StringComparison.Ordinal) >= 0
                                ? SuccessColor
                                : ForegroundColor);
                }
            };
            smokeProcess.ErrorDataReceived += (_, eventArgs) =>
            {
                if (eventArgs.Data != null)
                {
                    SafeLog(eventArgs.Data, ErrorColor);
                }
            };
            smokeProcess.Exited += (_, _) =>
            {
                BeginInvoke((Action)(async () =>
                {
                    var passed = smokeProcess != null && smokeProcess.ExitCode == 0;
                    Log(passed ? "Bundled smoke test passed." : $"Bundled smoke test failed with exit code {smokeProcess.ExitCode}.", passed ? SuccessColor : ErrorColor);
                    smokeProcess = null;
                    await RefreshStatusAsync();
                }));
            };

            if (!smokeProcess.Start())
            {
                throw new InvalidOperationException("The launcher could not start the bundled smoke test.");
            }

            smokeProcess.BeginOutputReadLine();
            smokeProcess.BeginErrorReadLine();
            ToggleButtons(true, appProcess != null && !appProcess.HasExited, true);
        }
        catch (Exception ex)
        {
            Log(ex.Message, ErrorColor);
            smokeProcess = null;
            await RefreshStatusAsync();
        }
    }

    private async Task CheckForUpdatesAsync(bool manual)
    {
        if (!updater.Enabled)
        {
            if (manual)
            {
                Log("Updates are disabled. Set KIOSK_UPDATE_ENABLED=true to enable GitHub release updates.", WarningColor);
            }

            return;
        }

        if (updateInProgress)
        {
            return;
        }

        updateInProgress = true;
        updateButton.Enabled = false;

        try
        {
            if (manual)
            {
                UpdateStatus("Checking GitHub Releases for updates...", AccentColor);
            }

            var update = await updater.CheckForUpdatesAsync();
            if (update == null)
            {
                if (manual)
                {
                    Log("No newer GitHub release is available.", SuccessColor);
                }

                return;
            }

            Log($"Update available: {update.Version} ({update.TagName}).", SuccessColor);
            var shouldApply = updater.AutoApply;
            if (!shouldApply)
            {
                var result = MessageBox.Show(
                    $"Version {update.Version} is available.\n\nDownload and run the Velopack setup updater now?",
                    "Update available",
                    MessageBoxButtons.YesNo,
                    MessageBoxIcon.Information);
                shouldApply = result == DialogResult.Yes;
            }

            if (shouldApply)
            {
                await ApplyUpdateAsync(update);
            }
        }
        catch (Exception ex)
        {
            Log($"Update check failed: {ex.Message}", manual ? ErrorColor : WarningColor);
        }
        finally
        {
            updateInProgress = false;
            await RefreshStatusAsync();
        }
    }

    private async Task ApplyUpdateAsync(GitHubReleaseUpdate update)
    {
        UpdateStatus($"Downloading update {update.Version}...", AccentColor);
        var setupPath = await updater.DownloadSetupAsync(update);
        Log($"Downloaded update installer: {setupPath}", SuccessColor);

        await StopAppAsync();

        Process.Start(new ProcessStartInfo
        {
            FileName = setupPath,
            UseShellExecute = true,
        });

        Log("Velopack setup updater launched. Exiting launcher so the update can apply.", WarningColor);
        Application.Exit();
    }

    private async Task OnAppExitedAsync()
    {
        var exitCode = appProcess != null ? appProcess.ExitCode : -1;
        appProcess = null;
        ToggleButtons(true, false, smokeProcess != null && !smokeProcess.HasExited);

        if (stopRequested)
        {
            stopRequested = false;
            UpdateStatus("Bundled app stopped.", WarningColor);
            return;
        }

        Log($"Bundled app exited unexpectedly with code {exitCode}.", ErrorColor);

        if (restartAttempts >= 3)
        {
            UpdateStatus("Bundled app stopped after three automatic restart attempts.", ErrorColor);
            return;
        }

        restartAttempts += 1;
        restartPending = true;
        UpdateStatus($"Bundled app exited unexpectedly. Restart attempt {restartAttempts} of 3 in 5 seconds...", WarningColor);
        await Task.Delay(TimeSpan.FromSeconds(5));

        if (restartPending)
        {
            await StartAppAsync(true);
        }
    }

    private async Task RefreshStatusAsync()
    {
        var running = appProcess != null && !appProcess.HasExited;
        var smokeRunning = smokeProcess != null && !smokeProcess.HasExited;
        var healthy = await IsHealthyAsync();

        if (running && healthy)
        {
            restartAttempts = 0;
            UpdateStatus($"Bundled app is running and responding at {layout.BaseUrl}.", SuccessColor);
        }
        else if (running)
        {
            UpdateStatus("Bundled app process is running but the health check is still warming up.", WarningColor);
        }
        else
        {
            UpdateStatus("Bundled app is stopped.", WarningColor);
        }

        ToggleButtons(true, running, smokeRunning);
    }

    private async Task<bool> WaitForHealthyAsync(TimeSpan timeout)
    {
        var deadline = DateTime.UtcNow.Add(timeout);
        while (DateTime.UtcNow < deadline)
        {
            if (await IsHealthyAsync())
            {
                return true;
            }

            await Task.Delay(1000);
        }

        return false;
    }

    private async Task<bool> IsHealthyAsync()
    {
        try
        {
            using (var response = await httpClient.GetAsync($"{layout.BaseUrl.TrimEnd('/')}/"))
            {
                var statusCode = (int)response.StatusCode;
                return statusCode >= 200 && statusCode < 500;
            }
        }
        catch
        {
            return false;
        }
    }

    private void OpenEndpoint()
    {
        try
        {
            Process.Start(new ProcessStartInfo
            {
                FileName = layout.BaseUrl,
                UseShellExecute = true,
            });
        }
        catch (Exception ex)
        {
            Log(ex.Message, ErrorColor);
        }
    }

    private void ToggleButtons(bool canStart, bool isRunning, bool smokeRunning)
    {
        startButton.Enabled = canStart && !isRunning;
        stopButton.Enabled = isRunning;
        restartButton.Enabled = isRunning;
        openButton.Enabled = true;
        smokeButton.Enabled = !smokeRunning;
        updateButton.Enabled = updater.Enabled && !updateInProgress;
        clearLogButton.Enabled = true;
    }

    private void UpdateStatus(string message, Color color)
    {
        statusLabel.Text = message;
        statusLabel.ForeColor = color;
    }

    private void StopSmokeProcess()
    {
        if (smokeProcess == null || smokeProcess.HasExited)
        {
            return;
        }

        try
        {
            StopProcessTree(smokeProcess);
        }
        catch
        {
        }
        finally
        {
            smokeProcess = null;
        }
    }

    private static void StopProcessTree(Process process)
    {
        if (process.HasExited)
        {
            return;
        }

        using (var killer = new Process())
        {
            killer.StartInfo = new ProcessStartInfo
            {
                FileName = "taskkill.exe",
                Arguments = $"/PID {process.Id} /T /F",
                UseShellExecute = false,
                RedirectStandardOutput = true,
                RedirectStandardError = true,
                CreateNoWindow = true,
            };
            killer.Start();
            killer.WaitForExit(10000);
        }

        if (!process.HasExited)
        {
            process.WaitForExit(5000);
        }
    }

    private void SafeLog(string message, Color color)
    {
        if (IsDisposed)
        {
            return;
        }

        if (InvokeRequired)
        {
            BeginInvoke((Action)(() => Log(message, color)));
            return;
        }

        Log(message, color);
    }

    private void Log(string message)
    {
        Log(message, ForegroundColor);
    }

    private void Log(string message, Color color)
    {
        var timestamped = $"[{DateTime.Now:HH:mm:ss}] {message}";
        logBox.SelectionStart = logBox.TextLength;
        logBox.SelectionLength = 0;
        logBox.SelectionColor = color;
        logBox.AppendText(timestamped + Environment.NewLine);
        logBox.SelectionStart = logBox.TextLength;
        logBox.ScrollToCaret();
    }

    private static string Quote(string value)
    {
        return $"\"{value.Replace("\"", "\\\"")}\"";
    }
}
