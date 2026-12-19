CREATE TABLE IF NOT EXISTS vehicles (
    id INTEGER PRIMARY KEY,
    vin TEXT UNIQUE COLLATE NOCASE,
    registration_plate TEXT COLLATE NOCASE,
    make TEXT NOT NULL,
    model TEXT NOT NULL,
    manufacture_year INTEGER,
    engine_code TEXT,
    silhouette TEXT,
    gearbox TEXT CHECK (gearbox IN ('Manual', 'Automatic', 'Semi-automatic'))
) STRICT;

CREATE TABLE IF NOT EXISTS vehicle_reports (
    id INTEGER PRIMARY KEY,
    vehicle_id INTEGER NOT NULL REFERENCES vehicles(id),
    visit_date TEXT NOT NULL,
    summary TEXT NOT NULL,
    revision TEXT
) STRICT;

CREATE INDEX IF NOT EXISTS reports_by_vehicle_date
ON vehicle_reports(vehicle_id, visit_date DESC, id DESC);

-- Restore the pre-service meter when the final visit is removed.
CREATE TABLE IF NOT EXISTS initial_meter (
    vehicle_id INTEGER PRIMARY KEY REFERENCES vehicles(id) ON DELETE CASCADE,
    reading REAL,
    unit TEXT,
    status TEXT,
    actual REAL,
    estimated INTEGER NOT NULL
) STRICT;

CREATE TABLE IF NOT EXISTS vehicle_details (
    vehicle_id INTEGER PRIMARY KEY REFERENCES vehicles(id) ON DELETE CASCADE,
    owner TEXT,
    phone TEXT,
    engine TEXT,
    fuel TEXT,
    power TEXT,
    drive TEXT,
    color TEXT
) STRICT;

CREATE TABLE IF NOT EXISTS report_details (
    report_id INTEGER PRIMARY KEY REFERENCES vehicle_reports(id) ON DELETE CASCADE,
    reading REAL CHECK (reading >= 0),
    complaint TEXT,
    work_done TEXT,
    parts TEXT,
    parts_cents INTEGER CHECK (parts_cents >= 0),
    labour_cents INTEGER CHECK (labour_cents >= 0)
) STRICT;

CREATE TABLE IF NOT EXISTS report_parts (
    id INTEGER PRIMARY KEY,
    report_id INTEGER NOT NULL REFERENCES vehicle_reports(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    quantity INTEGER NOT NULL CHECK (quantity > 0),
    unit_cents INTEGER NOT NULL CHECK (unit_cents >= 0)
) STRICT;

CREATE INDEX IF NOT EXISTS parts_by_report ON report_parts(report_id);
