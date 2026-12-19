const vehicleGrid = document.querySelector(".vehicle-grid");
const cardTemplate = document.getElementById("vehicle-card-template");
const searchInput = document.getElementById("vehicle-search");
const typeFilter = document.getElementById("type-filter");
fillVehicleTypes(typeFilter, true);
const gearboxFilter = document.getElementById("gearbox-filter");
const sortSelect = document.getElementById("vehicle-sort");
const sortOrder = document.getElementById("sort-order");
const optionsToggle = document.getElementById("options-toggle");
const optionsPanel = document.getElementById("vehicle-options-panel");
const emptyState = document.getElementById("vehicle-empty-state");
const count = document.getElementById("vehicle-count");
const options = document.querySelector(".vehicle-options");
let vehicles = [];

const shortMakes = {
    "Volkswagen": "VW",
    "Mercedes-Benz": "Mercedes",
    "lamborghini": "Lambo",
    "Rolls-Royce": "Rolls",
    "Alfa Romeo": "Alfa",
    "Massey Ferguson": "Massey Ferg",
    "Western Star": "WS",  
};

function displayName(vehicle) {
    return (shortMakes[vehicle.make] || vehicle.make) + " " + vehicle.model;
}

function compactPlate(plate) {
    return (plate ?? "").replace(/\s+/g, "");
}

function showMileageFlag(card, info) {
    if (!hasDiscrepancy(info.status)) return;

    const flag = card.querySelector(".mileage-flag");
    if (info.status === "Rolled back") flag.classList.add("rolled-back");
    flag.hidden = false;
    flag.href = card.querySelector(".vehicle-link").href;
    const label = info.unit === "h" ? t("Hour meter") : t("Odometer");
    flag.querySelector(".meter-label").textContent = label;
    flag.setAttribute("aria-label", info.status + ". " + label + " " + mileageText(info.reading, info.unit) + ". " + actualText(info));
    flag.querySelector(".flag-title").textContent = t(info.status);
    flag.querySelector(".flag-reading").textContent = mileageText(info.reading, info.unit);
    flag.querySelector(".actual-label").textContent = info.estimated ? t("Estimated") : t("Actual");
    flag.querySelector(".flag-actual").textContent = info.actual == null ? t("Unknown") : mileageText(info.actual, info.unit);
    flag.querySelector(".flag-difference").textContent = differenceText(info.reading, info.actual, info.estimated, info.unit);
    flag.querySelector(".difference-line").hidden = info.actual == null || info.reading == null;
}

function createCard(vehicle) {
    const card = cardTemplate.content.cloneNode(true);

    function setField(name, value, title = value) {
        const field = card.querySelector('[data-field="' + name + '"]');
        field.textContent = value;
        if (title) field.title = title;
    }

    const plate = vehicle.registration_plate || t("Plate unrecorded");
    card.querySelector(".vehicle-link").href = "./vehicle-details.html?id=" + vehicle.id;
    setField("name", vehicle.make + " " + vehicle.model);
    setField("registration-plate", plate);
    showMileageFlag(card, vehicle);
    setField("vin", vehicle.vin);
    setField("year", vehicle.manufacture_year || "—");
    setField("engine", vehicle.engine_code || "—");
    let gearbox = t(vehicle.gearbox) || "—";
    if (vehicle.gearbox === "Semi-automatic") gearbox = t("Semi-auto");
    if (bulgarian && vehicle.gearbox === "Automatic") gearbox = "Автомат";
    setField("gearbox", gearbox, t(vehicle.gearbox));
    showSilhouette(card.querySelector(".silhouette"), vehicle.silhouette);

    const visit = Date.parse(vehicle.visit_date);
    if (!Number.isNaN(visit)) {
        const date = card.querySelector("time");
        date.dateTime = vehicle.visit_date;
        date.textContent = formatDate(vehicle.visit_date);
    }

    card.querySelector("footer p").textContent = vehicle.summary || t("No service history yet");
    return card;
}

function renderVehicles() {
    const query = searchInput.value.trim().toLowerCase();
    const plateQuery = compactPlate(query);
    const type = typeFilter.value;
    const gearbox = gearboxFilter.value;
    const sortBy = sortSelect.value;

    typeFilter.classList.toggle("group-option", type in vehicleGroups);

    const matches = vehicles.filter(vehicle => {
        const info = vehicleTypes.get(vehicle.silhouette) || {};
        if (type !== "all" && type !== info.group && type !== info.type) return false;
        if (gearbox !== "all" && gearbox !== vehicle.gearbox) return false;
        if (!query) return true;

        const plate = compactPlate(vehicle.registration_plate).toLowerCase();
        const text = [
            vehicle.vin, displayName(vehicle), vehicle.make + " " + vehicle.model,
            info.label, info.group, t(info.label), t(info.group), vehicle.manufacture_year,
            vehicle.engine_code, vehicle.gearbox, t(vehicle.gearbox)
        ].join(" ").toLowerCase();
        return plate.includes(plateQuery) || text.includes(query);
    });

    matches.sort((a, b) => {
        if (sortBy === "default") return 0;
        const first = String(a[sortBy] ?? "");
        const second = String(b[sortBy] ?? "");
        // Keep vehicles without a visit at the end.
        if (sortBy === "visit_date" && !first) return second ? 1 : 0;
        if (sortBy === "visit_date" && !second) return -1;

        const result = first.localeCompare(second, "en", { numeric: true, sensitivity: "base" });
        return sortOrder.value === "asc" ? result : -result;
    });

    vehicleGrid.replaceChildren();
    for (const vehicle of matches) vehicleGrid.append(createCard(vehicle));

    count.textContent = matches.length;
    if (matches.length < vehicles.length) count.textContent += " of " + vehicles.length;
    emptyState.hidden = matches.length > 0;
    emptyState.textContent = vehicles.length ? t("No vehicles match your search and filters.") : t("No vehicles saved yet.");
    const filtered = type !== "all" || gearbox !== "all" || sortBy !== "default";
    optionsToggle.classList.toggle("has-options", filtered);
}

function updateOrder() {
    sortOrder.parentElement.style.display = sortSelect.value === "default" ? "none" : "block";
    if (sortSelect.value === "default") {
        sortOrder.replaceChildren();
    } else if (sortSelect.value === "visit_date") {
        sortOrder.replaceChildren(new Option(t("Newest first"), "desc"), new Option(t("Oldest first"), "asc"));
    } else {
        sortOrder.replaceChildren(new Option("A–Z", "asc"), new Option("Z–A", "desc"));
    }
}

function setPanelOpen(open) {
    optionsPanel.hidden = !open;
    optionsToggle.classList.toggle("options-open", open);
    optionsToggle.setAttribute("aria-expanded", open);
}

searchInput.oninput = renderVehicles;
optionsPanel.onchange = event => {
    if (event.target === sortSelect) updateOrder();
    renderVehicles();
};

document.getElementById("reset-options").onclick = () => {
    typeFilter.value = "all";
    gearboxFilter.value = "all";
    sortSelect.value = "default";
    updateOrder();
    renderVehicles();
    setPanelOpen(false);
    optionsToggle.focus();
};

optionsToggle.onclick = () => setPanelOpen(optionsPanel.hidden);
function closeIfOutside(event) {
    if (!options.contains(event.target)) setPanelOpen(false);
}
document.addEventListener("click", closeIfOutside);
document.addEventListener("focusin", closeIfOutside);
document.onkeydown = event => {
    if (event.key === "Escape" && !optionsPanel.hidden) {
        setPanelOpen(false);
        optionsToggle.focus();
    }
};

window.onpagehide = () => {
    history.replaceState({ order: sortOrder.value, scroll: window.scrollY }, "");
};

window.onpageshow = async () => {
    setPanelOpen(false);
    updateOrder();
    if (history.state?.order) sortOrder.value = history.state.order;
    try {
        vehicles = await window.CarLog.listVehicles();
        renderVehicles();
        if (history.state?.scroll) window.scrollTo(0, history.state.scroll);
    } catch (error) {
        console.error(error);
        vehicleGrid.replaceChildren();
        emptyState.textContent = t("Could not load vehicles. Please try again.");
        emptyState.hidden = false;
    }
};
