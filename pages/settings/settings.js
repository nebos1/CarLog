const get = id => document.getElementById(id);
const api = window.CarLog;
const file = get("file");
const drop = get("drop");
get("shortcut").hidden = !prefs.windows;
get("shortcut").ondragstart = event => {
    event.preventDefault();
    api.dragShortcut().catch(() => message("Could not create the shortcut.", true));
};

function message(text, error = false) {
    get("message").hidden = !text;
    get("message").textContent = t(text);
    get("message").classList.toggle("error", error);
}

async function refresh() {
    const info = await api.backupInfo();
    const rate = info.rate || exchangeRate;
    get("exchange-rate").textContent = (info.rate ? t("ECB rate") : t("Fallback rate")) + " · " +
        formatDate(rate.date) + " · 1 EUR = " + rate.usd.toFixed(4) + " USD";
    const date = new Date(info.last);
    const time = date.toTimeString().slice(0, 5);
    get("last").textContent = info.last ? formatDate(date) + " · " + time : t("Never");
    get("path").textContent = info.folder;
    get("failure").hidden = !info.failed;
}

for (const format of prefs.formats) {
    get("date_format").add(new Option(format + "  ·  " + formatDate("2026-03-19", format), format));
}

for (const select of document.querySelectorAll("select")) {
    select.value = prefs[select.id];
    select.onchange = async () => {
        select.disabled = true;
        try {
            if (!await api.changeSetting(select.id, select.value)) throw new Error();
            if (select.id === "language" || select.id === "date_format") {
                location.reload();
                return;
            }
            if (select.id === "theme") document.documentElement.dataset.theme = select.value;
            prefs[select.id] = select.value;
            message("");
            await refresh();
        } catch {
            select.value = prefs[select.id];
            message("Could not save this setting.", true);
        } finally {
            select.disabled = false;
        }
    };
}

get("export").onclick = async () => {
    get("export").disabled = true;
    try {
        if (await api.exportBackup()) {
            message("Backup exported.");
            await refresh();
        }
    } catch {
        message("Could not export the backup. Choose another location.", true);
    } finally {
        get("export").disabled = false;
    }
};

get("folder").onclick = async () => {
    if (await api.showBackup()) message("Could not open the folder.", true);
};

async function restore(files) {
    if (!files.length || get("choose").disabled) return;
    get("choose").disabled = true;
    try {
        message("");
        if (files.length !== 1 || !files[0].name.toLowerCase().endsWith(".db")) throw new Error();
        if (await api.restoreBackup(files[0])) {
            sessionStorage.setItem("restored", "yes");
            location.reload();
        }
    } catch {
        message("Could not restore. Choose a valid CarLog backup. Your data is unchanged.", true);
    } finally {
        file.value = "";
        get("choose").disabled = false;
    }
}

get("choose").onclick = () => file.click();
file.onchange = () => restore(file.files);
document.ondragover = event => {
    event.preventDefault();
    drop.classList.add("dragging");
};
document.ondragleave = event => {
    if (!event.relatedTarget) drop.classList.remove("dragging");
};
document.ondrop = event => {
    event.preventDefault();
    drop.classList.remove("dragging");
    restore(event.dataTransfer.files);
};

if (sessionStorage.getItem("restored")) {
    sessionStorage.removeItem("restored");
    message("Backup restored.");
}
refresh();
setInterval(refresh, 60000);
