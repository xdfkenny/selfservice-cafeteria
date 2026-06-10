import { app } from 'electron'
import { autoUpdater } from 'electron-updater'

function isEnabled(): boolean {
  const value = String(process.env.KIOSK_AUTO_UPDATE_ENABLED || '').trim().toLowerCase()
  if (['0', 'false', 'no', 'off'].includes(value)) return false
  if (['1', 'true', 'yes', 'on'].includes(value)) return true
  return app.isPackaged
}

export function configureAutoUpdates(): void {
  if (!isEnabled()) {
    return
  }

  const channel = String(process.env.ELECTRON_BUILDER_CHANNEL || process.env.KIOSK_UPDATE_CHANNEL || '').trim()
  if (channel) {
    autoUpdater.channel = channel
  }

  autoUpdater.autoDownload = false
  autoUpdater.autoInstallOnAppQuit = true

  autoUpdater.on('checking-for-update', () => {
    console.log('[launcher:update] Checking for updates')
  })

  autoUpdater.on('update-available', (info) => {
    console.log(`[launcher:update] Update available: ${info.version}`)
    autoUpdater.downloadUpdate().catch((error) => {
      console.warn('[launcher:update] Failed to download update', error)
    })
  })

  autoUpdater.on('update-not-available', () => {
    console.log('[launcher:update] No update available')
  })

  autoUpdater.on('update-downloaded', (info) => {
    console.log(`[launcher:update] Update downloaded: ${info.version}`)
  })

  autoUpdater.on('error', (error) => {
    console.warn('[launcher:update] Update check failed', error)
  })

  setTimeout(() => {
    autoUpdater.checkForUpdates().catch((error) => {
      console.warn('[launcher:update] Update check failed', error)
    })
  }, 15_000)
}
