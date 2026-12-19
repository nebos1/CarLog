const get = id => document.getElementById(id);
const search = get("search");
let vehicles = [];

function showActivity(rows) {
    get("visits").replaceChildren(...rows.map(entry));
    get("no-visits").hidden = rows.length > 0;
}

function showResults() {
    const query = search.value.toLowerCase().replace(/\s/g, "");
    get("results").hidden = !query;
    get("overview").hidden = !!query;
    if (!query) {
        get("matches").replaceChildren();
        return;
    }
    const matches = vehicles.filter(v => {
        const fields = [v.registration_plate, v.vin, v.make + v.model, v.owner, v.phone];
        return fields.some(field => field?.toLowerCase().replace(/\s/g, "").includes(query));
    });
    get("matches").replaceChildren(...matches.map(entry));
    get("no-results").hidden = matches.length > 0;
}

search.oninput = showResults;
search.onkeydown = event => {
    if (event.key === "Enter") get("matches").querySelector("a")?.click();
};

async function loadDashboard() {
    try {
        const data = await window.CarLog.dashboard();
        for (const key of ["vehicles", "services", "month"]) get(key).textContent = data.counts[key];
        showActivity(data.activity);
        get("all").hidden = !data.counts.services;
        get("viewed").hidden = !data.recent.length;
        get("recent").replaceChildren(...data.recent.map(entry));
        vehicles = await window.CarLog.listVehicles();
        showResults();
    } catch (error) {
        console.error(error);
        get("error").hidden = false;
    }
}

window.addEventListener("pageshow", loadDashboard);
window.addEventListener("carlog:day-changed", loadDashboard);
