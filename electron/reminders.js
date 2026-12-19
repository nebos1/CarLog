function saveReminder(db, data) {
    const { id, vehicle, date, title, unit, target } = data;
    if (!Number.isSafeInteger(vehicle) || !title?.trim()) return false;
    if (date && (!/^\d{4}-\d{2}-\d{2}$/.test(date) || isNaN(Date.parse(date)) ||
        new Date(date).toISOString().slice(0, 10) !== date)) return false;
    if (target !== null && (!Number.isFinite(target) || target < 0)) return false;
    if (!["km", "mi", "h"].includes(unit)) return false;
    const popup = data.popup === false ? 0 : 1;
    if (id) {
        return db.prepare(`
            UPDATE reminders SET title = ?, due_date = ?, target = ?, unit = ?, popup_enabled = ?
            WHERE id = ? AND vehicle_id = ?
        `).run(title.trim(), date || null, target, unit, popup, id, vehicle).changes === 1;
    }
    db.prepare(`
        INSERT INTO reminders(vehicle_id, title, due_date, target, unit, popup_enabled) VALUES(?,?,?,?,?,?)
    `).run(vehicle, title.trim(), date || null, target, unit, popup);
    return true;
}

function registerReminders(db) {
    const { ipcMain } = require("electron");
    ipcMain.handle("reminders:list", () => {
        const rows = db.prepare(`
            SELECT m.*, v.make, v.model, v.registration_plate, d.reading, d.unit AS current_unit,
                date('now','localtime') AS today
            FROM reminders m JOIN vehicles v ON v.id = m.vehicle_id
            LEFT JOIN vehicle_details d ON d.vehicle_id = v.id
            ORDER BY m.due_date IS NULL, m.due_date, m.id DESC
        `).all();
        for (const row of rows) {
            let reading = row.reading;
            if (row.unit !== row.current_unit && reading != null) {
                if (row.unit === "h" || row.current_unit === "h") reading = null;
                else reading = row.unit === "mi" ? reading / 1.609344 : reading * 1.609344;
            }
            row.due = !!(row.due_date && row.due_date <= row.today) ||
                (reading != null && row.target != null && reading >= row.target);
        }
        return rows.sort((a, b) => Number(b.due) - Number(a.due));
    });

    ipcMain.handle("reminders:save", (_event, data) => saveReminder(db, data));
    ipcMain.handle("reminders:action", (_event, id, action) => {
        if (!Number.isSafeInteger(id)) return false;
        if (action === "mute") return db.prepare("UPDATE reminders SET popup_enabled = 0 WHERE id = ?").run(id).changes === 1;
        if (action === "delete") return db.prepare("DELETE FROM reminders WHERE id = ?").run(id).changes === 1;
        if (action !== "done" && action !== "reopen") return false;
        return db.prepare("UPDATE reminders SET done = ? WHERE id = ?").run(action === "done" ? 1 : 0, id).changes === 1;
    });
}

module.exports = { saveReminder, registerReminders };
