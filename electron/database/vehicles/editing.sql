-- One-time upgrade for the vehicle editor. The current meter is independent of visits.
ALTER TABLE vehicle_details ADD COLUMN generation TEXT;
ALTER TABLE vehicle_details ADD COLUMN first_registration TEXT;
ALTER TABLE vehicle_details ADD COLUMN gearbox_code TEXT;
ALTER TABLE vehicle_details ADD COLUMN gears INTEGER;
ALTER TABLE vehicle_details ADD COLUMN reading REAL CHECK (reading >= 0);
ALTER TABLE vehicle_details ADD COLUMN unit TEXT CHECK (unit IN ('km', 'mi', 'h'));
ALTER TABLE vehicle_details ADD COLUMN status TEXT CHECK (status IN ('Unknown', 'Verified', 'Rolled back', 'Odometer replaced'));
ALTER TABLE vehicle_details ADD COLUMN actual REAL CHECK (actual >= 0);
ALTER TABLE vehicle_details ADD COLUMN estimated INTEGER NOT NULL DEFAULT 0 CHECK (estimated IN (0, 1));

ALTER TABLE report_details ADD COLUMN unit TEXT NOT NULL DEFAULT 'km';
ALTER TABLE report_details ADD COLUMN status TEXT NOT NULL DEFAULT 'Unknown';
ALTER TABLE report_details ADD COLUMN actual REAL;
ALTER TABLE report_details ADD COLUMN estimated INTEGER NOT NULL DEFAULT 0;

-- Older databases used hours for tractors and kilometres elsewhere.
UPDATE report_details SET unit = 'h' WHERE report_id IN (
    SELECT r.id FROM vehicle_reports r JOIN vehicles v ON v.id = r.vehicle_id
    WHERE v.silhouette = 'farm-tractor'
);

-- Start with the last known reading. Never overwrite a meter saved in the editor.
INSERT INTO vehicle_details(vehicle_id, reading, unit, status, actual, estimated)
SELECT v.id, d.reading, d.unit, d.status, d.actual, d.estimated
FROM vehicles v JOIN report_details d ON d.report_id = (
    SELECT r.id FROM vehicle_reports r JOIN report_details rd ON rd.report_id = r.id
    WHERE r.vehicle_id = v.id AND rd.reading IS NOT NULL
    ORDER BY r.visit_date DESC, r.id DESC LIMIT 1
)
WHERE true
ON CONFLICT(vehicle_id) DO UPDATE SET
    reading = excluded.reading, unit = excluded.unit, status = excluded.status,
    actual = excluded.actual, estimated = excluded.estimated
WHERE vehicle_details.unit IS NULL;
