const get = id => document.getElementById(id);
const api = window.CarLog;
const editor = get("editor");
const removeDialog = get("remove");
const vehicle = get("vehicle");
const date = get("date");
const params = new URLSearchParams(location.search);
const selectedId = Number(params.get("reminder"));
let vehicles = [];
let reminders = [];
let editing = null;
let unit = "km";

function render() {
    const list = get("list");
    list.replaceChildren();
    const filter = get("filter").value;
    for (const item of reminders) {
        if (get("vehicles").value && item.vehicle_id !== Number(get("vehicles").value)) continue;
        if (!!item.done !== (filter === "done") || (filter === "due" && !item.due)) continue;
        const row = get("reminder").content.firstElementChild.cloneNode(true);
        if (item.id === selectedId) {
            row.classList.add("selected-reminder");
            row.tabIndex = -1;
            row.setAttribute("aria-current", "true");
        }
        const link = row.querySelector("a");
        link.href = "../vehicles/vehicle-details.html?id=" + item.vehicle_id;
        link.textContent = item.make + " " + item.model + " · " + item.registration_plate;
        row.querySelector("strong").textContent = item.title;
        const due = [];
        if (item.due_date) due.push(formatDate(item.due_date));
        if (item.target != null) due.push(mileageText(item.target, item.unit));
        row.querySelector(".muted").textContent = due.join(" · ");
        row.querySelector(".due").hidden = !item.due || !!item.done;
        const complete = row.querySelector(".complete");
        complete.textContent = item.done ? t("Reopen") : t("Done");
        complete.onclick = () => action(item.id, item.done ? "reopen" : "done");
        row.querySelector(".edit").onclick = () => openEditor(item);
        row.querySelector(".danger").onclick = () => {
            get("remove-name").textContent = link.textContent + " · " + item.title;
            removeDialog.returnValue = "";
            removeDialog.onclose = () => {
                if (removeDialog.returnValue === "delete") action(item.id, "delete");
            };
            removeDialog.showModal();
        };
        list.append(row);
    }
    get("empty").hidden = list.childElementCount > 0;
}

async function refresh() {
    reminders = await api.reminders();
    showDueCount(reminders);
    render();
}

async function action(id, type) {
    try {
        if (!await api.setReminder(id, type)) throw new Error();
        await refresh();
    } catch {
        get("error").hidden = false;
    }
}

function showMeter() {
    const car = vehicles.find(v => v.id === Number(vehicle.value));
    unit = editing?.unit || car?.unit || prefs.distance;
    get("target-label").textContent = t("Due at") + " (" + unit + ")";
    get("reading").textContent = car?.reading == null ? "" : t("Last reading") + " " + mileageText(car.reading, car.unit, true);
}

function openEditor(item) {
    editing = item;
    get("heading").textContent = item ? t("Edit reminder") : t("Add reminder");
    vehicle.value = item?.vehicle_id ?? get("vehicles").value;
    vehicle.disabled = !!item;
    get("title").value = item?.title || "";
    get("popup-enabled").checked = item?.popup_enabled !== 0;
    date.value = item?.due_date || "";
    date.dispatchEvent(new Event("input"));
    get("target").value = item?.target ?? "";
    get("invalid").hidden = true;
    showMeter();
    editor.showModal();
}

get("new").onclick = () => openEditor(null);
get("cancel").onclick = () => editor.close();
vehicle.onchange = showMeter;
get("vehicles").onchange = render;
get("filter").onchange = render;
date.onclick = () => date.showPicker();
date.oninput = () => get("popup-option").hidden = !date.value;
showDateField(date);

get("form").onsubmit = async event => {
    event.preventDefault();
    const target = get("target").value;
    get("save").disabled = true;
    try {
        const saved = await api.saveReminder({
            id: editing?.id, vehicle: Number(vehicle.value), title: get("title").value,
            date: date.value, target: target ? Number(target.replace(",", ".")) : null, unit,
            popup: !date.value || get("popup-enabled").checked
        });
        if (!saved) throw new Error();
        editor.close();
        get("filter").value = editing?.done ? "done" : "active";
        if (get("vehicles").value) get("vehicles").value = vehicle.value;
        await refresh();
    } catch {
        get("invalid").hidden = false;
    } finally {
        get("save").disabled = false;
    }
};

async function load() {
    vehicles = await api.listVehicles();
    for (const v of vehicles) {
        const name = v.make + " " + v.model + " · " + v.registration_plate;
        vehicle.add(new Option(name, v.id));
        get("vehicles").add(new Option(name, v.id));
    }
    get("vehicles").value = params.get("id") || "";
    await refresh();
    const selected = document.querySelector(".selected-reminder");
    if (selected) {
        selected.focus({ preventScroll: true });
        selected.scrollIntoView({ block: "center" });
    }
}

load().catch(() => get("error").hidden = false);
window.addEventListener("carlog:day-changed", () => refresh().catch(() => get("error").hidden = false));
setInterval(() => refresh().catch(() => get("error").hidden = false), 60000);
