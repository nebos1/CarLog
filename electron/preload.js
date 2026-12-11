const { contextBridge, ipcRenderer } = require("electron");

// make bridge between UI and main db process
contextBridge.exposeInMainWorld("CarLog", {
    signup: (account) => ipcRenderer.invoke('auth:signup', account),
    login: (credentials) => ipcRenderer.invoke('auth:login', credentials),
    getCurrentUser: () => ipcRenderer.invoke('auth:getCurrentUser'),
    logout: () => ipcRenderer.invoke('auth:logout')
});