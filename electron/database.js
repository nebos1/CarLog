const { DatabaseSync } = require("node:sqlite");
const { app } = require("electron");
const path = require("node:path");
const fs = require("node:fs");

let db;

function InitializeDatabase() {
    const userDataPath = app.getPath("userData");
    fs.mkdirSync(userDataPath, { recursive: true });

    const databasePath = path.join(userDataPath, "carlog.db");
    db = new DatabaseSync(databasePath);

    db.exec(`
        PRAGMA foreign_keys = ON;
        PRAGMA journal_mode = WAL;
        PRAGMA synchronous = FULL;
        PRAGMA temp_store = MEMORY;
        PRAGMA cache_size = 100000;
    `);

    function runSql(file) {
        db.exec(fs.readFileSync(path.join(__dirname, "database", "vehicles", file), "utf-8"));
    }

    db.exec("BEGIN IMMEDIATE");
    try {
        runSql("vehicles.sql");
        db.exec(`
            CREATE TABLE IF NOT EXISTS app_settings (
                id INTEGER PRIMARY KEY CHECK(id = 1),
                language TEXT NOT NULL DEFAULT 'en',
                theme TEXT NOT NULL DEFAULT 'light',
                distance TEXT NOT NULL DEFAULT 'km',
                currency TEXT NOT NULL DEFAULT 'EUR',
                date_format TEXT NOT NULL DEFAULT 'DD MMM YYYY',
                frequency TEXT NOT NULL DEFAULT 'day'
            ) STRICT;
            INSERT OR IGNORE INTO app_settings(id) VALUES(1);
            CREATE TABLE IF NOT EXISTS recent_vehicles (
                position INTEGER PRIMARY KEY,
                vehicle_id INTEGER UNIQUE NOT NULL REFERENCES vehicles(id) ON DELETE CASCADE
            ) STRICT;
            CREATE TABLE IF NOT EXISTS reminders (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                vehicle_id INTEGER NOT NULL REFERENCES vehicles(id) ON DELETE CASCADE,
                title TEXT NOT NULL CHECK(length(trim(title)) > 0),
                due_date TEXT,
                target REAL CHECK(target >= 0),
                unit TEXT NOT NULL CHECK(unit IN ('km','mi','h')),
                done INTEGER NOT NULL DEFAULT 0 CHECK(done IN (0,1))
            ) STRICT;
        `);

        const reminders = db.prepare("PRAGMA table_info(reminders)").all();
        if (!reminders.some(column => column.name === "popup_enabled")) {
            db.exec("ALTER TABLE reminders ADD COLUMN popup_enabled INTEGER NOT NULL DEFAULT 1 CHECK(popup_enabled IN (0,1))");
        }

        const reports = db.prepare("PRAGMA table_info(vehicle_reports)").all();
        if (!reports.some(column => column.name === "currency")) {
            db.exec("ALTER TABLE vehicle_reports ADD COLUMN currency TEXT NOT NULL DEFAULT 'EUR' CHECK(currency IN ('EUR','USD'))");
        }
        if (!reports.some(column => column.name === "revision")) {
            db.exec("ALTER TABLE vehicle_reports ADD COLUMN revision TEXT");
        }

        const vehicleColumns = db.prepare("PRAGMA table_info(vehicles)").all().map(column => column.name);
        if (!vehicleColumns.includes("manufacture_year")) {
            db.exec("ALTER TABLE vehicles ADD COLUMN manufacture_year INTEGER");
        }
        if (!vehicleColumns.includes("silhouette")) {
            db.exec("ALTER TABLE vehicles ADD COLUMN silhouette TEXT");
        }
        const columns = db.prepare("PRAGMA table_info(vehicle_details)").all();
        const gearbox = db.prepare("PRAGMA table_info(vehicles)").all().find(column => column.name === "gearbox");
        if (gearbox.notnull) {
            db.exec("ALTER TABLE vehicles ALTER COLUMN gearbox DROP NOT NULL");
        }
        if (!columns.some(column => column.name === "generation")) {
            runSql("editing.sql");
        }
        if (columns.some(column => column.name === "list_position")) {
            db.exec("ALTER TABLE vehicle_details DROP COLUMN list_position");
        }
        // Existing visit readings were whole numbers. Hour meters can have decimals.
        const reading = db.prepare("PRAGMA table_info(report_details)").all().find(column => column.name === "reading");
        if (reading.type === "INTEGER") {
            db.exec(`
                ALTER TABLE report_details RENAME COLUMN reading TO old_reading;
                ALTER TABLE report_details ADD COLUMN reading REAL CHECK (reading >= 0);
                UPDATE report_details SET reading = old_reading;
                ALTER TABLE report_details DROP COLUMN old_reading;
            `);
        }
        db.exec("COMMIT");
    } catch (error) {
        db.exec("ROLLBACK");
        throw error;
    }

    // expected path: C:\Users\<username>\AppData\Roaming\carlog\carlog.db
    console.log("Database initialized at:", databasePath);
}

function getDatabase() {
    if (!db) throw new Error("Database not initialized.");
    return db;
}

module.exports = { InitializeDatabase, getDatabase };
