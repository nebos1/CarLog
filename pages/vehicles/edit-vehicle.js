const form = document.getElementById("edit-form");
const typeSelect = document.getElementById("type");
const variant = document.getElementById("variant-options");
const image = document.getElementById("image");
const statusText = document.getElementById("status");
const detailsLink = document.getElementById("details-link");
const params = new URLSearchParams(location.search);
const adding = params.get("mode") === "add";
const vehicleId = adding ? null : Number(params.get("id"));
const save = document.getElementById("save");
const message = document.getElementById("save-message");
const fields = form.elements;
const readingUnit = document.getElementById("reading-unit");
const meterStatus = document.getElementById("meter-status");
const estimated = document.getElementById("estimated");
const otherFuel = document.getElementById("other-fuel");
let previousReading;
let previousUnit;

function updateHeading() {
    const name = fields.make.value + " " + fields.model.value;
    document.getElementById("name").textContent = name.trim() ? name : t("New vehicle");
    document.getElementById("plate").textContent = fields.registration_plate.value || t("No plate");
}

function updateMileage() {
    const unit = readingUnit.value;
    const hours = unit === "h";
    const hasDifference = hasDiscrepancy(meterStatus.value);
    document.getElementById("mileage-heading").textContent = hours ? t("Operating hours") : t("Mileage");
    document.getElementById("reading-label").textContent = hours ? t("Hour meter") : t("Odometer");
    document.getElementById("status-label").textContent = hours ? t("Meter status") : t("Mileage status");
    document.getElementById("actual-label").textContent = hours ? t("Actual hours") : t("Actual mileage");
    document.getElementById("actual-unit").textContent = unit;
    document.getElementById("actual-field").hidden = !hasDifference;
    fields.actual.disabled = !hasDifference;
    document.getElementById("mileage-info").hidden = !hasDifference;

    const reading = fields.reading.value ? Number(fields.reading.value.replace(",", ".")) : null;
    const actual = fields.actual.value ? Number(fields.actual.value.replace(",", ".")) : null;
    document.getElementById("difference").textContent = differenceText(reading, actual, estimated.checked, unit, true);
    estimated.disabled = actual == null;
    if (actual == null) estimated.checked = false;

    let warning = "";
    if (unit === previousUnit && previousReading != null && reading != null && reading < previousReading) {
        warning = bulgarian ? "Под последното показание от " + mileageText(previousReading, unit, true) + ". Провери статуса." : "Below the last recorded reading of " + mileageText(previousReading, unit, true) + ". Check the meter status.";
    }
    if (meterStatus.value === "Rolled back" && actual != null && reading != null && actual <= reading) {
        warning = t("For a rollback, the actual reading should be higher than the displayed reading.");
    }
    document.getElementById("reading-warning").hidden = !warning;
    document.getElementById("warning-text").textContent = warning;
}

// Reject an invalid edit instead of turning a pasted value like 12.5 into 125.
function limitInput(field, rule) {
    let previous = field.value;
    field.oninput = () => {
        if (rule.test(field.value)) {
            previous = field.value;
        } else {
            field.value = previous;
        }
    };
}

function showVariants(key) {
    const type = vehicleTypes.get(key);
    variant.replaceChildren();
    image.hidden = !type;
    document.getElementById("variant").hidden = true;
    if (!type) return;
    const images = vehicleGroups[type.group][type.label];
    for (const name of images) {
        const label = name.replaceAll("-", " ");
        variant.add(new Option(t(label[0].toUpperCase() + label.slice(1)), name));
    }
    variant.value = key;
    document.getElementById("variant").hidden = images.length < 2;
    showSilhouette(image, key);
}

function setupDeleteVehicle(vehicle) {
    const dialog = document.getElementById("delete-vehicle-dialog");
    const confirm = document.getElementById("confirm-delete");
    const cancel = document.getElementById("cancel-delete");
    const error = document.getElementById("delete-error");
    const count = vehicle.visits.length;
    document.getElementById("delete-section").hidden = false;
    document.getElementById("delete-name").textContent = vehicle.make + " " + vehicle.model;
    document.getElementById("delete-plate").textContent = vehicle.registration_plate || t("No plate");
    document.getElementById("delete-vin").textContent = vehicle.vin || "";
    showSilhouette(document.getElementById("delete-image"), vehicle.silhouette);

    let warning = t("This vehicle has no service records.");
    if (count === 1) warning = t("Its only service record will also be deleted.");
    if (count > 1) warning = bulgarian ? "Ще бъдат изтрити и " + count + " сервизни записа." : "This will also delete " + count + " service records.";
    if (vehicle.reminders?.length) {
        warning += (bulgarian ? "\nНапомняния за изтриване: " : "\nReminders to delete: ") + vehicle.reminders.length;
    }
    document.getElementById("delete-description").textContent = warning + "\n" + t("This cannot be undone.");

    document.getElementById("delete-vehicle").onclick = () => {
        error.hidden = true;
        confirm.disabled = !window.CarLog.deleteVehicle;
        if (confirm.disabled) {
            error.textContent = t("Restart CarLog to enable vehicle deletion.");
            error.hidden = false;
        }
        dialog.showModal();
    };
    cancel.onclick = () => dialog.close();
    dialog.oncancel = event => {
        if (cancel.disabled) event.preventDefault();
    };
    confirm.onclick = async () => {
        if (confirm.disabled || !dialog.open) return;
        confirm.disabled = true;
        cancel.disabled = true;
        error.hidden = true;
        try {
            const result = await window.CarLog.deleteVehicle(vehicle);
            if (result.deleted) {
                location.replace("./vehicles.html");
                return;
            }
            error.textContent = t(result.error);
        } catch {
            error.textContent = t("Could not delete the vehicle. Please try again.");
        }
        error.hidden = false;
        cancel.disabled = false;
        cancel.focus();
    };
}

async function loadForm() {
    const vehicle = adding ? {} : await window.CarLog.getVehicle(vehicleId);
    if (!vehicle) {
        statusText.textContent = t("Vehicle not found.");
        return;
    }
    if (adding) {
        detailsLink.hidden = true;
        document.getElementById("details-arrow").remove();
        document.getElementById("owner-section").before(document.getElementById("identity-section"));
        document.title = "CarLog | " + t("Add vehicle");
        document.getElementById("form-title").textContent = t("Add vehicle");
        save.textContent = t("Add vehicle");
    } else {
        detailsLink.href = "./vehicle-details.html?id=" + vehicleId;
        setupDeleteVehicle(vehicle);
    }
    for (const field of fields) {
        if (field.name) field.value = vehicle[field.name] ?? "";
    }
    updateHeading();

    showDateField(fields.first_registration);
    if (vehicle.fuel && (!fields.fuel.value || vehicle.fuel === "other")) {
        fields.fuel.value = "other";
        otherFuel.value = vehicle.fuel;
    }
    updateDropdowns();

    // Older records can contain units or descriptions such as "5.0 V8".
    fields.engine.value = vehicle.engine?.match(/^\d+(?:[.,]\d+)?/)?.[0] || "";
    fields.power.value = vehicle.power?.match(/^(\d+)(?:\s*hp)?$/i)?.[1] || "";
    previousReading = vehicle.reading;
    previousUnit = vehicle.unit || (vehicle.silhouette === "farm-tractor" ? "h" : prefs.distance);
    fields.reading.value = previousReading ?? "";
    readingUnit.value = previousUnit;
    meterStatus.value = vehicle.status || "Unknown";
    estimated.checked = !!vehicle.estimated;
    updateMileage();

    const decimal = /^(?:\d+(?:[.,]\d*)?)?$/;
    limitInput(fields.engine, decimal);
    limitInput(fields.reading, decimal);
    limitInput(fields.actual, decimal);
    limitInput(fields.power, /^\d*$/);
    limitInput(fields.gears, /^\d*$/);
    limitInput(fields.manufacture_year, /^\d{0,4}$/);
    fillVehicleTypes(typeSelect);
    const key = vehicle.silhouette;
    typeSelect.value = vehicleTypes.get(key)?.type || "";
    showVariants(key);
    statusText.hidden = true;
    form.hidden = false;
    if (!window.CarLog.saveVehicle) {
        message.textContent = t("Restart CarLog to enable saving.");
        save.disabled = true;
    }
}

form.onsubmit = async event => {
    event.preventDefault();
    if (save.disabled) return;
    const data = Object.fromEntries(new FormData(form));
    if (data.fuel === "other") data.fuel = otherFuel.value;
    data.silhouette = variant.value;
    data.estimated = estimated.checked;
    save.disabled = true;
    message.textContent = t("Saving…");
    try {
        const result = await window.CarLog.saveVehicle(vehicleId, data);
        if (result.error) {
            message.textContent = t(result.error);
            save.disabled = false;
            return;
        }
        if (!adding && document.referrer === detailsLink.href && history.length > 1) history.back();
        else location.replace("./vehicle-details.html?id=" + result.id);
    } catch (error) {
        message.textContent = t("Could not save. Please try again.");
        save.disabled = false;
    }
};

form.oninput = () => {
    if (!save.disabled) message.textContent = "";
};
function updateDropdowns() {
    fields.fuel.classList.toggle("select-prompt", !fields.fuel.value);
    fields.gearbox.classList.toggle("select-prompt", !fields.gearbox.value);
    otherFuel.hidden = fields.fuel.value !== "other";
    otherFuel.required = !otherFuel.hidden;
}

fields.fuel.onchange = updateDropdowns;
fields.gearbox.onchange = updateDropdowns;
fields.first_registration.onclick = () => fields.first_registration.showPicker();
fields.make.oninput = updateHeading;
fields.model.oninput = updateHeading;
fields.registration_plate.oninput = updateHeading;
let checkTimer;
function checkDuplicates() {
    clearTimeout(checkTimer);
    fields.vin.setCustomValidity("");
    const vin = fields.vin.value;
    const plate = fields.registration_plate.value;
    checkTimer = setTimeout(async () => {
        const found = await window.CarLog.duplicates(vehicleId, vin, plate);
        if (vin !== fields.vin.value || plate !== fields.registration_plate.value) return;
        document.getElementById("vin-warning").hidden = !found.vin;
        document.getElementById("plate-warning").hidden = !found.plate;
        fields.vin.setCustomValidity(found.vin ? t("This VIN already belongs to another vehicle.") : "");
    }, 200);
}
fields.vin.addEventListener("input", checkDuplicates);
fields.registration_plate.addEventListener("input", checkDuplicates);
readingUnit.onchange = updateMileage;
meterStatus.onchange = updateMileage;
estimated.onchange = updateMileage;
fields.reading.addEventListener("input", updateMileage);
fields.actual.addEventListener("input", updateMileage);
typeSelect.onchange = () => {
    showVariants(typeSelect.value);
    if (adding && !fields.reading.value && !fields.actual.value) {
        readingUnit.value = typeSelect.value === "farm-tractor" ? "h" : prefs.distance;
        updateMileage();
    }
};
variant.onchange = () => showSilhouette(image, variant.value);
document.getElementById("cancel").onclick = () => {
    if (history.length > 1) history.back();
    else location.replace(adding ? "./vehicles.html" : detailsLink.href);
};

loadForm().catch(() => {
    statusText.textContent = t("Could not load vehicle details.");
});
