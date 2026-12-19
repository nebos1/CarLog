const get = id => document.getElementById(id);
const query = get("query");
const years = get("years");
const dateFormat = new Intl.DateTimeFormat("en-GB", {
    day: "numeric", month: "short", timeZone: "UTC"
});

let visits = [];

function money(cents) {
    if (cents == null) return "";
    return "€" + (cents / 100).toFixed(cents % 100 ? 2 : 0);
}

function visitRow(visit, open) {
    const row = get("visit-template").content.querySelector("details").cloneNode(true);
    const date = row.querySelector("time");
    date.dateTime = visit.visit_date;
    date.textContent = dateFormat.format(new Date(visit.visit_date));
    row.querySelector(".repair").textContent = visit.summary;
    row.querySelector(".visit-reading").textContent = visit.reading == null ? "" : mileageText(visit.reading, visit.unit);
    if (hasDiscrepancy(visit.status)) {
        const actual = row.querySelector(".visit-actual");
        actual.hidden = false;
        actual.textContent = actualText(visit);
        row.querySelector(".distance").title = visit.status;
    }
    row.open = open;

    const hasCost = visit.parts_cents != null || visit.labour_cents != null;
    const hasNotes = visit.complaint || visit.work_done;

    // Older visits may contain only a date and a summary.
    if (!hasNotes && !visit.parts && !hasCost) {
        const line = document.createElement("div");
        line.className = "visit summary-only";
        line.append(date, row.querySelector(".repair"), row.querySelector(".distance"));
        return line;
    }

    row.querySelector(".description").hidden = !hasNotes;
    row.querySelector(".complaint").hidden = !visit.complaint;
    row.querySelector(".complaint p").textContent = visit.complaint;
    row.querySelector(".work").hidden = !visit.work_done;
    row.querySelector(".work p").textContent = visit.work_done;

    row.querySelector(".costs").hidden = !visit.parts && !hasCost;
    const partLine = row.querySelector(".part-line");
    if (visit.items) {
        for (const item of visit.items) {
            const line = partLine.cloneNode(true);
            line.querySelector(".part").textContent = item.name;
            const quantity = document.createElement("small");
            quantity.textContent = item.quantity + " × " + money(item.unit_cents);
            line.querySelector(".part").append(quantity);
            line.querySelector(".part-price").textContent = money(item.quantity * item.unit_cents);
            partLine.before(line);
        }
        partLine.remove();
    } else {
        // Earlier visits kept all parts in one text field.
        partLine.hidden = !visit.parts && !visit.parts_cents;
        row.querySelector(".part").textContent = visit.parts || "Parts";
        row.querySelector(".part-price").textContent = money(visit.parts_cents);
    }
    row.querySelector(".labour-line").hidden = visit.labour_cents == null;
    row.querySelector(".labour").textContent = money(visit.labour_cents);
    row.querySelector(".sum").hidden = !hasCost;
    if (hasCost) {
        const total = money((visit.parts_cents || 0) + (visit.labour_cents || 0));
        row.querySelector(".price").textContent = total;
        row.querySelector(".cost").textContent = total;
    }
    return row;
}

function showHistory() {
    const text = query.value.trim().toLowerCase();
    const matches = visits.filter(visit => {
        if (!visit.visit_date.startsWith(years.value)) return false;
        const fields = [visit.visit_date, visit.summary, visit.reading, visit.actual, visit.complaint,
            visit.work_done, visit.parts, money(visit.parts_cents), money(visit.labour_cents)];
        for (const item of visit.items || []) fields.push(item.name);
        return fields.join(" ").toLowerCase().includes(text);
    });

    get("total").textContent = matches.length === visits.length ? visits.length : matches.length + " of " + visits.length;
    get("empty").hidden = matches.length > 0;
    get("empty-message").textContent = visits.length ? "No matching visits" : "No service history yet";

    const list = document.createDocumentFragment();
    let lastYear = "";
    for (const visit of matches) {
        const year = visit.visit_date.slice(0, 4);
        if (year !== lastYear) {
            const heading = document.createElement("h3");
            heading.className = "year-heading";
            heading.textContent = year;
            list.append(heading);
            lastYear = year;
        }
        list.append(visitRow(visit, visit === matches[0] || matches.length <= 2));
    }
    get("visits").replaceChildren(list);
}

async function showVehicle() {
    const id = Number(new URLSearchParams(location.search).get("id"));
    const vehicle = await window.CarLog.getVehicle(id);
    if (!vehicle) {
        get("status").textContent = "Vehicle not found.";
        return;
    }

    get("edit-vehicle").href = "./edit-vehicle.html?id=" + vehicle.id;
    get("add-service").href = "./add-service.html?id=" + vehicle.id;
    visits = vehicle.visits;
    get("name").textContent = vehicle.make + " " + vehicle.model;
    document.title = "CarLog | " + get("name").textContent;
    get("plate").textContent = vehicle.registration_plate || "No plate";
    get("vin").textContent = vehicle.vin;
    showSilhouette(get("image"), vehicle.silhouette);
    get("reading").textContent = vehicle.reading == null ? "" : mileageText(vehicle.reading, vehicle.unit);
    if (hasDiscrepancy(vehicle.status)) {
        get("mileage-status").hidden = false;
        if (vehicle.status === "Rolled back") get("mileage-status").classList.add("rolled-back");
        get("mileage-label").textContent = vehicle.status;
        get("actual-reading").hidden = false;
        get("actual-reading").textContent = actualText(vehicle);
        get("reading").title = vehicle.unit === "h" ? "Hour meter" : "Odometer";
    }
    for (const key of ["generation", "first_registration", "gearbox_code", "gears"]) {
        if (vehicle[key] == null) continue;
        get(key).parentElement.hidden = false;
        get(key).textContent = vehicle[key];
    }
    get("year").textContent = vehicle.manufacture_year || "—";
    get("gearbox").textContent = vehicle.gearbox || "—";
    get("type").textContent = vehicle.silhouette ? get("image").alt : "—";
    const engine = vehicle.engine?.replace(/^(\d+(?:[.,]\d+)?)(?:\s*L)?(?=\s|$)/i, "$1 L");
    get("engine").textContent = [engine, vehicle.engine_code].filter(Boolean).join(" · ") || "—";
    get("contact").hidden = !vehicle.owner && !vehicle.phone;
    get("owner-line").hidden = !vehicle.owner;
    get("phone-line").hidden = !vehicle.phone;
    get("owner").textContent = vehicle.owner;
    get("phone").textContent = vehicle.phone;
    get("power").textContent = vehicle.power?.replace(/^(\d+)(?:\s*hp)?$/i, "$1 hp") || "—";
    for (const key of ["fuel", "drive", "color"]) {
        get(key).textContent = vehicle[key] || "—";
    }

    get("controls").hidden = visits.length < 2;
    for (const visit of visits) {
        const year = visit.visit_date.slice(0, 4);
        if (years.options[years.length - 1].value !== year) years.add(new Option(year));
    }

    showHistory();
    get("status").hidden = true;
    get("profile").hidden = false;
    get("history-heading").hidden = false;
}

query.oninput = showHistory;
years.onchange = showHistory;
window.onpageshow = event => {
    if (event.persisted) {
        location.reload();
        return;
    }
    showVehicle().catch(error => {
        console.error(error);
        get("status").textContent = "Could not load vehicle details. Please try again.";
    });
};
