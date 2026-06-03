using System;
using System.Collections.Generic;
using System.IO;
using System.Net.Http;
using System.Net.Http.Headers;
using System.Reflection;
using System.Threading.Tasks;
using System.Web.Script.Serialization;

namespace CafeteriaLauncher;

internal sealed class GitHubReleaseUpdater : IDisposable
{
    private readonly HttpClient httpClient;
    private readonly string repository;
    private readonly bool allowPrereleases;
    private readonly JavaScriptSerializer serializer;

    private GitHubReleaseUpdater(
        bool enabled,
        string repository,
        bool allowPrereleases,
        bool autoApply,
        int pollMinutes,
        string token)
    {
        Enabled = enabled && !string.IsNullOrWhiteSpace(repository);
        this.repository = repository.Trim();
        this.allowPrereleases = allowPrereleases;
        AutoApply = autoApply;
        PollInterval = TimeSpan.FromMinutes(Math.Max(5, pollMinutes));
        CurrentVersion = GetCurrentVersion();

        httpClient = new HttpClient
        {
            Timeout = TimeSpan.FromSeconds(30),
        };
        httpClient.DefaultRequestHeaders.UserAgent.ParseAdd("SelfServiceCafeteriaLauncher/1.0");
        httpClient.DefaultRequestHeaders.Accept.Add(new MediaTypeWithQualityHeaderValue("application/vnd.github+json"));

        if (!string.IsNullOrWhiteSpace(token))
        {
            httpClient.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", token.Trim());
        }

        serializer = new JavaScriptSerializer
        {
            MaxJsonLength = int.MaxValue,
        };
    }

    public bool Enabled { get; }

    public bool AutoApply { get; }

    public TimeSpan PollInterval { get; }

    public string CurrentVersion { get; }

    public string SourceDescription => $"GitHub Releases: {repository}";

    public static GitHubReleaseUpdater FromLayout(BundledAppLayout layout)
    {
        return new GitHubReleaseUpdater(
            layout.UpdateEnabled,
            layout.UpdateRepository,
            layout.UpdateAllowPrereleases,
            layout.AutoApplyUpdates,
            layout.UpdatePollMinutes,
            layout.UpdateToken);
    }

    public async Task<GitHubReleaseUpdate> CheckForUpdatesAsync()
    {
        if (!Enabled)
        {
            return null;
        }

        var apiUrl = $"https://api.github.com/repos/{repository}/releases";
        var json = await httpClient.GetStringAsync(apiUrl);
        var releases = serializer.DeserializeObject(json) as object[];
        if (releases == null)
        {
            return null;
        }

        var current = SemanticVersion.Parse(CurrentVersion);
        GitHubReleaseUpdate best = null;
        SemanticVersion bestVersion = null;

        foreach (var item in releases)
        {
            if (item is not Dictionary<string, object> release)
            {
                continue;
            }

            if (GetBool(release, "draft"))
            {
                continue;
            }

            var isPrerelease = GetBool(release, "prerelease");
            if (isPrerelease && !allowPrereleases)
            {
                continue;
            }

            var tagName = GetString(release, "tag_name");
            if (!SemanticVersion.TryParse(tagName, out var candidateVersion))
            {
                continue;
            }

            if (candidateVersion.CompareTo(current) <= 0)
            {
                continue;
            }

            var setupAsset = FindSetupAsset(release);
            if (setupAsset == null)
            {
                continue;
            }

            if (bestVersion != null && candidateVersion.CompareTo(bestVersion) <= 0)
            {
                continue;
            }

            bestVersion = candidateVersion;
            best = new GitHubReleaseUpdate(
                candidateVersion.Original,
                tagName,
                GetString(release, "html_url"),
                setupAsset.Name,
                setupAsset.DownloadUrl);
        }

        return best;
    }

    public async Task<string> DownloadSetupAsync(GitHubReleaseUpdate update)
    {
        var safeName = update.SetupAssetName.Replace(Path.DirectorySeparatorChar, '-').Replace(Path.AltDirectorySeparatorChar, '-');
        var destination = Path.Combine(Path.GetTempPath(), $"cafeteria-update-{update.Version}-{safeName}");

        using (var response = await httpClient.GetAsync(update.SetupDownloadUrl, HttpCompletionOption.ResponseHeadersRead))
        {
            response.EnsureSuccessStatusCode();
            using (var input = await response.Content.ReadAsStreamAsync())
            using (var output = new FileStream(destination, FileMode.Create, FileAccess.Write, FileShare.None))
            {
                await input.CopyToAsync(output);
            }
        }

        return destination;
    }

    public void Dispose()
    {
        httpClient.Dispose();
    }

    private static string GetCurrentVersion()
    {
        var assembly = Assembly.GetExecutingAssembly();
        var info = assembly.GetCustomAttribute<AssemblyInformationalVersionAttribute>()?.InformationalVersion;
        if (!string.IsNullOrWhiteSpace(info))
        {
            return info;
        }

        return assembly.GetName().Version?.ToString() ?? "0.0.0";
    }

    private static ReleaseAsset FindSetupAsset(Dictionary<string, object> release)
    {
        if (!release.TryGetValue("assets", out var assetsValue) || assetsValue is not object[] assets)
        {
            return null;
        }

        foreach (var item in assets)
        {
            if (item is not Dictionary<string, object> asset)
            {
                continue;
            }

            var name = GetString(asset, "name");
            if (!name.EndsWith("-win-Setup.exe", StringComparison.OrdinalIgnoreCase))
            {
                continue;
            }

            var url = GetString(asset, "browser_download_url");
            if (!string.IsNullOrWhiteSpace(url))
            {
                return new ReleaseAsset(name, url);
            }
        }

        return null;
    }

    private static string GetString(Dictionary<string, object> values, string key)
    {
        return values.TryGetValue(key, out var value) ? Convert.ToString(value) ?? string.Empty : string.Empty;
    }

    private static bool GetBool(Dictionary<string, object> values, string key)
    {
        return values.TryGetValue(key, out var value) && value is bool parsed && parsed;
    }

    private sealed class ReleaseAsset
    {
        public ReleaseAsset(string name, string downloadUrl)
        {
            Name = name;
            DownloadUrl = downloadUrl;
        }

        public string Name { get; }

        public string DownloadUrl { get; }
    }

    private sealed class SemanticVersion : IComparable<SemanticVersion>
    {
        private SemanticVersion(string original, int major, int minor, int patch, string prerelease)
        {
            Original = original;
            Major = major;
            Minor = minor;
            Patch = patch;
            Prerelease = prerelease ?? string.Empty;
        }

        public string Original { get; }

        private int Major { get; }

        private int Minor { get; }

        private int Patch { get; }

        private string Prerelease { get; }

        public static SemanticVersion Parse(string value)
        {
            return TryParse(value, out var parsed) ? parsed : new SemanticVersion("0.0.0", 0, 0, 0, string.Empty);
        }

        public static bool TryParse(string value, out SemanticVersion version)
        {
            version = null;
            if (string.IsNullOrWhiteSpace(value))
            {
                return false;
            }

            var normalized = value.Trim();
            if (normalized.StartsWith("v", StringComparison.OrdinalIgnoreCase))
            {
                normalized = normalized.Substring(1);
            }

            var plusIndex = normalized.IndexOf('+');
            if (plusIndex >= 0)
            {
                normalized = normalized.Substring(0, plusIndex);
            }

            var prerelease = string.Empty;
            var dashIndex = normalized.IndexOf('-');
            if (dashIndex >= 0)
            {
                prerelease = normalized.Substring(dashIndex + 1);
                normalized = normalized.Substring(0, dashIndex);
            }

            var parts = normalized.Split('.');
            if (parts.Length < 3
                || !int.TryParse(parts[0], out var major)
                || !int.TryParse(parts[1], out var minor)
                || !int.TryParse(parts[2], out var patch))
            {
                return false;
            }

            version = new SemanticVersion(value.Trim().TrimStart('v', 'V'), major, minor, patch, prerelease);
            return true;
        }

        public int CompareTo(SemanticVersion other)
        {
            if (other == null) return 1;

            var major = Major.CompareTo(other.Major);
            if (major != 0) return major;
            var minor = Minor.CompareTo(other.Minor);
            if (minor != 0) return minor;
            var patch = Patch.CompareTo(other.Patch);
            if (patch != 0) return patch;

            if (Prerelease.Length == 0 && other.Prerelease.Length > 0) return 1;
            if (Prerelease.Length > 0 && other.Prerelease.Length == 0) return -1;
            if (Prerelease.Length == 0) return 0;

            return ComparePrerelease(Prerelease, other.Prerelease);
        }

        private static int ComparePrerelease(string left, string right)
        {
            var leftParts = left.Split('.');
            var rightParts = right.Split('.');
            var length = Math.Max(leftParts.Length, rightParts.Length);

            for (var index = 0; index < length; index += 1)
            {
                if (index >= leftParts.Length) return -1;
                if (index >= rightParts.Length) return 1;

                var leftNumeric = int.TryParse(leftParts[index], out var leftNumber);
                var rightNumeric = int.TryParse(rightParts[index], out var rightNumber);

                if (leftNumeric && rightNumeric)
                {
                    var numberCompare = leftNumber.CompareTo(rightNumber);
                    if (numberCompare != 0) return numberCompare;
                    continue;
                }

                if (leftNumeric) return -1;
                if (rightNumeric) return 1;

                var textCompare = string.Compare(leftParts[index], rightParts[index], StringComparison.OrdinalIgnoreCase);
                if (textCompare != 0) return textCompare;
            }

            return 0;
        }
    }
}

internal sealed class GitHubReleaseUpdate
{
    public GitHubReleaseUpdate(string version, string tagName, string releaseUrl, string setupAssetName, string setupDownloadUrl)
    {
        Version = version;
        TagName = tagName;
        ReleaseUrl = releaseUrl;
        SetupAssetName = setupAssetName;
        SetupDownloadUrl = setupDownloadUrl;
    }

    public string Version { get; }

    public string TagName { get; }

    public string ReleaseUrl { get; }

    public string SetupAssetName { get; }

    public string SetupDownloadUrl { get; }
}
