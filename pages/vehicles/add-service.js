const get = id => document.getElementById(id);
const vehicleId = Number(new URLSearchParams(location.search).get("id"));
const date = get("date");
const parts = get("parts");
const save = get("save");
const message = get("save-message");
const meter = get("meter");

function euros(cents) {
    return "€" + (cents / 100).toFixed(2);
}

function cents(input) {
    const value = input.value.trim().replace(",", ".");
    if (!/^\d+([.]\d{0,2})?$/.test(value)) return 0;
    return Math.round(Number(value) * 100);
}

function updateTotal() {
    let subtotal = 0;
    for (const row of parts.children) {
        const quantity = Number(row.querySelector(".quantity").value);
        const price = cents(row.querySelector(".price"));
        const amount = quantity > 0 ? Math.round(quantity * price) : 0;
        row.querySelector(".amount").textContent = euros(amount);
        subtotal += amount;
    }
    get("subtotal").textContent = euros(subtotal);
    get("total").textContent = euros(subtotal + cents(get("labour")));
}

function addPart() {
    const row = get("part-template").content.firstElementChild.cloneNode(true);
    row.querySelector(".remove").onclick = () => {
        row.remove();
        updateTotal();
    };
    parts.append(row);
    return row;
}

async function loadVehicle() {
    const vehicle = await window.CarLog.getVehicle(vehicleId);
    if (!vehicle) {
        get("status").textContent = "Vehicle not found.";
        return;
    }
    get("details-link").href = "./vehicle-details.html?id=" + vehicleId;
    get("name").textContent = vehicle.make + " " + vehicle.model;
    get("plate").textContent = vehicle.registration_plate || "No plate";
    get("vin").textContent = vehicle.vin;
    showSilhouette(get("image"), vehicle.silhouette);

    const unit = vehicle.unit || (vehicle.silhouette === "farm-tractor" ? "h" : "km");
    get("unit").textContent = unit;
    if (unit === "h") get("meter-label").textContent = "Hour meter";
    if (vehicle.reading != null) {
        let text = "Last reading " + mileageText(vehicle.reading, unit);
        if (hasDiscrepancy(vehicle.status)) text += " · " + vehicle.status + " · " + actualText(vehicle);
        get("previous").textContent = text;
        get("previous").hidden = false;
    }

    function showMeterNote() {
        let note = "";
        const latest = vehicle.visits[0]?.visit_date;
        if (date.value && date.value < latest) {
            note = "Earlier visit. The current reading and last inspection will stay unchanged.";
        } else if (meter.value && vehicle.reading != null && Number(meter.value.replace(",", ".")) < vehicle.reading) {
            note = "Below the current reading. Check the date and odometer before saving.";
        }
        get("meter-note").hidden = !note;
        get("meter-note").textContent = note;
    }

    const today = new Date();
    date.valueAsDate = new Date(Date.UTC(today.getFullYear(), today.getMonth(), today.getDate()));
    date.oninput = showMeterNote;
    meter.oninput = showMeterNote;
    showMeterNote();
    addPart();
    if (window.CarLog.saveService) save.disabled = false;
    else message.textContent = "Restart CarLog to enable saving.";
    get("status").hidden = true;
    get("service-form").hidden = false;
}

get("service-form").onsubmit = async event => {
    event.preventDefault();
    if (save.disabled) return;
    const items = [];
    for (const row of parts.children) {
        const name = row.querySelector(".part-name").value.trim();
        const quantity = Number(row.querySelector(".quantity").value);
        const price = row.querySelector(".price").value.trim();
        if (name || price || quantity !== 1) items.push({ name, quantity, price });
    }
    const service = {
        date: date.value,
        reading: meter.value.trim(),
        unit: get("unit").textContent,
        summary: get("summary").value,
        complaint: get("complaint").value,
        work: get("work").value,
        parts: items,
        labour: get("labour").value.trim()
    };
    save.disabled = true;
    message.textContent = "Saving…";
    try {
        const result = await window.CarLog.saveService(vehicleId, service);
        if (result.error) {
            message.textContent = result.error;
            save.disabled = false;
            return;
        }
        if (history.length > 1) history.back();
        else location.replace(get("details-link").href);
    } catch (error) {
        message.textContent = "Could not save this record. Please try again.";
        save.disabled = false;
    }
};

get("service-form").oninput = () => {
    if (!save.disabled) message.textContent = "";
};
date.onclick = () => date.showPicker();
parts.oninput = updateTotal;
get("labour").oninput = updateTotal;
get("add-part").onclick = () => addPart().querySelector("input").focus();
get("cancel").onclick = () => {
    if (history.length > 1) history.back();
    else location.replace(get("details-link").href);
};

loadVehicle().catch(() => {
    get("status").textContent = "Could not load vehicle details.";
});
