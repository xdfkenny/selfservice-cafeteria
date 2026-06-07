import { contextBridge, ipcRenderer } from 'electron'
import type { SupervisorSnapshot } from '../main/kioskSupervisor'

const api = {
  getStatus: (): Promise<SupervisorSnapshot> => ipcRenderer.invoke('kiosk:getStatus'),
  refresh: (): Promise<SupervisorSnapshot> => ipcRenderer.invoke('kiosk:refresh'),
  start: (): Promise<SupervisorSnapshot> => ipcRenderer.invoke('kiosk:start'),
  stop: (): Promise<SupervisorSnapshot> => ipcRenderer.invoke('kiosk:stop'),
  restart: (): Promise<SupervisorSnapshot> => ipcRenderer.invoke('kiosk:restart'),
  open: (): Promise<void> => ipcRenderer.invoke('kiosk:open'),
  onStatus: (callback: (snapshot: SupervisorSnapshot) => void): (() => void) => {
    const listener = (_event: Electron.IpcRendererEvent, snapshot: SupervisorSnapshot) => callback(snapshot)
    ipcRenderer.on('kiosk:status', listener)
    return () => ipcRenderer.removeListener('kiosk:status', listener)
  },
}

contextBridge.exposeInMainWorld('kiosk', api)

export type KioskBridge = typeof api
