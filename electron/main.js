const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('node:path');
const { InitializeDatabase } = require("./database.js");
const { createAccount, login } = require("./services/auth.js");

function createWindow() {
    const win = new BrowserWindow({
        startingWidth: 800,
        startingHeight: 600,

        minWidth: 800,
        minHeight: 600,

        resizable: true,
        maximizable: true,
        fullscreenable: true,

        title: 'CarLog',

        icon: path.join(__dirname, '../assets/logo.png'),  

        autoHideMenuBar: true,
        webPreferences: {
            preload: path.join(__dirname, 'preload.js'),
            nodeIntegration: false,
            contextIsolation: true,
            defaultFontFamily: {
                standard: 'Arial'
            },
            defaultFontSize: 16,
            devTools: false,
            enableWebSQL: false,
            spellcheck: false,
            textAreasAreResizable: false,
            safeDialogs: true,
            enablePreferredSizeMode: true
        }
    });

    win.loadFile(path.join(__dirname, '../pages/starting-point/starting-point.html'));
    win.webContents.openDevTools({ mode: 'detach' });
    win.setMenu(null);


    win.webContents.on('before-input-event', (event, input) =>  {
        if (input.type === 'keyDown' && input.key === 'F12') {
            event.preventDefault();
            win.webContents.toggleDevTools();
        }
    });

}

app.whenReady().then(() => {
    InitializeDatabase();
    ipcMain.handle("auth:signup", (_event, account) => createAccount(account));
    ipcMain.handle("auth:login", (_event, credentials) => login(credentials));
    createWindow();

    app.on('activate', function() {
        if(BrowserWindow.getAllWindows().length === 0) createWindow() 
    })
}).catch((error) => {
    console.error('CarLog could not start:', error);
    app.exit(1);
});

app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') {
        app.quit();
    }
});
