-- includes both: manager and worker account creation here

CREATE TABLE IF NOT EXISTS accounts (
    id INTEGER PRIMARY KEY,
    first_name TEXT NOT NULL,
    second_name TEXT,
    last_name TEXT NOT NULL,
    username TEXT NOT NULL UNIQUE COLLATE NOCASE,
    password_hash TEXT NOT NULL,
    password_salt TEXT NOT NULL,
    phone TEXT NOT NULL,
    role TEXT NOT NULL
        CHECK(role IN ('manager', 'worker')),
    position TEXT,
    photo_path TEXT,
    photo BLOB,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
) STRICT;

CREATE UNIQUE INDEX IF NOT EXISTS one_manager_only
ON accounts(role)
WHERE role = 'manager';