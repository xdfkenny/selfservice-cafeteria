import { app, BrowserWindow, ipcMain, powerMonitor, powerSaveBlocker } from 'electron';
import path from 'path';
import { createLogger } from '@kiosk-pro/infrastructure';

const logger = createLogger('kiosk-main');

let mainWindow: BrowserWindow | null = null;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1080,
    height: 1920,
    fullscreen: true,
    frame: false,
    kiosk: true,
    webPreferences: {
      preload: path.join(__dirname, '../preload/index.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
    },
  });

  if (process.env.NODE_ENV === 'development') {
    mainWindow.loadURL('http://localhost:5173');
    mainWindow.webContents.openDevTools({ mode: 'detach' });
  } else {
    mainWindow.loadFile(path.join(__dirname, '../renderer/index.html'));
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
  });

  // Prevent power save / screen saver during operation
  powerMonitor.on('suspend', () => {
    powerSaveBlocker.start('prevent-display-sleep');
  });
}

app.whenReady().then(() => {
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

// IPC Handlers
ipcMain.handle('system:version', () => {
  return app.getVersion();
});

ipcMain.handle('system:restart', () => {
  app.relaunch();
  app.quit();
});

ipcMain.handle('system:get-env', (_event, key: string) => {
  return process.env[key] || null;
});

logger.info('Kiosk main process initialized');
