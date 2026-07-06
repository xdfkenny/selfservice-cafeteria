import { autoUpdater } from 'electron-updater';
import { BrowserWindow, dialog, ipcMain, app } from 'electron';
import { createLogger } from '@kiosk-pro/infrastructure';

const logger = createLogger('kiosk-updater');

export class UpdateManager {
  private checkInterval: NodeJS.Timeout | null = null;

  constructor(private mainWindow: BrowserWindow) {
    autoUpdater.autoDownload = false;
    autoUpdater.autoInstallOnAppQuit = true;

    autoUpdater.setFeedURL({
      provider: 'generic',
      url: process.env.UPDATE_SERVER_URL || 'https://updates.kiosk-pro.io',
      channel: this.getUpdateChannel(),
    });

    this.registerEvents();
    this.registerIpcHandlers();
  }

  startChecking(intervalMinutes = 60): void {
    setTimeout(() => this.check(), 5000);

    this.checkInterval = setInterval(() => {
      this.check();
    }, intervalMinutes * 60 * 1000);
  }

  stopChecking(): void {
    if (this.checkInterval) {
      clearInterval(this.checkInterval);
      this.checkInterval = null;
    }
  }

  private async check(): Promise<void> {
    try {
      const result = await autoUpdater.checkForUpdates();
      if (result) {
        logger.info({ version: result.updateInfo.version }, 'Update available');
      }
    } catch (err) {
      logger.warn({ err }, 'Update check failed');
    }
  }

  private registerEvents(): void {
    autoUpdater.on('checking-for-update', () => {
      this.mainWindow.webContents.send('update:checking');
    });

    autoUpdater.on('update-available', (info) => {
      this.mainWindow.webContents.send('update:available', info);

      if (
        typeof info.releaseNotes === 'string' &&
        info.releaseNotes.includes('[CRITICAL]')
      ) {
        autoUpdater.downloadUpdate();
      }
    });

    autoUpdater.on('update-not-available', () => {
      this.mainWindow.webContents.send('update:not-available');
    });

    autoUpdater.on('download-progress', (progress) => {
      this.mainWindow.webContents.send('update:progress', progress);
    });

    autoUpdater.on('update-downloaded', (info) => {
      this.mainWindow.webContents.send('update:ready', info);
      this.promptInstall();
    });

    autoUpdater.on('error', (err) => {
      logger.error({ err }, 'Update error');
      this.mainWindow.webContents.send('update:error', err.message);
    });
  }

  private registerIpcHandlers(): void {
    ipcMain.handle('update:check', () => this.check());
    ipcMain.handle('update:install', () => {
      autoUpdater.quitAndInstall();
    });
    ipcMain.handle('update:download', () => autoUpdater.downloadUpdate());
  }

  private async promptInstall(): Promise<void> {
    const result = await dialog.showMessageBox(this.mainWindow, {
      type: 'info',
      title: 'Update Ready',
      message: 'A new version is ready to install.',
      detail: 'The application will restart to apply the update.',
      buttons: ['Install Now', 'Later'],
      defaultId: 0,
      cancelId: 1,
    });

    if (result.response === 0) {
      autoUpdater.quitAndInstall();
    }
  }

  private getUpdateChannel(): 'stable' | 'beta' | 'alpha' {
    const version = app.getVersion();
    if (version.includes('alpha')) return 'alpha';
    if (version.includes('beta') || version.includes('rc')) return 'beta';
    return 'stable';
  }
}
