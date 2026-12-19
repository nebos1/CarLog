// A type can have several PNG variants. The first is its default image.
// Keep the original file keys so existing vehicle records keep their pictures.
const vehicleGroups = {
    Cars: {
        "Hatchback": ["hatchback"],
        "Sedan": ["sedan"],
        "Wagon": ["wagon"],
        "City car": ["city-car", "microcar"],
        "Limousine": ["limousine"],
        "Crossover": ["crossover"],
        "SUV": ["suv"],
        "Off-roader": ["long-offroader", "short-offroader", "open-offroader"],
        "Minivan": ["mpv"],
        "Coupe": ["coupe", "sports-car"],
        "Convertible": ["convertible"],
        "Supercar": ["supercar"],
        "Muscle car": ["muscle-car"],
        "Pickup": ["double-cab", "single-cab"],
        "Van": ["van"]
    },
    Vans: {
        "Small van": ["cargo-van"],
        "Passenger van": ["passenger-van"],
        "Cargo van": ["panel-van"],
        "Motorhome": ["motorhome"]
    },
    Buses: {
        "Minibus": ["minibus"],
        "Bus": ["bus"]
    },
    Trucks: {
        "Light truck": ["light-truck"],
        "Heavy truck": ["heavy-truck"],
        "Tow truck": ["tow-truck"],
        "Tanker": ["tanker"],
        "Semi-truck": ["tractor-unit"],
        "Semi-trailer": ["semi-trailer"]
    },
    Tractors: {
        "Farm tractor": ["farm-tractor"]
    }
};

const silhouetteFolder = new URL("../../assets/img/", document.currentScript.src);
const vehicleTypes = new Map();

for (const [group, types] of Object.entries(vehicleGroups)) {
    for (const [label, images] of Object.entries(types)) {
        for (const image of images) {
            vehicleTypes.set(image, { group, label, type: images[0] });
        }
    }
}

// dropdown menu for vehicle type selection
function fillVehicleTypes(select, includeGroups = false) {
    for (const [group, types] of Object.entries(vehicleGroups)) {
        const section = document.createElement("optgroup");
        section.label = t(group);
        if (includeGroups) {
            const all = new Option(t("All " + group.toLowerCase()), group);
            all.className = "group-option";
            section.append(all);
        }
        for (const [label, images] of Object.entries(types)) {
            section.append(new Option(t(label), images[0]));
        }
        select.append(section);
    }
}

function showSilhouette(image, key) {
    const info = vehicleTypes.get(key);
    let fileName;

    if (info) {
        fileName = key + ".png";
    } else {
        fileName = "sedan.png";
    }

    const imageURL = new URL(fileName, silhouetteFolder);   
    image.src = imageURL.href;
    image.alt = t(info?.label || "Vehicle");
    image.title = image.alt;
}
