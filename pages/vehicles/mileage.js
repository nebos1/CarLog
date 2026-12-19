function hasDiscrepancy(status) {
    return status === "Rolled back" || status === "Odometer replaced";
}

function mileageText(value, unit = "km", original = false) {
    if (value == null) return t("Unknown");
    let digits = 6;
    if (!original && unit !== "h" && unit !== prefs.distance) {
        value = unit === "km" ? value / 1.609344 : value * 1.609344;
        unit = prefs.distance;
        digits = 2;
    }
    const label = bulgarian ? { km: "км", mi: "ми", h: "ч" }[unit] : unit;
    return value.toLocaleString(bulgarian ? "bg-BG" : "en-GB", { maximumFractionDigits: digits }) + "\u00a0" + label;
}

function actualText(info, original = false) {
    if (info.actual == null) return t("Actual unknown");
    const label = info.estimated ? t("Estimated") : t("Actual");
    return label + " " + mileageText(info.actual, info.unit, original);
}

function differenceText(odometer, actual, estimated, unit = "km", original = false) {
    if (actual == null || odometer == null) return "—";
    const difference = Number((actual - odometer).toFixed(6));
    const prefix = estimated ? "≈ " : "";
    const sign = difference > 0 ? "+" : "";
    return prefix + sign + mileageText(difference, unit, original);
}
