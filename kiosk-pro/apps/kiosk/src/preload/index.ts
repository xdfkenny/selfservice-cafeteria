import { contextBridge, ipcRenderer } from 'electron';

contextBridge.exposeInMainWorld('electronAPI', {
  face: {
    enroll: (imageData: ImageData) =>
      ipcRenderer.invoke('face:enroll', imageData),
    recognize: (imageData: ImageData) =>
      ipcRenderer.invoke('face:recognize', imageData),
    verify: (recordId: string, imageData: ImageData) =>
      ipcRenderer.invoke('face:verify', recordId, imageData),
  },
  pos: {
    initPayment: (amount: number) =>
      ipcRenderer.invoke('pos:init-payment', amount),
    cancelPayment: () =>
      ipcRenderer.invoke('pos:cancel-payment'),
    onStatusChange: (callback: (status: any) => void) => {
      const handler = (_event: any, status: any) => callback(status);
      ipcRenderer.on('pos:status-change', handler);
      return () => ipcRenderer.removeListener('pos:status-change', handler);
    },
  },
  printer: {
    printReceipt: (orderData: any) =>
      ipcRenderer.invoke('printer:receipt', orderData),
    getStatus: () => ipcRenderer.invoke('printer:status'),
  },
  updates: {
    check: () => ipcRenderer.invoke('update:check'),
    download: () => ipcRenderer.invoke('update:download'),
    install: () => ipcRenderer.invoke('update:install'),
    onAvailable: (callback: (info: any) => void) => {
      const handler = (_event: any, info: any) => callback(info);
      ipcRenderer.on('update:available', handler);
      return () => ipcRenderer.removeListener('update:available', handler);
    },
    onProgress: (callback: (progress: any) => void) => {
      const handler = (_event: any, progress: any) => callback(progress);
      ipcRenderer.on('update:progress', handler);
      return () => ipcRenderer.removeListener('update:progress', handler);
    },
    onReady: (callback: (info: any) => void) => {
      const handler = (_event: any, info: any) => callback(info);
      ipcRenderer.on('update:ready', handler);
      return () => ipcRenderer.removeListener('update:ready', handler);
    },
  },
  p2p: {
    getPeers: () => ipcRenderer.invoke('p2p:peers'),
    onSync: (callback: (data: any) => void) => {
      const handler = (_event: any, data: any) => callback(data);
      ipcRenderer.on('p2p:sync', handler);
      return () => ipcRenderer.removeListener('p2p:sync', handler);
    },
  },
  system: {
    restart: () => ipcRenderer.invoke('system:restart'),
    getVersion: () => ipcRenderer.invoke('system:version'),
    getEnv: (key: string) => ipcRenderer.invoke('system:get-env', key),
  },
});
