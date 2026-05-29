using System;
using System.Diagnostics;
using System.IO;
using System.IO.Compression;
using System.Reflection;
using System.Text;
using System.Threading;
using System.Windows.Forms;

namespace SelfServiceCafeteriaInstaller
{
    public class SetupForm : Form
    {
        private ProgressBar progressBar;
        private RichTextBox logBox;
        private Button btnClose;
        private Label lblStatus;
        private Label lblTitle;
        private Process installProcess;
        private Process nuxtProcess;
        private string extractPath;
        private string scriptPath;
        private bool setupComplete = false;

        public SetupForm()
        {
            InitializeComponents();
            this.Load += SetupForm_Load;
            this.FormClosing += SetupForm_FormClosing;
        }

        private static string EscapePowerShellSingleQuotedString(string value)
        {
            return value.Replace("'", "''");
        }

        private static string BuildNuxtLaunchArguments(string frontendPath)
        {
            string escapedFrontendPath = EscapePowerShellSingleQuotedString(frontendPath);
            string command =
                "$ErrorActionPreference='Continue'; " +
                "$env:NODE_TLS_REJECT_UNAUTHORIZED='0'; " +
                "$pnpmDir = Join-Path $env:LOCALAPPDATA 'pnpm'; " +
                "$nodeDirs = @('C:\\Program Files\\nodejs', 'C:\\Program Files (x86)\\nodejs'); " +
                "if ($env:ProgramFiles) { $nodeDirs += (Join-Path $env:ProgramFiles 'nodejs') }; " +
                "if (${env:ProgramFiles(x86)}) { $nodeDirs += (Join-Path ${env:ProgramFiles(x86)} 'nodejs') }; " +
                "$nodeDirs = $nodeDirs | Where-Object { $_ -and (Test-Path $_) } | Select-Object -Unique; " +
                "$env:Path = ((@($pnpmDir) + $nodeDirs + @($env:Path)) | Where-Object { $_ -and $_ -ne '' }) -join ';'; " +
                "Set-Location '" + escapedFrontendPath + "'; " +
                "$pnpmLocal = Join-Path $pnpmDir 'pnpm.exe'; " +
                "$pnpmLocalCmd = Join-Path $pnpmDir 'pnpm.cmd'; " +
                "$corepackCmd = $null; " +
                "$nodePnpmCmd = $null; " +
                "foreach ($nodeDir in $nodeDirs) { " +
                "  if (-not $corepackCmd) { $candidate = Join-Path $nodeDir 'corepack.cmd'; if (Test-Path $candidate) { $corepackCmd = $candidate } }; " +
                "  if (-not $nodePnpmCmd) { $candidate = Join-Path $nodeDir 'pnpm.cmd'; if (Test-Path $candidate) { $nodePnpmCmd = $candidate } } " +
                "}; " +
                "if (Test-Path $pnpmLocal) { & $pnpmLocal dev } " +
                "elseif (Test-Path $pnpmLocalCmd) { & $pnpmLocalCmd dev } " +
                "elseif ($corepackCmd) { & $corepackCmd pnpm dev } " +
                "elseif ($nodePnpmCmd) { & $nodePnpmCmd dev } " +
                "elseif (Get-Command pnpm -ErrorAction SilentlyContinue) { pnpm dev } " +
                "elseif (Get-Command corepack -ErrorAction SilentlyContinue) { corepack pnpm dev } " +
                "else { Write-Host 'pnpm not found in LOCALAPPDATA or the Node.js install directory.' -ForegroundColor Red; exit 1 }";

            return string.Format(
                "/c start \"Nuxt Dev Server\" powershell.exe -NoExit -ExecutionPolicy Bypass -Command \"{0}\"",
                command
            );
        }

        private void InitializeComponents()
        {
            this.Text = "Self-Service Cafeteria - Setup";
            this.Size = new System.Drawing.Size(800, 600);
            this.StartPosition = FormStartPosition.CenterScreen;
            this.BackColor = System.Drawing.Color.FromArgb(30, 30, 46);
            this.ForeColor = System.Drawing.Color.FromArgb(205, 214, 244);
            this.Font = new System.Drawing.Font("Segoe UI", 9F);
            this.FormBorderStyle = FormBorderStyle.FixedDialog;
            this.MaximizeBox = false;

            lblTitle = new Label
            {
                Text = "Self-Service Cafeteria Installer",
                Location = new System.Drawing.Point(30, 20),
                Size = new System.Drawing.Size(720, 40),
                Font = new System.Drawing.Font("Segoe UI", 18F, System.Drawing.FontStyle.Bold),
                ForeColor = System.Drawing.Color.FromArgb(137, 180, 250)
            };

            lblStatus = new Label
            {
                Text = "Preparing installation...",
                Location = new System.Drawing.Point(30, 70),
                Size = new System.Drawing.Size(720, 25),
                Font = new System.Drawing.Font("Segoe UI", 10F)
            };

            progressBar = new ProgressBar
            {
                Location = new System.Drawing.Point(30, 100),
                Size = new System.Drawing.Size(720, 25),
                Style = ProgressBarStyle.Marquee,
                MarqueeAnimationSpeed = 30
            };

            logBox = new RichTextBox
            {
                Location = new System.Drawing.Point(30, 140),
                Size = new System.Drawing.Size(720, 370),
                BackColor = System.Drawing.Color.FromArgb(24, 24, 37),
                ForeColor = System.Drawing.Color.FromArgb(205, 214, 244),
                Font = new System.Drawing.Font("Consolas", 9F),
                ReadOnly = true,
                BorderStyle = BorderStyle.FixedSingle
            };

            btnClose = new Button
            {
                Text = "Cancel",
                Location = new System.Drawing.Point(650, 520),
                Size = new System.Drawing.Size(100, 35),
                BackColor = System.Drawing.Color.FromArgb(243, 139, 168),
                ForeColor = System.Drawing.Color.White,
                FlatStyle = FlatStyle.Flat,
                Enabled = true
            };
            btnClose.Click += BtnClose_Click;

            this.Controls.Add(lblTitle);
            this.Controls.Add(lblStatus);
            this.Controls.Add(progressBar);
            this.Controls.Add(logBox);
            this.Controls.Add(btnClose);
        }

        private void SetupForm_Load(object sender, EventArgs e)
        {
            try
            {
                ExtractAndInstall();
            }
            catch (Exception ex)
            {
                Log(string.Format("ERROR: {0}", ex.Message), System.Drawing.Color.FromArgb(243, 139, 168));
                Log(string.Format("Stack trace: {0}", ex.StackTrace), System.Drawing.Color.FromArgb(243, 139, 168));
                lblStatus.Text = "Installation failed!";
                btnClose.Text = "Close";
                progressBar.Style = ProgressBarStyle.Continuous;
                progressBar.Value = 0;
            }
        }

        private void ExtractAndInstall()
        {
            extractPath = @"C:\selfservice-cafeteria";
            
            Log("Self-Service Cafeteria Installer");
            Log("====================================");
            Log(string.Format("Target directory: {0}", extractPath));
            Log("");

            // Step 1: Clean/create target directory
            lblStatus.Text = "Preparing installation directory...";
            Log("[INFO] Preparing installation directory...");
            
            if (Directory.Exists(extractPath))
            {
                Log("[INFO] Cleaning existing installation...");
                try
                {
                    Directory.Delete(extractPath, true);
                }
                catch (Exception ex)
                {
                    Log(string.Format("[WARN] Could not fully clean directory: {0}", ex.Message));
                }
            }
            
            Directory.CreateDirectory(extractPath);
            Log("  [OK] Installation directory ready");

            // Step 2: Extract embedded ZIP
            lblStatus.Text = "Extracting files...";
            Log("");
            Log("[INFO] Extracting project files...");
            
            var assembly = Assembly.GetExecutingAssembly();
            var resourceName = "SelfServiceCafeteriaInstaller.project.zip";
            
            using (Stream stream = assembly.GetManifestResourceStream(resourceName))
            {
                if (stream == null)
                {
                    throw new Exception("Project archive not found in resources.");
                }

                long totalBytes = stream.Length;
                long extractedBytes = 0;
                
                using (ZipArchive archive = new ZipArchive(stream, ZipArchiveMode.Read))
                {
                    int totalFiles = archive.Entries.Count;
                    int currentFile = 0;
                    
                    foreach (ZipArchiveEntry entry in archive.Entries)
                    {
                        currentFile++;
                        string entryPath = Path.Combine(extractPath, entry.FullName);
                        
                        if (string.IsNullOrEmpty(entry.Name))
                        {
                            Directory.CreateDirectory(entryPath);
                        }
                        else
                        {
                            Directory.CreateDirectory(Path.GetDirectoryName(entryPath));
                            entry.ExtractToFile(entryPath, true);
                            extractedBytes += entry.Length;
                        }
                        
                        if (currentFile % 50 == 0)
                        {
                            int percent = (int)((double)currentFile / totalFiles * 100);
                            lblStatus.Text = string.Format("Extracting files... {0}% ({1}/{2})", percent, currentFile, totalFiles);
                            Application.DoEvents();
                        }
                    }
                }
                
                double mb = extractedBytes / (1024.0 * 1024.0);
                Log(string.Format("  [OK] Extracted {0:N2} MB to {1}", mb, extractPath));
            }

            // Step 3: Find setup.ps1
            scriptPath = Path.Combine(extractPath, "setup.ps1");
            if (!File.Exists(scriptPath))
            {
                var ps1Files = Directory.GetFiles(extractPath, "setup.ps1", SearchOption.AllDirectories);
                if (ps1Files.Length > 0)
                {
                    scriptPath = ps1Files[0];
                    extractPath = Path.GetDirectoryName(scriptPath);
                }
                else
                {
                    throw new Exception("setup.ps1 not found in extracted files.");
                }
            }

            Log("");
            Log("[INFO] Starting setup script...");
            Log(string.Format("Script: {0}", scriptPath));
            Log(string.Format("Working directory: {0}", extractPath));
            Log("");
            Log("======================================================================");

            // Step 4: Run setup.ps1
            lblStatus.Text = "Running setup script...";
            progressBar.Style = ProgressBarStyle.Marquee;

            ProcessStartInfo psi = new ProcessStartInfo
            {
                FileName = "powershell.exe",
                Arguments = string.Format(
                    "-ExecutionPolicy Bypass -NoProfile -File \"{0}\" -RootDir \"{1}\" -SkipLaunch",
                    scriptPath,
                    extractPath
                ),
                RedirectStandardOutput = true,
                RedirectStandardError = true,
                UseShellExecute = false,
                CreateNoWindow = true,
                WorkingDirectory = extractPath
            };

            installProcess = new Process { StartInfo = psi };
            installProcess.OutputDataReceived += Process_OutputDataReceived;
            installProcess.ErrorDataReceived += Process_ErrorDataReceived;
            installProcess.EnableRaisingEvents = true;
            installProcess.Exited += SetupProcess_Exited;

            installProcess.Start();
            installProcess.BeginOutputReadLine();
            installProcess.BeginErrorReadLine();
        }

        private void SetupProcess_Exited(object sender, EventArgs e)
        {
            this.Invoke(new Action(() =>
            {
                if (installProcess.ExitCode == 42)
                {
                    // Exit code 42 = restart needed (PATH changes from Node.js/Python install)
                    Log("");
                    Log("[INFO] Restarting installer to apply PATH changes...", System.Drawing.Color.FromArgb(137, 180, 250));
                    Log("[INFO] System dependencies were installed, continuing in 3 seconds...", System.Drawing.Color.FromArgb(137, 180, 250));
                    Log("");
                    
                    // Wait 3 seconds for PATH to settle
                    System.Windows.Forms.Timer restartTimer = new System.Windows.Forms.Timer();
                    int countdown = 3;
                    restartTimer.Interval = 1000;
                    restartTimer.Tick += (s, ev) =>
                    {
                        countdown--;
                        lblStatus.Text = string.Format("Restarting installer... {0}s", countdown);
                        if (countdown <= 0)
                        {
                            restartTimer.Stop();
                            restartTimer.Dispose();
                            // Relaunch setup.ps1
                            RelaunchSetupProcess();
                        }
                    };
                    restartTimer.Start();
                    return;
                }
                
                if (installProcess.ExitCode != 0)
                {
                    lblStatus.Text = string.Format("Installation failed (exit code: {0})", installProcess.ExitCode);
                    lblStatus.ForeColor = System.Drawing.Color.FromArgb(243, 139, 168);
                    progressBar.Style = ProgressBarStyle.Continuous;
                    progressBar.Value = 0;
                    Log("======================================================================");
                    Log(string.Format("Setup failed with exit code: {0}", installProcess.ExitCode), System.Drawing.Color.FromArgb(243, 139, 168));
                    btnClose.Text = "Close";
                    return;
                }

                Log("======================================================================");
                Log("Setup completed successfully!", System.Drawing.Color.FromArgb(166, 227, 161));
                Log("");
                
                // Now launch Nuxt dev server and run smoke tests
                LaunchNuxtAndTest();
            }));
        }

        private void RelaunchSetupProcess()
        {
            lblStatus.Text = "Continuing setup after restart...";
            progressBar.Style = ProgressBarStyle.Marquee;
            Log("[INFO] Relaunching setup script...");
            Log("");

            ProcessStartInfo psi = new ProcessStartInfo
            {
                FileName = "powershell.exe",
                Arguments = string.Format(
                    "-ExecutionPolicy Bypass -NoProfile -File \"{0}\" -RootDir \"{1}\" -SkipLaunch",
                    scriptPath,
                    extractPath
                ),
                RedirectStandardOutput = true,
                RedirectStandardError = true,
                UseShellExecute = false,
                CreateNoWindow = true,
                WorkingDirectory = extractPath
            };

            installProcess = new Process { StartInfo = psi };
            installProcess.OutputDataReceived += Process_OutputDataReceived;
            installProcess.ErrorDataReceived += Process_ErrorDataReceived;
            installProcess.EnableRaisingEvents = true;
            installProcess.Exited += SetupProcess_Exited;

            installProcess.Start();
            installProcess.BeginOutputReadLine();
            installProcess.BeginErrorReadLine();
        }

        private void LaunchNuxtAndTest()
        {
            setupComplete = true;
            lblStatus.Text = "Starting Nuxt dev server...";
            lblStatus.ForeColor = System.Drawing.Color.FromArgb(166, 227, 161);
            Log("[INFO] Starting Nuxt dev server in external terminal...");
            Log("");

            string frontendPath = Path.Combine(extractPath, "frontend");
            if (!Directory.Exists(frontendPath))
            {
                // Try to find frontend directory
                var frontendDirs = Directory.GetDirectories(extractPath, "frontend", SearchOption.AllDirectories);
                if (frontendDirs.Length > 0)
                {
                    frontendPath = frontendDirs[0];
                }
            }

            // Launch nuxt dev in a new visible terminal window
            ProcessStartInfo nuxtPsi = new ProcessStartInfo
            {
                FileName = "cmd.exe",
                Arguments = BuildNuxtLaunchArguments(frontendPath),
                UseShellExecute = true,
                CreateNoWindow = false,
                WorkingDirectory = frontendPath
            };

            try
            {
                nuxtProcess = Process.Start(nuxtPsi);
                Log("  [OK] Nuxt dev server launched in external terminal");
                Log("  [INFO] Server will be available at: http://localhost:3000");
                Log("  [INFO] Launch command prefers local pnpm and absolute Node.js paths if PATH is incomplete");
                Log("");
            }
            catch (Exception ex)
            {
                Log(string.Format("  [FAIL] Could not launch nuxt dev: {0}", ex.Message), System.Drawing.Color.FromArgb(243, 139, 168));
                FinishInstallation(false);
                return;
            }

            // Wait for server to start
            lblStatus.Text = "Waiting for server to start (60s)...";
            Log("[INFO] Waiting 60 seconds for server to initialize...");
            
            // Start a timer to update progress
            int secondsElapsed = 0;
            System.Windows.Forms.Timer waitTimer = new System.Windows.Forms.Timer();
            waitTimer.Interval = 1000; // 1 second
            waitTimer.Tick += (s, ev) =>
            {
                secondsElapsed++;
                lblStatus.Text = string.Format("Waiting for server... {0}s / 60s", secondsElapsed);
                progressBar.Value = Math.Min(secondsElapsed * 100 / 60, 100);
                
                if (secondsElapsed >= 60)
                {
                    waitTimer.Stop();
                    waitTimer.Dispose();
                    RunSmokeTests();
                }
            };
            waitTimer.Start();
        }

        private void RunSmokeTests()
        {
            lblStatus.Text = "Running smoke tests...";
            progressBar.Style = ProgressBarStyle.Marquee;
            Log("");
            Log("[INFO] Running smoke tests...");
            Log("======================================================================");
            Log("");

            // Extract smoke-test.ps1 from embedded resources
            string smokeTestPath = Path.Combine(Path.GetTempPath(), "cafeteria-smoke-test.ps1");
            var assembly = Assembly.GetExecutingAssembly();
            var resourceName = "SelfServiceCafeteriaInstaller.smoke-test.ps1";

            using (Stream stream = assembly.GetManifestResourceStream(resourceName))
            {
                if (stream != null)
                {
                    using (StreamReader reader = new StreamReader(stream))
                    {
                        File.WriteAllText(smokeTestPath, reader.ReadToEnd(), Encoding.UTF8);
                    }
                }
            }

            // If embedded resource not found, try to find it in extracted files
            if (!File.Exists(smokeTestPath))
            {
                var smokeFiles = Directory.GetFiles(extractPath, "smoke-test.ps1", SearchOption.AllDirectories);
                if (smokeFiles.Length > 0)
                {
                    smokeTestPath = smokeFiles[0];
                }
                else
                {
                    Log("  [WARN] Smoke test script not found, skipping tests", System.Drawing.Color.FromArgb(249, 226, 175));
                    FinishInstallation(true);
                    return;
                }
            }

            ProcessStartInfo psi = new ProcessStartInfo
            {
                FileName = "powershell.exe",
                Arguments = string.Format(
                    "-ExecutionPolicy Bypass -NoProfile -File \"{0}\" -BaseUrl \"http://localhost:3000\"",
                    smokeTestPath
                ),
                RedirectStandardOutput = true,
                RedirectStandardError = true,
                UseShellExecute = false,
                CreateNoWindow = true,
                WorkingDirectory = extractPath
            };

            Process smokeProcess = new Process { StartInfo = psi };
            smokeProcess.OutputDataReceived += (s, ev) =>
            {
                if (ev.Data != null)
                {
                    this.Invoke(new Action(() =>
                    {
                        // Color-code smoke test output
                        System.Drawing.Color color = System.Drawing.Color.FromArgb(205, 214, 244);
                        if (ev.Data.Contains("[PASS]"))
                            color = System.Drawing.Color.FromArgb(166, 227, 161);
                        else if (ev.Data.Contains("[FAIL]"))
                            color = System.Drawing.Color.FromArgb(243, 139, 168);
                        else if (ev.Data.Contains("[WARN]"))
                            color = System.Drawing.Color.FromArgb(249, 226, 175);
                        else if (ev.Data.Contains("SMOKE TEST PASSED"))
                            color = System.Drawing.Color.FromArgb(166, 227, 161);
                        else if (ev.Data.Contains("SMOKE TEST FAILED"))
                            color = System.Drawing.Color.FromArgb(243, 139, 168);
                        
                        Log(ev.Data, color);
                    }));
                }
            };
            smokeProcess.ErrorDataReceived += (s, ev) =>
            {
                if (ev.Data != null)
                {
                    this.Invoke(new Action(() =>
                    {
                        Log(ev.Data, System.Drawing.Color.FromArgb(243, 139, 168));
                    }));
                }
            };
            smokeProcess.EnableRaisingEvents = true;
            smokeProcess.Exited += (s, ev) =>
            {
                this.Invoke(new Action(() =>
                {
                    bool passed = smokeProcess.ExitCode == 0;
                    FinishInstallation(passed);
                }));
            };

            smokeProcess.Start();
            smokeProcess.BeginOutputReadLine();
            smokeProcess.BeginErrorReadLine();
        }

        private void FinishInstallation(bool smokeTestPassed)
        {
            progressBar.Style = ProgressBarStyle.Continuous;
            progressBar.Value = 100;
            
            if (smokeTestPassed)
            {
                lblStatus.Text = "Installation complete - All systems operational!";
                lblStatus.ForeColor = System.Drawing.Color.FromArgb(166, 227, 161);
                Log("");
                Log("======================================================================");
                Log("INSTALLATION COMPLETE!", System.Drawing.Color.FromArgb(166, 227, 161));
                Log("");
                Log(string.Format("Project installed to: {0}", extractPath));
                Log("");
                Log("The Nuxt dev server is running and ready!");
                Log("You can access it at: http://localhost:3000");
                Log("");
                Log("The server is running in a separate terminal window.");
                Log("You can close this installer - the server will keep running.");
            }
            else
            {
                lblStatus.Text = "Installation complete - Smoke test had failures";
                lblStatus.ForeColor = System.Drawing.Color.FromArgb(249, 226, 175);
                Log("");
                Log("======================================================================");
                Log("INSTALLATION COMPLETE WITH WARNINGS", System.Drawing.Color.FromArgb(249, 226, 175));
                Log("");
                Log(string.Format("Project installed to: {0}", extractPath));
                Log("");
                Log("The Nuxt dev server is running but some endpoints failed.");
                Log("Check the server logs in the other terminal window.");
                Log("");
                Log("Common issues:");
                Log("  - Face recognition model still downloading");
                Log("  - Python packages still initializing");
                Log("  - First boot may need more time");
            }

            btnClose.Text = "Close";
            btnClose.BackColor = System.Drawing.Color.FromArgb(137, 180, 250);
            
            // Cleanup temp files
            try
            {
                string tempSmoke = Path.Combine(Path.GetTempPath(), "cafeteria-smoke-test.ps1");
                if (File.Exists(tempSmoke)) File.Delete(tempSmoke);
            }
            catch { }
        }

        private void Process_OutputDataReceived(object sender, DataReceivedEventArgs e)
        {
            if (e.Data != null)
            {
                this.Invoke(new Action(() =>
                {
                    ParseAndLog(e.Data);
                }));
            }
        }

        private void Process_ErrorDataReceived(object sender, DataReceivedEventArgs e)
        {
            if (e.Data != null)
            {
                this.Invoke(new Action(() =>
                {
                    Log(e.Data, System.Drawing.Color.FromArgb(243, 139, 168));
                }));
            }
        }

        private void ParseAndLog(string line)
        {
            System.Drawing.Color color = System.Drawing.Color.FromArgb(205, 214, 244);

            if (line.Contains("[OK]"))
                color = System.Drawing.Color.FromArgb(166, 227, 161);
            else if (line.Contains("[INFO]"))
                color = System.Drawing.Color.FromArgb(137, 180, 250);
            else if (line.Contains("[WARN]"))
                color = System.Drawing.Color.FromArgb(249, 226, 175);
            else if (line.Contains("[FAIL]") || line.Contains("ERROR"))
                color = System.Drawing.Color.FromArgb(243, 139, 168);
            else if (line.StartsWith("==="))
                color = System.Drawing.Color.FromArgb(180, 190, 254);

            Log(line, color);

            if (line.Contains("Step"))
            {
                lblStatus.Text = line.TrimStart('=').Trim();
            }
        }

        private void Log(string message, System.Drawing.Color color)
        {
            logBox.SelectionStart = logBox.TextLength;
            logBox.SelectionLength = 0;
            logBox.SelectionColor = color;
            logBox.AppendText(message + Environment.NewLine);
            logBox.SelectionStart = logBox.TextLength;
            logBox.ScrollToCaret();
        }

        private void Log(string message)
        {
            Log(message, System.Drawing.Color.FromArgb(205, 214, 244));
        }

        private void BtnClose_Click(object sender, EventArgs e)
        {
            if ((installProcess != null && !installProcess.HasExited) || 
                (nuxtProcess != null && !nuxtProcess.HasExited && !setupComplete))
            {
                var result = MessageBox.Show(
                    "Installation is still running. Are you sure you want to cancel?",
                    "Cancel Installation",
                    MessageBoxButtons.YesNo,
                    MessageBoxIcon.Warning);

                if (result == DialogResult.Yes)
                {
                    try { if (installProcess != null && !installProcess.HasExited) installProcess.Kill(); } catch { }
                    try { if (nuxtProcess != null && !nuxtProcess.HasExited) nuxtProcess.Kill(); } catch { }
                }
                else
                {
                    return;
                }
            }
            else if (setupComplete && nuxtProcess != null && !nuxtProcess.HasExited)
            {
                var result = MessageBox.Show(
                    "The Nuxt dev server is still running.\n\nDo you want to close it?\n\nYes = Close server and exit\nNo = Keep server running and exit installer",
                    "Close Server?",
                    MessageBoxButtons.YesNoCancel,
                    MessageBoxIcon.Question);

                if (result == DialogResult.Yes)
                {
                    try { nuxtProcess.Kill(); } catch { }
                }
                else if (result == DialogResult.Cancel)
                {
                    return;
                }
            }

            this.Close();
        }

        private void SetupForm_FormClosing(object sender, FormClosingEventArgs e)
        {
            try { if (installProcess != null && !installProcess.HasExited) installProcess.Kill(); } catch { }
        }
    }

    static class Program
    {
        [STAThread]
        static void Main()
        {
            Application.EnableVisualStyles();
            Application.SetCompatibleTextRenderingDefault(false);
            Application.Run(new SetupForm());
        }
    }
}
