const fs = require("node:fs");
const path = require("node:path");
const png2icons = require("png2icons");

const root = path.join(__dirname, "..");
const outputDirectory = path.join(root, "assets", "icons");
const logo = fs.readFileSync(path.join(root, "assets", "logo.png"));

fs.mkdirSync(outputDirectory, { recursive: true });

const icons = [
    ["carlog.ico", png2icons.createICO(logo, png2icons.BICUBIC, 0, false, true)],
    ["carlog.icns", png2icons.createICNS(logo, png2icons.BICUBIC, 0)]
];

for (const [filename, icon] of icons) {
    if (!icon) throw new Error(`Could not create ${filename}`);
    fs.writeFileSync(path.join(outputDirectory, filename), icon);
}
