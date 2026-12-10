const { DatabaseSync } = require("node:sqlite");
const { app } = require("electron");
const path = require("node:path");
const fs = require("node:fs");

let db;

function InitializeDatabase() {
    const userDataPath = app.getPath("userData");
    fs.mkdirSync(userDataPath, { recursive: true });

    const databasePath = path.join(userDataPath, "carlog.db");
    const schemaPath = path.join(__dirname, "database", "auth", "tables", "accounts.sql");
    db = new DatabaseSync(databasePath);

    db.exec(`
        PRAGMA foreign_keys = ON;
        PRAGMA journal_mode = WAL;
        PRAGMA synchronous = NORMAL;
        PRAGMA temp_store = MEMORY;
        PRAGMA cache_size = 100000;
    `);
    db.exec(fs.readFileSync(schemaPath, "utf-8"));

    // Existing installations already have the accounts table.
    if (!db.prepare("PRAGMA table_info(accounts)").all().some(column => column.name === "photo")) {
        db.exec("ALTER TABLE accounts ADD COLUMN photo BLOB");
    }

    // expected path: C:\Users\<username>\AppData\Roaming\carlog\carlog.db
    console.log("Database initialized at:", databasePath);
}

function getDatabase() {
    if (!db) throw new Error("Database not initialized.");
    return db;
}

module.exports = { InitializeDatabase, getDatabase };
