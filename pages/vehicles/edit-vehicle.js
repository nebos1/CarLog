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
    document.getElementById("name").textContent = name.trim() ? name : "New vehicle";
    document.getElementById("plate").textContent = fields.registration_plate.value || "No plate";
}

function updateMileage() {
    const unit = readingUnit.value;
    const hours = unit === "h";
    const hasDifference = hasDiscrepancy(meterStatus.value);
    document.getElementById("mileage-heading").textContent = hours ? "Operating hours" : "Mileage";
    document.getElementById("reading-label").textContent = hours ? "Hour meter" : "Odometer";
    document.getElementById("status-label").textContent = hours ? "Meter status" : "Mileage status";
    document.getElementById("actual-label").textContent = hours ? "Actual hours" : "Actual mileage";
    document.getElementById("actual-unit").textContent = unit;
    document.getElementById("actual-field").hidden = !hasDifference;
    fields.actual.disabled = !hasDifference;
    document.getElementById("mileage-info").hidden = !hasDifference;

    const reading = fields.reading.value ? Number(fields.reading.value.replace(",", ".")) : null;
    const actual = fields.actual.value ? Number(fields.actual.value.replace(",", ".")) : null;
    document.getElementById("difference").textContent = differenceText(reading, actual, estimated.checked, unit);
    estimated.disabled = actual == null;
    if (actual == null) estimated.checked = false;

    let warning = "";
    if (unit === previousUnit && previousReading != null && reading != null && reading < previousReading) {
        warning = "Below the last recorded reading of " + mileageText(previousReading, unit) + ". Check the meter status.";
    }
    if (meterStatus.value === "Rolled back" && actual != null && reading != null && actual <= reading) {
        warning = "For a rollback, the actual reading should be higher than the displayed reading.";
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
        variant.add(new Option(label[0].toUpperCase() + label.slice(1), name));
    }
    variant.value = key;
    document.getElementById("variant").hidden = images.length < 2;
    showSilhouette(image, key);
}

async function loadForm() {
    const vehicle = adding ? {} : await window.CarLog.getVehicle(vehicleId);
    if (!vehicle) {
        statusText.textContent = "Vehicle not found.";
        return;
    }
    if (adding) {
        detailsLink.hidden = true;
        document.getElementById("details-arrow").remove();
        document.getElementById("owner-section").before(document.getElementById("identity-section"));
        document.title = "CarLog | Add vehicle";
        document.getElementById("form-title").textContent = "Add vehicle";
        save.textContent = "Add vehicle";
    } else {
        detailsLink.href = "./vehicle-details.html?id=" + vehicleId;
    }
    for (const field of fields) {
        if (field.name) field.value = vehicle[field.name] ?? "";
    }
    updateHeading();

    if (vehicle.fuel && (!fields.fuel.value || vehicle.fuel === "other")) {
        fields.fuel.value = "other";
        otherFuel.value = vehicle.fuel;
    }
    updateDropdowns();

    // Older records can contain units or descriptions such as "5.0 V8".
    fields.engine.value = vehicle.engine?.match(/^\d+(?:[.,]\d+)?/)?.[0] || "";
    fields.power.value = vehicle.power?.match(/^(\d+)(?:\s*hp)?$/i)?.[1] || "";
    previousReading = vehicle.reading;
    previousUnit = vehicle.unit || (vehicle.silhouette === "farm-tractor" ? "h" : "km");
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
        message.textContent = "Restart CarLog to enable saving.";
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
    message.textContent = "Saving…";
    try {
        const result = await window.CarLog.saveVehicle(vehicleId, data);
        if (result.error) {
            message.textContent = result.error;
            save.disabled = false;
            return;
        }
        if (!adding && document.referrer === detailsLink.href && history.length > 1) history.back();
        else location.replace("./vehicle-details.html?id=" + result.id);
    } catch (error) {
        message.textContent = "Could not save. Please try again.";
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
readingUnit.onchange = updateMileage;
meterStatus.onchange = updateMileage;
estimated.onchange = updateMileage;
fields.reading.addEventListener("input", updateMileage);
fields.actual.addEventListener("input", updateMileage);
typeSelect.onchange = () => {
    showVariants(typeSelect.value);
    if (adding && !fields.reading.value && !fields.actual.value) {
        readingUnit.value = typeSelect.value === "farm-tractor" ? "h" : "km";
        updateMileage();
    }
};
variant.onchange = () => showSilhouette(image, variant.value);
document.getElementById("cancel").onclick = () => {
    if (history.length > 1) history.back();
    else location.replace(adding ? "./vehicles.html" : detailsLink.href);
};

loadForm().catch(() => {
    statusText.textContent = "Could not load vehicle details.";
});
