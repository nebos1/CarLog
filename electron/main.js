const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('node:path');
const { InitializeDatabase, getDatabase } = require("./database.js");
const { saveVehicle } = require("./database/vehicles/save.js");
const { saveService } = require("./database/vehicles/service.js");

const minimumWidth = 800;
const minimumHeight = 600;

function createWindow() {
    const win = new BrowserWindow({
        width: minimumWidth,
        height: minimumHeight,

        minWidth: minimumWidth,
        minHeight: minimumHeight,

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
        if (input.type === 'keyDown' && input.alt && input.key === 'ArrowLeft') {
            event.preventDefault();
            if (win.webContents.navigationHistory.canGoBack()) win.webContents.navigationHistory.goBack();
        }
        if (input.type === 'keyDown' && input.key === 'F12') {
            event.preventDefault();
            win.webContents.toggleDevTools();
        }
    });

}

app.whenReady().then(() => {
    InitializeDatabase();
    ipcMain.handle("vehicles:list", () => {
        return getDatabase().prepare(`
            SELECT v.*, v_r.visit_date, v_r.summary, d.reading, d.unit, d.status, d.actual, d.estimated
            FROM vehicles v
            LEFT JOIN vehicle_details d ON d.vehicle_id = v.id
            LEFT JOIN vehicle_reports v_r ON v_r.id = (
                SELECT id FROM vehicle_reports WHERE vehicle_id = v.id
                ORDER BY visit_date DESC, id DESC LIMIT 1
            )
            ORDER BY v_r.visit_date DESC, v_r.id DESC, v.id
        `).all();
    });

    ipcMain.handle("vehicles:details", (_event, id) => {
        if (!Number.isSafeInteger(id) || id < 1) return null;

        const db = getDatabase();
        const vehicle = db.prepare(`
            SELECT v.*, d.owner, d.phone, d.engine, d.fuel, d.power, d.drive, d.color,
                   d.generation, d.first_registration, d.gearbox_code, d.gears,
                   d.reading, d.unit, d.status, d.actual, d.estimated
            FROM vehicles v
            LEFT JOIN vehicle_details d ON d.vehicle_id = v.id
            WHERE v.id = ?
        `).get(id);
        if (!vehicle) return null;

        vehicle.visits = db.prepare(`
            SELECT r.id, r.visit_date, r.summary, d.reading, d.complaint, d.work_done,
                   d.parts, d.parts_cents, d.labour_cents, d.unit, d.status, d.actual, d.estimated
            FROM vehicle_reports r
            LEFT JOIN report_details d ON d.report_id = r.id
            WHERE r.vehicle_id = ?
            ORDER BY r.visit_date DESC, r.id DESC
        `).all(id);
        const visits = new Map(vehicle.visits.map(visit => [visit.id, visit]));
        const parts = db.prepare(`
            SELECT p.report_id, p.name, p.quantity, p.unit_cents
            FROM report_parts p JOIN vehicle_reports r ON r.id = p.report_id
            WHERE r.vehicle_id = ? ORDER BY p.id
        `).all(id);
        for (const part of parts) {
            const visit = visits.get(part.report_id);
            if (!visit.items) visit.items = [];
            visit.items.push(part);
        }
        return vehicle;
    });

    ipcMain.handle("vehicles:service", (_event, id, service) => {
        return saveService(getDatabase(), id, service);
    });

    ipcMain.handle("vehicles:save", (_event, id, fields) => {
        return saveVehicle(getDatabase(), id, fields);
    });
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
