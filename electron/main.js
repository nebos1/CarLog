const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('node:path');
const fs = require('node:fs');
const { InitializeDatabase, getDatabase } = require("./database.js");
const { saveVehicle, duplicates } = require("./database/vehicles/save.js");
const { saveService, deleteService } = require("./database/vehicles/service.js");

const minimumWidth = 800;
const minimumHeight = 600;

// Keep the same database directory as npm start on case-sensitive systems.
if (app.isPackaged && !app.commandLine.hasSwitch("user-data-dir")) {
    const profile = path.join(app.getPath("appData"), "carlog");
    const existing = app.getPath("userData");
    if (fs.existsSync(path.join(profile, "carlog.db")) || !fs.existsSync(path.join(existing, "carlog.db"))) {
        fs.mkdirSync(profile, { recursive: true });
        app.setPath("userData", profile);
    }
}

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
    win.setMenu(null);


    win.webContents.on('before-input-event', (event, input) =>  {
        if (input.type === 'keyDown' && input.alt && input.key === 'ArrowLeft') {
            event.preventDefault();
            if (win.webContents.navigationHistory.canGoBack()) win.webContents.navigationHistory.goBack();
        }
    });

}

app.whenReady().then(() => {
    InitializeDatabase();
    const db = getDatabase();
    require("./settings.js").registerSettings(db);
    require("./reminders.js").registerReminders(db);
    ipcMain.handle("service:history", () => db.prepare(`
        SELECT v.id, v.make, v.model, v.registration_plate, v.silhouette, v.vin,
            r.id AS report, r.visit_date, r.summary, d.complaint, d.work_done, d.parts,
            (SELECT group_concat(name, ' ') FROM report_parts WHERE report_id = r.id) AS items
        FROM vehicle_reports r JOIN vehicles v ON v.id = r.vehicle_id
        LEFT JOIN report_details d ON d.report_id = r.id
        ORDER BY r.visit_date DESC, r.id DESC
    `).all());
    ipcMain.handle("vehicles:duplicates", (_event, id, vin, plate) => duplicates(db, id, vin, plate));
    ipcMain.handle("dashboard", () => {
        const counts = db.prepare(`
            SELECT (SELECT count(*) FROM vehicles) AS vehicles, count(*) AS services,
                count(*) FILTER (WHERE substr(visit_date, 1, 7) = strftime('%Y-%m','now','localtime')) AS month
            FROM vehicle_reports
        `).get();
        const activity = db.prepare(`
            SELECT v.id, v.make, v.model, v.registration_plate, v.silhouette, r.visit_date, r.id AS report
            FROM vehicle_reports r JOIN vehicles v ON v.id = r.vehicle_id
            ORDER BY r.visit_date DESC, r.id DESC LIMIT 5
        `).all();
        const recent = db.prepare(`
            SELECT v.id, v.make, v.model, v.registration_plate, v.silhouette
            FROM recent_vehicles a JOIN vehicles v ON v.id = a.vehicle_id
            ORDER BY a.position DESC LIMIT 3
        `).all();
        return { counts, activity, recent };
    });

    ipcMain.handle("vehicles:viewed", (_event, id) => {
        if (!Number.isSafeInteger(id)) return;
        db.prepare("INSERT OR REPLACE INTO recent_vehicles(vehicle_id) SELECT id FROM vehicles WHERE id = ?").run(id);
        db.exec("DELETE FROM recent_vehicles WHERE position NOT IN (SELECT position FROM recent_vehicles ORDER BY position DESC LIMIT 3)");
    });

    ipcMain.handle("vehicles:list", () => {
        return getDatabase().prepare(`
            SELECT v.*, v_r.visit_date, v_r.summary, d.owner, d.phone, d.reading, d.unit, d.status, d.actual, d.estimated
            FROM vehicles v
            LEFT JOIN vehicle_details d ON d.vehicle_id = v.id
            LEFT JOIN vehicle_reports v_r ON v_r.id = (
                SELECT id FROM vehicle_reports WHERE vehicle_id = v.id
                ORDER BY visit_date DESC, id DESC LIMIT 1
            )
            ORDER BY v_r.visit_date DESC, v_r.id DESC, v.id
        `).all();
    });

    function readVehicle(id) {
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
        vehicle.reminders = db.prepare("SELECT * FROM reminders WHERE vehicle_id = ? ORDER BY id").all(id);

        vehicle.visits = db.prepare(`
            SELECT r.id, r.revision, r.visit_date, r.summary, r.currency, d.reading, d.complaint, d.work_done,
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
    }

    ipcMain.handle("vehicles:details", (_event, id) => readVehicle(id));

    ipcMain.handle("vehicles:delete", (event, original) => {
        const id = original?.id;
        if (!Number.isSafeInteger(id) || id < 1) return { error: "Invalid vehicle." };

        const db = getDatabase();
        try {
            db.exec("BEGIN IMMEDIATE");
            // Check the saved profile and all visits again while the database is locked.
            const current = readVehicle(id);
            if (!current || JSON.stringify(current) !== JSON.stringify(original)) {
                db.exec("ROLLBACK");
                return { error: "This vehicle or its history changed. Reopen the vehicle before deleting it." };
            }

            // Foreign keys cascade to the parts, notes, costs, profile and initial meter.
            db.prepare("DELETE FROM vehicle_reports WHERE vehicle_id = ?").run(id);
            const result = db.prepare("DELETE FROM vehicles WHERE id = ?").run(id);
            if (result.changes !== 1) throw new Error("Vehicle deletion failed.");
            db.exec("COMMIT");
        } catch (error) {
            if (db.isTransaction) db.exec("ROLLBACK");
            console.error(error);
            return { error: "Could not delete the vehicle. Please try again." };
        }

        // Back and Forward should skip pages for the deleted vehicle.
        try {
            const history = event.sender.navigationHistory;
            const pages = ["vehicle-details.html", "edit-vehicle.html", "add-service.html"];
            for (let i = history.length() - 1; i >= 0; i--) {
                if (i === history.getActiveIndex()) continue;
                const url = new URL(history.getEntryAtIndex(i).url);
                if (pages.includes(path.basename(url.pathname)) && Number(url.searchParams.get("id")) === id) {
                    history.removeEntryAtIndex(i);
                }
            }
            // The edit page is about to be replaced with a fresh vehicle list.
            for (let previous = history.getActiveIndex() - 1; previous >= 0; previous--) {
                if (!history.getEntryAtIndex(previous).url.endsWith("/vehicles.html")) break;
                history.removeEntryAtIndex(previous);
            }
        } catch (error) {
            console.warn("Could not update navigation after vehicle deletion.", error);
        }
        return { deleted: true };
    });

    ipcMain.handle("vehicles:service", (_event, id, service) => {
        return saveService(getDatabase(), id, service);
    });

    ipcMain.handle("vehicles:delete-service", (_event, id, reportId, revision) => {
        return deleteService(getDatabase(), id, reportId, revision);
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
