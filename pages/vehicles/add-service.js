const get = id => document.getElementById(id);
const params = new URLSearchParams(location.search);
const vehicleId = Number(params.get("id"));
const editing = params.has("edit");
let originalVisit;
const date = get("date");
const parts = get("parts");
const save = get("save");
const message = get("save-message");
const meter = get("meter");

function money(cents) {
    return currencySymbol + (cents / 100).toFixed(2);
}

function fillPrice(input, original) {
    if (original == null) return;
    input.dataset.original = original;
    input.value = (convertCents(original, originalVisit.currency) / 100).toFixed(2);
}

// Never round-trip an unchanged price through a different currency.
function savedPrice(input) {
    const value = input.value.trim();
    if (!value || !editing || originalVisit.currency === prefs.currency) return value;
    const original = Number(input.dataset.original);
    const displayed = cents(input);
    if (displayed === convertCents(original, originalVisit.currency)) return (original / 100).toFixed(2);
    const converted = convertCents(displayed, prefs.currency, originalVisit.currency);
    return (converted / 100).toFixed(2);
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
        row.querySelector(".amount").textContent = money(amount);
        subtotal += amount;
    }
    get("subtotal").textContent = money(subtotal);
    get("total").textContent = money(subtotal + cents(get("labour")));
}

function addPart() {
    const row = get("part-template").content.firstElementChild.cloneNode(true);
    row.querySelector(".unit").textContent = currencySymbol;
    row.querySelector(".amount").textContent = money(0);
    row.querySelector(".remove").onclick = () => {
        row.remove();
        updateTotal();
    };
    parts.append(row);
    return row;
}

function fillService(visit) {
    document.title = "CarLog | " + t("Edit service record");
    get("form-title").textContent = t("Edit service record");
    date.value = visit.visit_date;
    meter.value = visit.reading ?? "";
    get("summary").value = visit.summary;
    get("complaint").value = visit.complaint || "";
    get("work").value = visit.work_done || "";
    fillPrice(get("labour"), visit.labour_cents);
    for (const item of visit.items || []) {
        const row = addPart();
        row.querySelector(".part-name").value = item.name;
        row.querySelector(".quantity").value = item.quantity;
        fillPrice(row.querySelector(".price"), item.unit_cents);
    }
    if (!parts.children.length) {
        const row = addPart();
        row.querySelector(".part-name").value = visit.parts || "";
        fillPrice(row.querySelector(".price"), visit.parts_cents);
    }
    updateTotal();
    save.textContent = t("Save changes");
}

async function loadVehicle() {
    const vehicle = await window.CarLog.getVehicle(vehicleId);
    if (!vehicle) {
        get("status").textContent = t("Vehicle not found.");
        return;
    }
    get("details-link").href = "./vehicle-details.html?id=" + vehicleId;
    get("name").textContent = vehicle.make + " " + vehicle.model;
    get("plate").textContent = vehicle.registration_plate || t("No plate");
    get("vin").textContent = vehicle.vin;
    showSilhouette(get("image"), vehicle.silhouette);

    if (editing) {
        originalVisit = vehicle.visits.find(item => item.id === Number(params.get("edit")));
        if (!originalVisit) {
            get("status").textContent = t("Service record not found.");
            return;
        }
        fillService(originalVisit);
    } else {
        const today = new Date();
        date.valueAsDate = new Date(Date.UTC(today.getFullYear(), today.getMonth(), today.getDate()));
        addPart();
    }

    document.querySelector(".totals .unit").textContent = currencySymbol;
    showDateField(date);
    updateTotal();
    const unit = originalVisit?.unit || vehicle.unit || (vehicle.silhouette === "farm-tractor" ? "h" : "km");
    get("unit").textContent = unit;
    if (!editing && window.CarLog.reminders) {
        get("follow-up").hidden = false;
        get("after-label").textContent = t("After") + " (" + unit + ")";
        const due = get("reminder-date");
        due.onclick = () => due.showPicker();
        showDateField(due);
        get("remind").onchange = () => {
            const active = get("remind").checked;
            get("reminder-fields").hidden = !active;
            get("reminder-title").required = active;
            get("after").disabled = due.disabled = !active;
        };
        get("remind").onchange();
    }
    if (unit === "h") get("meter-label").textContent = t("Hour meter");
    const previous = originalVisit || vehicle;
    if (previous.reading != null) {
        let text = (editing ? t("Original reading") : t("Last reading")) + " " + mileageText(previous.reading, unit, true);
        if (hasDiscrepancy(previous.status)) text += " · " + t(previous.status) + " · " + actualText(previous, true);
        get("previous").textContent = text;
        get("previous").hidden = false;
    }

    const other = vehicle.visits.find(visit => visit !== originalVisit);
    function showMeterNote() {
        let note = "";
        const earlier = other && (date.value < other.visit_date ||
            (date.value === other.visit_date && editing && originalVisit.id < other.id));
        if (date.value && earlier) {
            if (editing && originalVisit === vehicle.visits[0]) {
                note = t("A different visit will become the last inspection and set the current reading.");
            } else {
                note = t("Earlier visit. The current reading and last inspection will stay unchanged.");
            }
        } else if (meter.value && unit === vehicle.unit && vehicle.reading != null && Number(meter.value.replace(",", ".")) < vehicle.reading) {
            note = t("Below the current reading. Check the date and odometer before saving.");
        }
        get("meter-note").hidden = !note;
        get("meter-note").textContent = note;
    }

    date.oninput = showMeterNote;
    meter.oninput = showMeterNote;
    showMeterNote();
    if (window.CarLog.saveService && (!editing || window.CarLog.deleteService)) save.disabled = false;
    else message.textContent = t("Restart CarLog to enable saving.");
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
        const price = savedPrice(row.querySelector(".price"));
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
        labour: savedPrice(get("labour"))
    };
    if (editing) {
        service.reportId = originalVisit.id;
        service.revision = originalVisit.revision;
    } else if (get("remind").checked) {
        const after = get("after").value;
        service.reminder = {
            title: get("reminder-title").value,
            date: get("reminder-date").value,
            after: after ? Number(after.replace(",", ".")) : null
        };
    }
    save.disabled = true;
    message.textContent = t("Saving…");
    try {
        const result = await window.CarLog.saveService(vehicleId, service);
        if (result.error) {
            message.textContent = t(result.error);
            save.disabled = false;
            return;
        }
        if (history.length > 1) history.back();
        else location.replace(get("details-link").href);
    } catch (error) {
        message.textContent = t("Could not save this record. Please try again.");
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
    get("status").textContent = t("Could not load vehicle details.");
});
