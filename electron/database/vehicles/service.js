// Store amounts as integer cents, including when a comma is used.
function cents(value) {
    if (!value) return 0;
    if (!/^\d+([.,]\d{1,2})?$/.test(value)) return NaN;
    const [whole, fraction = ""] = value.split(/[.,]/);
    return Number(whole) * 100 + Number(fraction.padEnd(2, "0"));
}

function latestMeter(db, vehicleId) {
    return db.prepare(`
        SELECT r.id, r.visit_date, d.reading, d.unit, d.status, d.actual, d.estimated
        FROM vehicle_reports r JOIN report_details d ON d.report_id = r.id
        WHERE r.vehicle_id = ? AND d.reading IS NOT NULL
        ORDER BY r.visit_date DESC, r.id DESC LIMIT 1
    `).get(vehicleId);
}

function syncMeter(db, id, before) {
    const after = latestMeter(db, id);
    // Leave manual vehicle edits intact when only notes or older visits changed.
    if (before?.id === after?.id && before?.reading === after?.reading) return;

    if (!before) {
        db.prepare(`
            INSERT INTO initial_meter(vehicle_id, reading, unit, status, actual, estimated)
            SELECT vehicle_id, reading, unit, status, actual, estimated
            FROM vehicle_details WHERE vehicle_id = ?
        `).run(id);
    }
    let meter = after;
    if (!after) {
        meter = db.prepare("SELECT * FROM initial_meter WHERE vehicle_id = ?").get(id);
        db.prepare("DELETE FROM initial_meter WHERE vehicle_id = ?").run(id);
        // Keep the current reading if the original wasn't recorded or was manually changed.
        const current = db.prepare("SELECT * FROM vehicle_details WHERE vehicle_id = ?").get(id);
        if (!meter || current.reading !== before.reading || current.unit !== before.unit ||
            current.status !== before.status || current.actual !== before.actual || current.estimated !== before.estimated) return;
    }
    db.prepare(`
        INSERT INTO vehicle_details(vehicle_id, reading, unit, status, actual, estimated)
        VALUES (?, ?, ?, ?, ?, ?)
        ON CONFLICT(vehicle_id) DO UPDATE SET
            reading = excluded.reading, unit = excluded.unit, status = excluded.status,
            actual = excluded.actual, estimated = excluded.estimated
    `).run(id, meter.reading, meter.unit, meter.status, meter.actual, meter.estimated);
}

const staleRecord = "This record has changed or was deleted. Reopen the vehicle and try again.";

function deleteService(db, id, reportId, revision) {
    if (!Number.isSafeInteger(id) || id < 1 || !Number.isSafeInteger(reportId) || reportId < 1) {
        return { error: "Invalid service record." };
    }
    db.exec("BEGIN IMMEDIATE");
    try {
        const before = latestMeter(db, id);
        // Foreign keys remove only this visit's notes, charges and parts.
        const result = db.prepare(`
            DELETE FROM vehicle_reports WHERE vehicle_id = ? AND id = ? AND revision IS ?
        `).run(id, reportId, revision ?? null);
        if (!result.changes) {
            db.exec("ROLLBACK");
            return { error: staleRecord };
        }
        syncMeter(db, id, before);
        db.exec("COMMIT");
        return { deleted: true };
    } catch (error) {
        db.exec("ROLLBACK");
        console.error(error);
        return { error: "Could not delete the record. Please try again." };
    }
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

    const editing = service.reportId !== undefined;
    if (editing && (!Number.isSafeInteger(service.reportId) || service.reportId < 1)) {
        return { error: "Invalid service record." };
    }

    db.exec("BEGIN IMMEDIATE");
    try {
        const before = latestMeter(db, id);
        const vehicle = db.prepare(`
            SELECT v.silhouette, d.reading, d.unit, d.status, d.actual, d.estimated
            FROM vehicles v LEFT JOIN vehicle_details d ON d.vehicle_id = v.id
            WHERE v.id = ?
        `).get(id);
        if (!vehicle) {
            db.exec("ROLLBACK");
            return { error: "Vehicle not found." };
        }
        let reportId = service.reportId;
        let source = vehicle;
        if (editing) {
            // Use this visit's own unit and mileage correction, even for an old visit.
            const original = db.prepare(`
                SELECT d.reading, d.unit, d.status, d.actual, d.estimated
                FROM vehicle_reports r LEFT JOIN report_details d ON d.report_id = r.id
                WHERE r.vehicle_id = ? AND r.id = ? AND r.revision IS ?
            `).get(id, reportId, service.revision ?? null);
            if (!original) {
                db.exec("ROLLBACK");
                return { error: staleRecord };
            }
            source = original;
        } else if (before && date < before.visit_date) {
            // A backdated visit cannot assume a later meter correction.
            source = { unit: vehicle.unit };
        }
        const unit = source.unit || vehicle.unit || (vehicle.silhouette === "farm-tractor" ? "h" : "km");
        if (unit !== service.unit) {
            db.exec("ROLLBACK");
            return { error: "The meter unit changed. Reopen this form." };
        }
        let actual = null;
        if (source.actual != null && source.reading != null) {
            const offset = source.actual - source.reading;
            if (reading + offset >= 0) actual = Number((reading + offset).toFixed(6));
        }
        const estimated = actual == null ? 0 : source.estimated;
        if (editing) {
            db.prepare(`
                UPDATE vehicle_reports SET visit_date = ?, summary = ?, revision = hex(randomblob(16))
                WHERE id = ? AND vehicle_id = ?
            `).run(date, summary.trim(), reportId, id);
            db.prepare("DELETE FROM report_parts WHERE report_id = ?").run(reportId);
            db.prepare("DELETE FROM report_details WHERE report_id = ?").run(reportId);
        } else {
            const report = db.prepare(`
                INSERT INTO vehicle_reports(vehicle_id, visit_date, summary, revision, currency)
                VALUES (?, ?, ?, hex(randomblob(16)), (SELECT currency FROM app_settings WHERE id = 1))
            `).run(id, date, summary.trim());
            reportId = report.lastInsertRowid;
        }
        db.prepare(`
            INSERT INTO report_details(report_id, reading, unit, status, actual, estimated,
                complaint, work_done, parts_cents, labour_cents)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `).run(reportId, reading, unit, source.status || "Unknown", actual, estimated, complaint.trim() || null,
            work.trim() || null, parts.length ? partsCents : null, labour ? labourCents : null);

        const insertPart = db.prepare(`
            INSERT INTO report_parts(report_id, name, quantity, unit_cents) VALUES (?, ?, ?, ?)
        `);
        for (const part of parts) insertPart.run(reportId, part.name.trim(), part.quantity, part.unitCents);

        syncMeter(db, id, before);
        if (!editing && service.reminder) {
            const { saveReminder } = require("../../reminders.js");
            const { title, date, after } = service.reminder;
            const target = after == null ? null : reading + after;
            if (after < 0 || !saveReminder(db, { vehicle: id, title, date, target, unit })) {
                db.exec("ROLLBACK");
                return { error: "Check the reminder details." };
            }
        }
        db.exec("COMMIT");
        return { reportId };
    } catch (error) {
        db.exec("ROLLBACK");
        console.error(error);
        return { error: "Could not save this record. Please try again." };
    }
}

module.exports = { saveService, deleteService };
