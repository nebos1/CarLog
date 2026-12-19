const fs = require("node:fs");
const path = require("node:path");

const images = fs.readdirSync(path.join(__dirname, "../../../assets/img"))
    .filter(file => file.endsWith(".png")).map(file => file.slice(0, -4));

function validate(data) {
    if (!data.make || !data.model) return "Enter the make and model.";
    if (!data.registration_plate) return "Enter the registration plate.";
    if (!data.reading) return "Enter the meter reading.";
    if (!images.includes(data.silhouette)) return "Choose a vehicle type.";
    if (data.gearbox && !["Manual", "Automatic", "Semi-automatic"].includes(data.gearbox)) return "Choose a valid gearbox.";
    if (!/^[1-9]\d{3}$/.test(data.manufacture_year)) return "Enter a four-digit year.";
    if (data.first_registration) {
        const date = new Date(data.first_registration);
        if (isNaN(date) || date.toISOString().slice(0, 10) !== data.first_registration) return "Check the registration date.";
    }
    for (const key of ["power", "gears"]) {
        if (data[key] && (!/^\d+$/.test(data[key]) || !Number.isSafeInteger(Number(data[key])))) {
            return "Use whole numbers for power and number of gears.";
        }
    }
    for (const key of ["reading", "actual", "engine"]) {
        if (!data[key]) continue;
        if (!/^\d+([.,]\d+)?$/.test(data[key]) || Number(data[key].replace(",", ".")) > Number.MAX_SAFE_INTEGER) {
            return "Check the meter readings and engine displacement.";
        }
    }
    if (!["km", "mi", "h"].includes(data.unit)) return "Choose a reading unit.";
    if (!["Unknown", "Verified", "Rolled back", "Odometer replaced"].includes(data.status)) {
        return "Choose a meter status.";
    }
}

function saveVehicle(db, id, fields) {
    if (id !== null && (!Number.isSafeInteger(id) || id < 1)) return { error: "Invalid vehicle." };

    // Preserve spacing and case. Store blank optional fields as NULL.
    const data = {
        vin: null, engine_code: null, gearbox: null, owner: null, phone: null,
        engine: null, fuel: null, power: null, drive: null, color: null, generation: null,
        first_registration: null, gearbox_code: null, gears: null
    };
    for (const [key, value] of Object.entries(fields)) {
        data[key] = typeof value === "string" && value.trim() ? value : null;
    }
    const error = validate(data);
    if (error) return { error };

    const reading = Number(data.reading.replace(",", "."));
    const discrepancy = data.status === "Rolled back" || data.status === "Odometer replaced";
    const actual = discrepancy && data.actual ? Number(data.actual.replace(",", ".")) : null;
    const estimated = actual != null && fields.estimated === true ? 1 : 0;
    if (data.status === "Rolled back" && actual != null && actual <= reading) {
        return { error: "Actual mileage must be higher for a rollback." };
    }

    db.exec("BEGIN IMMEDIATE");
    try {
        if (data.vin && duplicates(db, id, data.vin, null).vin) {
            db.exec("ROLLBACK");
            return { error: "This VIN already belongs to another vehicle." };
        }
        const identity = [data.vin, data.registration_plate, data.make, data.model,
            data.manufacture_year, data.engine_code, data.silhouette, data.gearbox];

        if (id === null) {
            const result = db.prepare(`
                INSERT INTO vehicles (vin, registration_plate, make, model, manufacture_year, engine_code, silhouette, gearbox)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?)
            `).run(...identity);
            id = result.lastInsertRowid;
        } else {
            const result = db.prepare(`
                UPDATE vehicles SET vin = ?, registration_plate = ?, make = ?, model = ?,
                    manufacture_year = ?, engine_code = ?, silhouette = ?, gearbox = ?
                WHERE id = ?
            `).run(...identity, id);
            if (!result.changes) throw new Error("Missing vehicle");

            // Keep legacy descriptions like "5.0 V8" if only the owner changes.
            const old = db.prepare("SELECT engine, power FROM vehicle_details WHERE vehicle_id = ?").get(id);
            if (old?.engine && data.engine === (old.engine.match(/^\d+(?:[.,]\d+)?/)?.[0] || null)) data.engine = old.engine;
            if (old?.power && data.power === (old.power.match(/^(\d+)(?:\s*hp)?$/i)?.[1] || null)) data.power = old.power;
        }

        db.prepare("INSERT INTO vehicle_details(vehicle_id) VALUES (?) ON CONFLICT DO NOTHING").run(id);
        db.prepare(`
            UPDATE vehicle_details SET owner = ?, phone = ?, engine = ?, fuel = ?, power = ?, drive = ?, color = ?,
                generation = ?, first_registration = ?, gearbox_code = ?, gears = ?,
                reading = ?, unit = ?, status = ?, actual = ?, estimated = ?
            WHERE vehicle_id = ?
        `).run(data.owner, data.phone, data.engine, data.fuel, data.power, data.drive, data.color,
            data.generation, data.first_registration, data.gearbox_code, data.gears,
            reading, data.unit, data.status, actual, estimated, id);
        db.exec("COMMIT");
        return { id };
    } catch (error) {
        db.exec("ROLLBACK");
        if (error.message.includes("UNIQUE constraint failed: vehicles.vin")) {
            return { error: "This VIN already belongs to another vehicle." };
        }
        console.error(error);
        return { error: "Could not save this vehicle. Please try again." };
    }
}

function duplicates(db, id, vin, plate) {
    const normalize = value => (value || "").replace(/\s/g, "").toUpperCase();
    const vinKey = normalize(vin);
    const plateKey = normalize(plate);
    const result = { vin: false, plate: false };
    const rows = db.prepare("SELECT vin, registration_plate FROM vehicles WHERE id IS NOT ?");
    for (const row of rows.iterate(id)) {
        if (vinKey && normalize(row.vin) === vinKey) result.vin = true;
        if (plateKey && normalize(row.registration_plate) === plateKey) result.plate = true;
    }
    return result;
}

module.exports = { saveVehicle, duplicates };
