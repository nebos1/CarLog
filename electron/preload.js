const { contextBridge, ipcRenderer, webUtils } = require("electron");

// make bridge between UI and main db process
contextBridge.exposeInMainWorld("CarLog", {
    settings: ipcRenderer.sendSync("settings:read"),
    dragShortcut: () => ipcRenderer.invoke("shortcut:drag"),
    changeSetting: (key, value) => ipcRenderer.invoke("settings:change", key, value),
    backupInfo: () => ipcRenderer.invoke("backup:info"),
    exportBackup: () => ipcRenderer.invoke("backup:export"),
    showBackup: () => ipcRenderer.invoke("backup:show"),
    restoreBackup: file => ipcRenderer.invoke("backup:restore", webUtils.getPathForFile(file)),
    dashboard: () => ipcRenderer.invoke("dashboard"),
    history: () => ipcRenderer.invoke("service:history"),
    reminders: () => ipcRenderer.invoke("reminders:list"),
    saveReminder: data => ipcRenderer.invoke("reminders:save", data),
    setReminder: (id, action) => ipcRenderer.invoke("reminders:action", id, action),
    duplicates: (id, vin, plate) => ipcRenderer.invoke("vehicles:duplicates", id, vin, plate),
    viewed: id => ipcRenderer.invoke("vehicles:viewed", id),
    listVehicles: () => ipcRenderer.invoke("vehicles:list"),
    getVehicle: id => ipcRenderer.invoke("vehicles:details", id),
    deleteVehicle: vehicle => ipcRenderer.invoke("vehicles:delete", vehicle),
    saveService: (id, service) => ipcRenderer.invoke("vehicles:service", id, service),
    deleteService: (id, reportId, revision) => ipcRenderer.invoke("vehicles:delete-service", id, reportId, revision),
    saveVehicle: (id, fields) => ipcRenderer.invoke("vehicles:save", id, fields)
});
