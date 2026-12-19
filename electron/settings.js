const { app, ipcMain, dialog, shell, BrowserWindow, nativeImage, powerMonitor } = require("electron");
const { DatabaseSync } = require("node:sqlite");
const fs = require("node:fs");
const path = require("node:path");

const formats = ["DD MMM YYYY", "MMM DD, YYYY", "YYYY MMM DD", "DD MMMM YYYY", "MMMM DD, YYYY"];
for (const separator of [".", "/", "-"]) {
    for (const order of ["DD MM YYYY", "MM DD YYYY", "YYYY MM DD"]) {
        formats.push(order.replaceAll(" ", separator));
    }
}

const options = {
    language: ["en", "bg"],
    theme: ["light", "dark"],
    distance: ["km", "mi"],
    currency: ["EUR", "USD"],
    date_format: formats,
    frequency: ["off", "day", "week", "month", "quarter", "half", "year"]
};

function settings(db) {
    return db.prepare("SELECT * FROM app_settings WHERE id = 1").get();
}

function nextBackup(last, frequency) {
    const next = new Date(last);
    if (frequency === "day" || frequency === "week") {
        next.setDate(next.getDate() + (frequency === "day" ? 1 : 7));
    } else {
        const months = { month: 1, quarter: 3, half: 6, year: 12 };
        const day = next.getDate();
        next.setMonth(next.getMonth() + months[frequency], 1);
        const end = new Date(next.getFullYear(), next.getMonth() + 1, 0);
        next.setDate(Math.min(day, end.getDate()));
    }
    return next.getTime();
}

// VACUUM INTO includes committed WAL data in one standalone SQLite file.
function snapshot(db, file) {
    const source = path.resolve(db.location()).toLowerCase();
    const target = path.resolve(file).toLowerCase();
    if (target === source || target.startsWith(source + "-")) throw new Error("Live database");
    const temp = file + "." + require("node:crypto").randomUUID() + ".tmp";
    try {
        db.prepare("VACUUM INTO ?").run(temp);
        fs.renameSync(temp, file);
    } finally {
        fs.rmSync(temp, { force: true });
    }
}

const tables = ["vehicles", "vehicle_details", "initial_meter", "vehicle_reports",
    "report_details", "report_parts", "recent_vehicles", "app_settings", "reminders"];

// Import data only. Keep the local schema and never execute SQL from the backup.
function restore(db, file, safety, confirm) {
    if (!file || path.resolve(file).toLowerCase() === path.resolve(db.location()).toLowerCase()) {
        throw new Error("Select an exported backup");
    }
    const input = new DatabaseSync(file, { readOnly: true });
    try {
        input.exec("PRAGMA trusted_schema = OFF; BEGIN");
        const columns = {};
        for (const table of tables) {
            const type = input.prepare("SELECT type FROM sqlite_schema WHERE name = ?").get(table);
            // Backups exported before reminders were added have no such table.
            if (!type && table === "reminders") continue;
            if (type?.type !== "table") throw new Error("Missing table");
            const names = db.prepare("PRAGMA table_info(" + table + ")").all().map(row => row.name);
            const fields = input.prepare("PRAGMA table_info(" + table + ")").all();
            // Older backups use the default notification setting.
            if (table === "reminders" && !fields.some(field => field.name === "popup_enabled")) {
                names.splice(names.indexOf("popup_enabled"), 1);
            }
            if (fields.length !== names.length || fields.some(row => !names.includes(row.name))) {
                throw new Error("Incompatible columns");
            }
            columns[table] = names;
        }
        const config = settings(input);
        for (const [key, values] of Object.entries(options)) {
            if (!values.includes(config?.[key])) throw new Error("Invalid settings");
        }
        if (input.prepare("PRAGMA integrity_check").get().integrity_check !== "ok" ||
            input.prepare("PRAGMA foreign_key_check").get()) throw new Error("Invalid database");

        const vehicles = input.prepare("SELECT count(*) n FROM vehicles").get().n;
        const visits = input.prepare("SELECT count(*) n FROM vehicle_reports").get().n;
        if (!confirm(vehicles, visits)) return false;
        snapshot(db, safety);
        db.exec("BEGIN IMMEDIATE");
        try {
            for (const table of tables.slice().reverse()) db.exec("DELETE FROM " + table);
            for (const table of tables) {
                if (!columns[table]) continue;
                const names = columns[table].join(",");
                const params = columns[table].map(() => "?").join(",");
                const insert = db.prepare("INSERT INTO " + table + "(" + names + ") VALUES (" + params + ")");
                const rows = input.prepare("SELECT " + names + " FROM " + table);
                for (const row of rows.iterate()) insert.run(...Object.values(row));
            }
            db.exec("COMMIT");
            return true;
        } catch (error) {
            db.exec("ROLLBACK");
            throw error;
        }
    } finally {
        input.close();
    }
}

function createShortcut() {
    const folder = path.join(app.getPath("userData"), "shortcuts");
    fs.mkdirSync(folder, { recursive: true });
    const file = path.join(folder, "CarLog.lnk");
    const created = shell.writeShortcutLink(file, "create", {
        target: process.execPath,
        args: app.isPackaged ? "" : '"' + path.join(__dirname, "..") + '"',
        cwd: path.dirname(process.execPath),
        description: "CarLog",
        icon: process.execPath,
        iconIndex: 0
    });
    if (!created) throw new Error("Cannot create CarLog shortcut");
    return file;
}

function registerSettings(db) {
    const folder = path.join(path.dirname(db.location()), "backups");
    const rateFile = path.join(path.dirname(db.location()), "eur-usd.json");
    let rate;
    try {
        const saved = JSON.parse(fs.readFileSync(rateFile, "utf8"));
        if (saved.usd > 0 && Number.isFinite(saved.usd) && /^\d{4}-\d{2}-\d{2}$/.test(saved.date)) rate = saved;
    } catch {
        // The first launch has no local exchange rate yet.
    }

    // Only the public ECB feed is requested. No workshop data is sent.
    async function refreshRate() {
        try {
            const response = await fetch("https://www.ecb.europa.eu/stats/eurofxref/eurofxref-daily.xml", {
                signal: AbortSignal.timeout(10000)
            });
            if (!response.ok) return;
            const xml = await response.text();
            const date = xml.match(/time=['"](\d{4}-\d{2}-\d{2})['"]/)?.[1];
            const usd = Number(xml.match(/currency=['"]USD['"]\s+rate=['"]([\d.]+)['"]/)?.[1]);
            if (!date || !(usd > 0) || !Number.isFinite(usd) || (rate && date <= rate.date)) return;
            rate = { date, usd };
            fs.writeFileSync(rateFile, JSON.stringify(rate));
        } catch {
            // Offline use keeps the last successful rate.
        }
    }
    refreshRate();
    setInterval(refreshRate, 4 * 60 * 60 * 1000).unref();
    const automatic = path.join(folder, "CarLog-auto.db");
    const safety = path.join(folder, "CarLog-before-restore.db");
    const stamp = path.join(folder, "last-export.txt");
    let failed = false;

    function checkBackup() {
        const frequency = settings(db).frequency;
        failed = false;
        if (frequency === "off") return;
        try {
            fs.mkdirSync(folder, { recursive: true });
            if (fs.existsSync(automatic) && Date.now() < nextBackup(fs.statSync(automatic).mtimeMs, frequency)) return;
            snapshot(db, automatic);
        } catch (error) {
            failed = true;
            console.error("Automatic backup failed", error);
        }
    }

    checkBackup();
    setInterval(checkBackup, 60000).unref();
    powerMonitor.on("resume", () => {
        checkBackup();
        refreshRate();
    });
    ipcMain.handle("shortcut:drag", event => {
        if (process.platform !== "win32") return;
        const icon = nativeImage.createFromPath(path.join(__dirname, "../assets/logo.png"));
        event.sender.startDrag({ file: createShortcut(), icon: icon.resize({ width: 40 }) });
    });
    ipcMain.on("settings:read", event => {
        event.returnValue = { ...settings(db), formats, rate, windows: process.platform === "win32" };
    });
    ipcMain.handle("settings:change", (_event, key, value) => {
        if (!Object.hasOwn(options, key) || !options[key].includes(value)) return false;
        db.prepare("UPDATE app_settings SET " + key + " = ? WHERE id = 1").run(value);
        if (key === "frequency") checkBackup();
        return true;
    });
    ipcMain.handle("backup:info", () => {
        const auto = fs.existsSync(automatic) ? fs.statSync(automatic).mtimeMs : 0;
        const manual = fs.existsSync(stamp) ? Number(fs.readFileSync(stamp, "utf8")) : 0;
        return { last: Math.max(auto, manual), folder, failed, rate };
    });
    ipcMain.handle("backup:show", () => {
        fs.mkdirSync(folder, { recursive: true });
        return shell.openPath(folder);
    });
    ipcMain.handle("backup:export", async event => {
        const result = await dialog.showSaveDialog(BrowserWindow.fromWebContents(event.sender), {
            defaultPath: "CarLog.db",
            filters: [{ name: "CarLog", extensions: ["db"] }]
        });
        if (result.canceled) return false;
        fs.mkdirSync(folder, { recursive: true });
        snapshot(db, result.filePath);
        fs.writeFileSync(stamp, String(Date.now()));
        return true;
    });
    ipcMain.handle("backup:restore", (event, file) => {
        const bg = settings(db).language === "bg";
        fs.mkdirSync(folder, { recursive: true });
        const restored = restore(db, file, safety, (vehicles, visits) => {
            const answer = dialog.showMessageBoxSync(BrowserWindow.fromWebContents(event.sender), {
                type: "warning", title: "CarLog",
                message: bg ? "Да се заменят ли текущите данни и настройки?" : "Replace your current data and settings?",
                detail: path.basename(file) + "\n" + (bg
                    ? "Автомобили: " + vehicles + " · Посещения: " + visits + "\nЩе запазим копие на текущите данни преди възстановяването."
                    : "Vehicles: " + vehicles + " · Visits: " + visits + "\nA safety copy of your current data will be saved first."),
                buttons: bg ? ["Отказ", "Възстанови"] : ["Cancel", "Restore"],
                defaultId: 0, cancelId: 0
            });
            return answer === 1;
        });
        if (restored) {
            event.sender.navigationHistory.clear();
            checkBackup();
        }
        return restored;
    });
}

module.exports = { registerSettings, nextBackup, snapshot, restore, createShortcut };
