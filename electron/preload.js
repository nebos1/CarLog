const { contextBridge, ipcRenderer } = require("electron");

// make bridge between UI and main db process
contextBridge.exposeInMainWorld("CarLog", {
    listVehicles: () => ipcRenderer.invoke("vehicles:list"),
    getVehicle: id => ipcRenderer.invoke("vehicles:details", id),
    saveService: (id, service) => ipcRenderer.invoke("vehicles:service", id, service),
    saveVehicle: (id, fields) => ipcRenderer.invoke("vehicles:save", id, fields)
});
