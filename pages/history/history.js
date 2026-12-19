const get = id => document.getElementById(id);
const query = get("query");
const from = get("from");
const to = get("to");
const sort = get("sort");
let visits = [];
let limit = 50;

function render() {
    const term = query.value.toLowerCase().replace(/\s/g, "");
    const results = visits.filter(visit => {
        if (from.value && visit.visit_date < from.value) return false;
        if (to.value && visit.visit_date > to.value) return false;
        if (!term) return true;
        const values = [visit.make + visit.model, visit.registration_plate, visit.vin, visit.summary,
            visit.complaint, visit.work_done, visit.parts, visit.items, formatDate(visit.visit_date)];
        return values.some(value => value?.toLowerCase().replace(/\s/g, "").includes(term));
    });
    if (sort.value === "asc") results.reverse();
    get("count").textContent = results.length;
    get("empty").hidden = results.length > 0;
    get("more").hidden = results.length <= limit;
    get("visits").replaceChildren(...results.slice(0, limit).map(entry));
}

function resetLimit() {
    limit = 50;
    render();
}

for (const field of [query, from, to, sort]) field.oninput = resetLimit;
for (const field of [from, to]) {
    field.onclick = () => field.showPicker();
    showDateField(field);
}
get("reset").onclick = () => {
    query.value = from.value = to.value = "";
    sort.value = "desc";
    from.dispatchEvent(new Event("input"));
    to.dispatchEvent(new Event("input"));
};
get("more").onclick = () => {
    limit += 50;
    render();
};

window.onpageshow = async () => {
    try {
        visits = await window.CarLog.history();
        render();
    } catch {
        get("empty").hidden = false;
        get("empty").textContent = t("Could not load service history.");
    }
};
