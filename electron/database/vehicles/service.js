// Store amounts as integer cents, including when a comma is used.
function cents(value) {
    if (!value) return 0;
    if (!/^\d+([.,]\d{1,2})?$/.test(value)) return NaN;
    const [whole, fraction = ""] = value.split(/[.,]/);
    return Number(whole) * 100 + Number(fraction.padEnd(2, "0"));
}

function saveService(db, id, service) {
    if (!Number.isSafeInteger(id) || id < 1) return { error: "Invalid vehicle." };
    const { date, summary, complaint, work, parts, labour } = service;
    const day = new Date(date);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || isNaN(day) || day.toISOString().slice(0, 10) !== date) {
        return { error: "Enter a valid service date." };
    }
    if (!summary.trim()) return { error: "Enter a short summary." };
    const reading = Number(service.reading.replace(",", "."));
    if (!/^\d+([.,]\d+)?$/.test(service.reading) || reading > Number.MAX_SAFE_INTEGER) {
        return { error: "Check the meter reading." };
    }

    const labourCents = cents(labour);
    let partsCents = 0;
    for (const part of parts) {
        if (!part.name.trim()) return { error: "Enter a part name or remove the row." };
        if (!Number.isSafeInteger(part.quantity) || part.quantity < 1) return { error: "Check the part quantity." };
        part.unitCents = cents(part.price);
        if (!Number.isSafeInteger(part.unitCents)) return { error: "Check the unit price." };
        partsCents += part.quantity * part.unitCents;
    }
    if (!Number.isSafeInteger(partsCents + labourCents)) return { error: "Check the parts and labour amounts." };

    db.exec("BEGIN IMMEDIATE");
    try {
        const vehicle = db.prepare(`
            SELECT v.silhouette, d.reading, d.unit, d.status, d.actual, d.estimated,
                (SELECT MAX(visit_date) FROM vehicle_reports WHERE vehicle_id = v.id) AS latest
            FROM vehicles v LEFT JOIN vehicle_details d ON d.vehicle_id = v.id
            WHERE v.id = ?
        `).get(id);
        if (!vehicle) {
            db.exec("ROLLBACK");
            return { error: "Vehicle not found." };
        }
        const unit = vehicle.unit || (vehicle.silhouette === "farm-tractor" ? "h" : "km");
        if (unit !== service.unit) {
            db.exec("ROLLBACK");
            return { error: "The meter unit changed. Reopen this form." };
        }

        // A backdated visit must not change the current meter or inherit a later correction.
        const latest = !vehicle.latest || date >= vehicle.latest;
        const status = latest ? vehicle.status || "Unknown" : "Unknown";
        let actual = null;
        if (latest && vehicle.actual != null && vehicle.reading != null) {
            const offset = vehicle.actual - vehicle.reading;
            if (reading + offset >= 0) actual = Number((reading + offset).toFixed(6));
        }
        const estimated = actual == null ? 0 : vehicle.estimated;
        const report = db.prepare(`
            INSERT INTO vehicle_reports(vehicle_id, visit_date, summary) VALUES (?, ?, ?)
        `).run(id, date, summary.trim());
        const reportId = report.lastInsertRowid;
        db.prepare(`
            INSERT INTO report_details(report_id, reading, unit, status, actual, estimated,
                complaint, work_done, parts_cents, labour_cents)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `).run(reportId, reading, unit, status, actual, estimated, complaint.trim() || null,
            work.trim() || null, parts.length ? partsCents : null, labour ? labourCents : null);

        const insertPart = db.prepare(`
            INSERT INTO report_parts(report_id, name, quantity, unit_cents) VALUES (?, ?, ?, ?)
        `);
        for (const part of parts) insertPart.run(reportId, part.name.trim(), part.quantity, part.unitCents);

        if (latest) {
            db.prepare(`
                INSERT INTO vehicle_details(vehicle_id, reading, unit, status, actual, estimated)
                VALUES (?, ?, ?, ?, ?, ?)
                ON CONFLICT(vehicle_id) DO UPDATE SET
                    reading = excluded.reading, unit = excluded.unit, status = excluded.status,
                    actual = excluded.actual, estimated = excluded.estimated
            `).run(id, reading, unit, status, actual, estimated);
        }
        db.exec("COMMIT");
        return { reportId };
    } catch (error) {
        db.exec("ROLLBACK");
        console.error(error);
        return { error: "Could not save this record. Please try again." };
    }
}

module.exports = { saveService };
