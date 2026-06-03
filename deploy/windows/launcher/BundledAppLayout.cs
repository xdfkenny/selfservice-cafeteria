using System;
using System.Collections.Generic;
using System.IO;

namespace CafeteriaLauncher;

internal sealed class BundledAppLayout
{
    private BundledAppLayout(
        string appRoot,
        string nodeExe,
        string firstRunInstallScript,
        string entryScript,
        string pythonExe,
        string modelRoot,
        string baseUrl,
        string p2pUrl)
    {
        AppRoot = appRoot;
        NodeExe = nodeExe;
        FirstRunInstallScript = firstRunInstallScript;
        EntryScript = entryScript;
        PythonExe = pythonExe;
        ModelRoot = modelRoot;
        BaseUrl = baseUrl;
        P2PUrl = p2pUrl;
    }

    public string AppRoot { get; }

    public string NodeExe { get; }

    public string FirstRunInstallScript { get; }

    public string EntryScript { get; }

    public string PythonExe { get; }

    public string ModelRoot { get; }

    public string BaseUrl { get; }

    public string P2PUrl { get; }

    public static BundledAppLayout Resolve(string launcherRoot)
    {
        var appRoot = ResolveAppRoot(launcherRoot);
        var envValues = LoadEnvValues(appRoot);
        var host = ResolveHost(GetFirstValue(envValues, "HOST", "NITRO_HOST") ?? "localhost");
        var nitroPort = GetFirstValue(envValues, "PORT", "NITRO_PORT") ?? "3000";
        var p2pPort = GetFirstValue(envValues, "P2P_PORT") ?? "3001";

        return new BundledAppLayout(
            appRoot,
            Path.Combine(appRoot, "runtimes", "node", "node.exe"),
            Path.Combine(appRoot, "scripts", "first-run-install.mjs"),
            Path.Combine(appRoot, "scripts", "start-production.mjs"),
            Path.Combine(appRoot, "server", "python", ".venv", "Scripts", "python.exe"),
            Path.Combine(appRoot, "models", "insightface"),
            $"http://{host}:{nitroPort}",
            $"http://{host}:{p2pPort}");
    }

    public void Validate()
    {
        if (!Directory.Exists(AppRoot))
        {
            throw new DirectoryNotFoundException($"Bundled app directory not found: {AppRoot}");
        }

        if (!File.Exists(NodeExe))
        {
            throw new FileNotFoundException("Bundled Node runtime not found.", NodeExe);
        }

        if (!File.Exists(EntryScript))
        {
            throw new FileNotFoundException("Bundled production entrypoint not found.", EntryScript);
        }

        if (!File.Exists(FirstRunInstallScript))
        {
            throw new FileNotFoundException("Bundled dependency bootstrap script not found.", FirstRunInstallScript);
        }
    }

    private static string ResolveAppRoot(string launcherRoot)
    {
        var probes = new List<string>();
        var envRoot = Environment.GetEnvironmentVariable("KIOSK_APP_ROOT");

        if (!string.IsNullOrWhiteSpace(envRoot))
        {
            probes.Add(envRoot);
        }

        probes.Add(launcherRoot);
        probes.Add(Path.Combine(launcherRoot, "app"));
        probes.Add(Path.Combine(launcherRoot, "..", "app"));
        probes.Add(Path.Combine(launcherRoot, "..", "..", "app"));

        foreach (var probe in probes)
        {
            var fullPath = Path.GetFullPath(probe);
            if (LooksLikeAppRoot(fullPath))
            {
                return fullPath;
            }
        }

        return Path.GetFullPath(probes[0]);
    }

    private static bool LooksLikeAppRoot(string root)
    {
        return File.Exists(Path.Combine(root, "scripts", "start-production.mjs"))
            && File.Exists(Path.Combine(root, "runtimes", "node", "node.exe"));
    }

    private static Dictionary<string, string> LoadEnvValues(string appRoot)
    {
        var values = new Dictionary<string, string>(StringComparer.OrdinalIgnoreCase);
        var envPaths = new[]
        {
            Path.Combine(appRoot, ".env"),
            Path.Combine(appRoot, ".env.local"),
            Path.Combine(appRoot, "config", ".env"),
            Path.Combine(appRoot, "config", ".env.local"),
        };

        foreach (var envPath in envPaths)
        {
            if (!File.Exists(envPath))
            {
                continue;
            }

            foreach (var rawLine in File.ReadAllLines(envPath))
            {
                var line = rawLine.Trim();
                if (line.Length == 0 || line.StartsWith("#", StringComparison.Ordinal))
                {
                    continue;
                }

                var separator = line.IndexOf('=');
                if (separator <= 0)
                {
                    continue;
                }

                var key = line.Substring(0, separator).Trim();
                var value = line.Substring(separator + 1).Trim();
                if (value.Length >= 2
                    && ((value.StartsWith("\"", StringComparison.Ordinal) && value.EndsWith("\"", StringComparison.Ordinal))
                    || (value.StartsWith("'", StringComparison.Ordinal) && value.EndsWith("'", StringComparison.Ordinal))))
                {
                    value = value.Substring(1, value.Length - 2);
                }

                values[key] = value;
            }
        }

        return values;
    }

    private static string GetFirstValue(IReadOnlyDictionary<string, string> values, params string[] keys)
    {
        foreach (var key in keys)
        {
            var envValue = Environment.GetEnvironmentVariable(key);
            if (!string.IsNullOrWhiteSpace(envValue))
            {
                return envValue;
            }

            if (values.TryGetValue(key, out var fileValue) && !string.IsNullOrWhiteSpace(fileValue))
            {
                return fileValue;
            }
        }

        return null;
    }

    private static string ResolveHost(string host)
    {
        return host switch
        {
            "" => "localhost",
            "0.0.0.0" => "localhost",
            "::" => "localhost",
            "::0" => "localhost",
            "*" => "localhost",
            "+" => "localhost",
            _ => host,
        };
    }
}
