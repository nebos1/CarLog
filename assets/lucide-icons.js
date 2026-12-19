// Lucide Lab icon, included locally for offline use.
// https://lucide.dev/icons/lab/gearbox
const Gearbox = [
    ["path", { d: "M5 4v16" }],
    ["path", { d: "M12 4v16" }],
    ["path", { d: "M19 4v8H5" }]
];

lucide.createIcons({
    icons: { ...lucide.icons, Gearbox },
    inTemplates: true
});
