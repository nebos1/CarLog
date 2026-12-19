function entry(vehicle) {
    const row = get("row").content.firstElementChild.cloneNode(true);
    row.href = "../vehicles/vehicle-details.html?id=" + vehicle.id;
    showSilhouette(row.querySelector("img"), vehicle.silhouette);
    const name = vehicle.make + " " + vehicle.model;
    row.querySelector("strong").textContent = name;
    row.querySelector(".plate").textContent = vehicle.registration_plate || t("No plate");
    row.title = name + " · " + (vehicle.registration_plate || "");
    if (vehicle.report) {
        row.href += "&visit=" + vehicle.report;
        const day = row.querySelector("time");
        day.dateTime = vehicle.visit_date;
        day.textContent = formatDate(vehicle.visit_date);
    } else {
        row.querySelector("time").remove();
    }
    return row;
}
