// Run the real app and its IPC handlers with a fresh, disposable profile.
const { app, shell, BrowserWindow } = require("electron");
const fs = require("node:fs");
const path = require("node:path");
const os = require("node:os");
const assert = require("node:assert/strict");
const { once } = require("node:events");
const { setTimeout: wait } = require("node:timers/promises");

const profile = fs.mkdtempSync(path.join(os.tmpdir(), "carlog-test-"));
app.setPath("userData", profile);
app.disableHardwareAcceleration();
const errors = [];
app.once("browser-window-created", (_, win) => {
    const web = win.webContents;
    function checkConsole(details) {
        if (details.level === "error") errors.push(details.message);
    }
    web.on("console-message", checkConsole);
    web.once("did-finish-load", async () => {
        try {
            win.hide();
            const view = new BrowserWindow({
                width: 900, height: 640, show: false,
                webPreferences: {
                    offscreen: true, backgroundThrottling: false,
                    preload: path.join(__dirname, "../electron/preload.js")
                }
            });
            view.webContents.on("console-message", checkConsole);
            await view.loadFile(path.join(__dirname, "../pages/starting-point/starting-point.html"));
            await test(view);
            assert.deepEqual(errors, []);
            console.log("CarLog tests passed on " + process.platform);
            app.exit(0);
        } catch (error) {
            console.error(error, errors);
            app.exit(1);
        }
    });
});
setTimeout(() => app.exit(1), 90000).unref();
require("../electron/main.js");

async function test(win) {
    const db = require("../electron/database.js").getDatabase();
    // macOS can report the same temporary folder as /var or /private/var.
    assert.equal(fs.realpathSync(db.location()), fs.realpathSync(path.join(profile, "carlog.db")));
    const { snapshot, restore, createShortcut } = require("../electron/settings.js");
    const web = win.webContents;
    const run = script => web.executeJavaScript(script);
    const call = (name, ...args) => run("window.CarLog." + name + "(..." + JSON.stringify(args) + ")");
    async function page(name, query = {}) {
        await win.loadFile(path.join(__dirname, "../pages", name + ".html"), { query });
        await wait(120);
        assert.equal(await run("document.documentElement.scrollWidth <= innerWidth"), true, name);
    }
    async function until(condition) {
        for (let i = 0; i < 80; i++) {
            if (await run(condition)) return;
            await wait(50);
        }
        assert.fail(condition);
    }
    async function capture(name) {
        if (!process.env.CARLOG_SCREENSHOTS) return;
        await wait(250);
        const image = await web.capturePage();
        fs.writeFileSync(path.join(process.env.CARLOG_SCREENSHOTS, name + ".png"), image.toPNG());
    }

    assert.deepEqual(await call("listVehicles"), []);
    const vehicle = { make: "VW", model: "Passat", manufacture_year: "2020", registration_plate: "CA 1234",
        silhouette: "sedan", vin: "TEST123", reading: "100", unit: "km", status: "Rolled back",
        actual: "150", estimated: true, gearbox: "Manual" };
    const { id } = await call("saveVehicle", null, vehicle);
    assert.ok(id);
    assert.ok((await call("saveVehicle", null, vehicle)).error);
    assert.deepEqual(await call("duplicates", null, "test123", "Ca1234"), { vin: true, plate: true });
    const visit = { date: "2025-01-02", reading: "120", unit: "km", summary: "Filters", complaint: "",
        work: "Replaced filters", parts: [{ name: "Filter", quantity: 2, price: "10,25" }], labour: "30" };
    const { reportId } = await call("saveService", id, visit);
    assert.ok(reportId);
    let car = await call("getVehicle", id);
    assert.equal(car.actual, 170);
    assert.equal(car.visits[0].parts_cents, 2050);
    const revision = car.visits[0].revision;
    assert.equal((await call("saveService", id, { ...visit, reportId, revision, reading: "130" })).reportId, reportId);
    assert.ok((await call("deleteService", id, reportId, revision)).error);
    car = await call("getVehicle", id);
    assert.equal(car.reading, 130);
    assert.ok((await call("deleteService", id, reportId, car.visits[0].revision)).deleted);
    assert.equal((await call("getVehicle", id)).reading, 100);
    assert.ok((await call("saveService", id, visit)).reportId);
    assert.equal((await call("dashboard")).counts.services, 1);
    assert.equal((await call("history")).length, 1);
    await page("vehicles/vehicles");
    await page("vehicles/vehicle-details", { id });
    await page("vehicles/edit-vehicle", { id });
    await page("vehicles/edit-vehicle", { mode: "add" });
    await page("history/history");

    const today = db.prepare("SELECT date('now','localtime') AS day").get().day;
    async function reminder(title, date, popup = true) {
        assert.ok(await call("saveReminder", { vehicle: id, date, title, unit: "km", target: null, popup }));
    }
    await reminder("Overdue", "2020-01-01");
    await reminder("Today", today);
    await reminder("Disabled", today, false);
    await reminder("Future", "2999-01-01");
    await reminder("No date", "");
    await page("homepage/homepage");
    await until("reminderPopup.open");
    assert.equal(await run("document.querySelector('#popup-count').textContent"), "1 of 2");
    assert.equal(await run("document.querySelector('#popup-title').textContent"), "Overdue");
    await capture("alerts");
    await run("document.querySelector('#popup-mute').click()");
    await until("currentReminder === 1");
    await run("document.querySelector('#popup-ok').click()");
    await page("homepage/homepage");
    assert.equal(await run("reminderPopup.open"), false);
    assert.equal((await call("reminders")).find(item => item.title === "Overdue").popup_enabled, 0);

    await page("vehicles/add-service", { id });
    await until("!document.querySelector('#service-form').hidden");
    await run("document.querySelector('#summary').value = 'Draft'; document.querySelector('#summary').dispatchEvent(new Event('input',{bubbles:true}))");
    await run("sessionStorage.clear(); observedDay = '2000-01-01'; checkDayChange()");
    await until("reminderPopup.open");
    await capture("midnight");
    await run("window.confirm = () => false; document.querySelector('#popup-open').click()");
    assert.equal(await run("reminderPopup.open"), true);
    await run("document.querySelector('#popup-ok').click()");
    assert.equal(await run("document.querySelector('#summary').value"), "Draft");
    for (let i = 1; i <= 40; i++) await reminder("Service " + i, today);
    await page("homepage/homepage");
    await until("reminderPopup.open");
    assert.equal(await run("document.querySelector('#popup-count').textContent"), "1 of 40");
    const loaded = once(web, "did-finish-load");
    await run("document.querySelector('#popup-open').click()");
    await loaded;
    await until("document.querySelector('.selected-reminder strong')?.textContent === 'Service 1'");
    await capture("selected");

    for (const [key, value] of Object.entries({ language: "bg", theme: "dark", currency: "USD", frequency: "day" })) {
        assert.equal(await call("changeSetting", key, value), true);
    }
    await page("settings/settings");
    assert.equal(await run("document.querySelector('#shortcut').hidden"), process.platform !== "win32");
    if (process.platform === "win32") {
        assert.equal(shell.readShortcutLink(createShortcut()).target.toLowerCase(), process.execPath.toLowerCase());
    }
    await capture("settings");
    assert.equal((await call("getVehicle", id)).visits[0].currency, "EUR");
    const info = await call("backupInfo");
    assert.ok(info.last && !info.failed);
    const file = path.join(profile, "test.db");
    const safety = path.join(profile, "safety.db");
    snapshot(db, file);
    const other = new (require("node:sqlite").DatabaseSync)(path.join(profile, "other.db"));
    other.exec("CREATE TABLE unrelated(id INTEGER)");
    other.close();
    assert.throws(() => restore(db, path.join(profile, "other.db"), safety, () => true));
    assert.ok((await call("deleteVehicle", await call("getVehicle", id))).deleted);
    assert.deepEqual(await call("reminders"), []);
    assert.deepEqual(await call("history"), []);
    assert.ok(restore(db, file, safety, () => true));
    assert.equal((await call("reminders")).length, 45);
    assert.equal((await call("history")).length, 1);
    assert.equal(db.prepare("PRAGMA integrity_check").get().integrity_check, "ok");
}
