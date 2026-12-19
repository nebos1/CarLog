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
        PRAGMA synchronous = NORMAL;
        PRAGMA temp_store = MEMORY;
        PRAGMA cache_size = 100000;
    `);

    function runSql(file) {
        db.exec(fs.readFileSync(path.join(__dirname, "database", "vehicles", file), "utf-8"));
    }

    db.exec("BEGIN IMMEDIATE");
    try {
        runSql("vehicles.sql");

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
