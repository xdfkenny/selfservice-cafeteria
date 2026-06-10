import { app, BrowserWindow, ipcMain, shell } from 'electron'
import { join } from 'node:path'
import { electronApp, optimizer } from '@electron-toolkit/utils'
import { configureAutoUpdates } from './autoUpdate'
import { KioskSupervisor } from './kioskSupervisor'

let mainWindow: BrowserWindow | null = null
let supervisor: KioskSupervisor | null = null

function createMainWindow(): BrowserWindow {
  const window = new BrowserWindow({
    width: 1040,
    height: 720,
    minWidth: 900,
    minHeight: 620,
    show: false,
    backgroundColor: '#f7f5ef',
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      sandbox: false,
      contextIsolation: true,
      nodeIntegration: false,
    },
  })

  window.once('ready-to-show', () => window.show())
  window.webContents.setWindowOpenHandler((details) => {
    shell.openExternal(details.url)
    return { action: 'deny' }
  })

  if (process.env.ELECTRON_RENDERER_URL) {
    window.loadURL(process.env.ELECTRON_RENDERER_URL)
  } else {
    window.loadFile(join(__dirname, '../renderer/index.html'))
  }

  return window
}

function registerIpc(): void {
  ipcMain.handle('kiosk:getStatus', () => supervisor?.getSnapshot())
  ipcMain.handle('kiosk:refresh', () => supervisor?.refresh())
  ipcMain.handle('kiosk:start', async () => supervisor?.start())
  ipcMain.handle('kiosk:stop', () => supervisor?.stop())
  ipcMain.handle('kiosk:restart', async () => supervisor?.restart())
  ipcMain.handle('kiosk:open', async () => {
    const url = supervisor?.getSnapshot().layout.launchUrl
    if (url) await shell.openExternal(url)
  })
}

const gotLock = app.requestSingleInstanceLock()

if (!gotLock) {
  app.quit()
} else {
  app.whenReady().then(() => {
    electronApp.setAppUserModelId('com.selfservicecafeteria.kiosk')
    app.on('browser-window-created', (_, window) => optimizer.watchWindowShortcuts(window))

    supervisor = new KioskSupervisor()
    registerIpc()
    mainWindow = createMainWindow()
    supervisor.attachWindow(mainWindow)
    configureAutoUpdates()
  })

  app.on('second-instance', () => {
    if (!mainWindow) return
    if (mainWindow.isMinimized()) mainWindow.restore()
    mainWindow.focus()
  })

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      mainWindow = createMainWindow()
      if (supervisor) supervisor.attachWindow(mainWindow)
    }
  })

  app.on('before-quit', () => {
    supervisor?.stop()
  })
}
