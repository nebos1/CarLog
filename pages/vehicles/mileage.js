function hasDiscrepancy(status) {
    return status === "Rolled back" || status === "Odometer replaced";
}

function mileageText(value, unit = "km") {
    if (value == null) return "Unknown";
    return value.toLocaleString("en-GB", { maximumFractionDigits: 6 }) + " " + unit;
}

function actualText(info) {
    if (info.actual == null) return "Actual unknown";
    const label = info.estimated ? "Estimated " : "Actual ";
    return label + mileageText(info.actual, info.unit);
}

function differenceText(odometer, actual, estimated, unit = "km") {
    if (actual == null || odometer == null) return "—";
    const difference = Number((actual - odometer).toFixed(6));
    const prefix = estimated ? "≈ " : "";
    const sign = difference > 0 ? "+" : "";
    return prefix + sign + mileageText(difference, unit);
}
