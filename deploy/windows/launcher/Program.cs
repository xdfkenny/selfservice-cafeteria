using System;
using System.Windows.Forms;

namespace CafeteriaLauncher;

internal static class Program
{
    [STAThread]
    private static void Main(string[] args)
    {
        foreach (var arg in args)
        {
            if (arg.StartsWith("--veloapp-", StringComparison.OrdinalIgnoreCase))
            {
                return;
            }
        }

        Application.EnableVisualStyles();
        Application.SetCompatibleTextRenderingDefault(false);
        Application.Run(new LauncherForm());
    }
}
