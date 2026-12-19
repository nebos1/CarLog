const reminderPopupMarkup = `
    <dialog id="reminder-popup" aria-labelledby="popup-heading" aria-describedby="popup-title popup-vehicle popup-date">
        <div class="popup-heading">
            <h2 id="popup-heading"><i data-lucide="bell"></i>Reminder</h2>
            <span id="popup-count" class="muted"></span>
        </div>
        <div class="popup-info" aria-live="polite">
            <strong id="popup-title"></strong>
            <p id="popup-vehicle"></p>
            <div id="popup-date"><i data-lucide="calendar-days"></i><span></span></div>
        </div>
        <p id="popup-error" role="alert" hidden>Could not turn off this alert. Please try again.</p>
        <div class="popup-actions">
            <button id="popup-open"><span>Go to reminder</span><i data-lucide="arrow-up-right"></i></button>
            <button id="popup-mute">Don't show again</button>
            <button id="popup-ok" autofocus>OK</button>
        </div>
    </dialog>
`;

document.body.insertAdjacentHTML("beforeend", reminderPopupMarkup);
const reminderPopup = document.getElementById("reminder-popup");
const reminderSeenInMemory = new Set();
let reminderQueue = [];
let currentReminder = 0;
let observedDay = localDateKey();

translatePage(reminderPopup);

function localDateKey(date = new Date()) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
}

function reminderKey(item) {
    return `reminder-${item.id}-${item.due_date}`;
}

function reminderWasSeen(key) {
    try {
        return sessionStorage.getItem(key) === observedDay;
    } catch {
        return reminderSeenInMemory.has(key);
    }
}

function markReminderSeen(item) {
    const key = reminderKey(item);
    reminderSeenInMemory.add(key);
    try {
        sessionStorage.setItem(key, observedDay);
    } catch {
        // Keep the acknowledgement for this page if storage is unavailable.
    }
}

function renderReminder() {
    const item = reminderQueue[currentReminder];
    if (!item) {
        reminderPopup.close();
        reminderQueue = [];
        currentReminder = 0;
        return;
    }

    document.getElementById("popup-count").textContent = reminderQueue.length > 1
        ? `${currentReminder + 1}${bulgarian ? " от " : " of "}${reminderQueue.length}` : "";
    document.getElementById("popup-title").textContent = item.title;
    document.getElementById("popup-vehicle").textContent =
        `${item.make} ${item.model} · ${item.registration_plate || t("No plate")}`;
    const status = item.due_date === item.today ? t("Today") : t("Overdue");
    document.getElementById("popup-date").querySelector("span").textContent =
        `${status} · ${formatDate(item.due_date)}`;
    document.getElementById("popup-error").hidden = true;

    if (!reminderPopup.open) {
        reminderPopup.showModal();
        document.getElementById("popup-ok").focus();
    }
    document.getElementById("popup-title").scrollTop = 0;
}

function enqueueDueReminders(reminders) {
    const dueReminders = reminders
        .filter(item => !item.done && item.popup_enabled && item.due_date &&
            item.due_date <= item.today && !reminderWasSeen(reminderKey(item)))
        .sort((a, b) => a.due_date.localeCompare(b.due_date) || a.id - b.id);

    const pending = reminderQueue.slice(currentReminder);
    if (JSON.stringify(pending) === JSON.stringify(dueReminders)) return;
    reminderQueue = reminderQueue.slice(0, currentReminder).concat(dueReminders);
    renderReminder();
}

async function refreshReminders(showDuePopups = false) {
    const reminders = await window.CarLog.reminders();
    showDueCount(reminders);
    if (showDuePopups) enqueueDueReminders(reminders);
}

function acknowledgeCurrentReminder() {
    const item = reminderQueue[currentReminder];
    if (!item) return;
    markReminderSeen(item);
    currentReminder++;
    renderReminder();
}

document.getElementById("popup-ok").addEventListener("click", acknowledgeCurrentReminder);
reminderPopup.addEventListener("cancel", event => {
    event.preventDefault();
    if (!document.getElementById("popup-ok").disabled) acknowledgeCurrentReminder();
});

let hasFormEdits = false;
document.addEventListener("input", event => {
    if (event.target.closest("form")) hasFormEdits = true;
});

document.getElementById("popup-open").addEventListener("click", () => {
    const item = reminderQueue[currentReminder];
    if (!item) return;
    if (hasFormEdits && document.querySelector("#edit-form, #service-form, #editor[open]")) {
        const leave = bulgarian ? "Незапазените промени ще се загубят. Отвори напомнянето?"
            : "Unsaved changes will be lost. Open the reminder?";
        if (!confirm(leave)) return;
    }
    markReminderSeen(item);
    location.href = `../reminders/reminders.html?reminder=${item.id}`;
});

document.getElementById("popup-mute").addEventListener("click", async () => {
    const buttons = reminderPopup.querySelectorAll("button");
    for (const button of buttons) button.disabled = true;
    try {
        const item = reminderQueue[currentReminder];
        if (!item || !await window.CarLog.setReminder(item.id, "mute")) throw new Error();
        acknowledgeCurrentReminder();
    } catch {
        document.getElementById("popup-error").hidden = false;
    } finally {
        for (const button of buttons) button.disabled = false;
    }
});

let checkingDayChange = false;

async function checkDayChange() {
    const today = localDateKey();
    if (today === observedDay || checkingDayChange) return;

    checkingDayChange = true;
    try {
        const reminders = await window.CarLog.reminders();
        observedDay = today;
        reminderSeenInMemory.clear();
        reminderQueue = [];
        currentReminder = 0;
        showDueCount(reminders);
        enqueueDueReminders(reminders);
        if (!reminderQueue.length) reminderPopup.close();
        window.dispatchEvent(new Event("carlog:day-changed"));
    } catch (error) {
        console.error("Could not refresh reminders:", error);
    } finally {
        checkingDayChange = false;
    }
}

const isDashboard = location.pathname.endsWith("/homepage.html");
refreshReminders(isDashboard).catch(error => console.error("Could not load reminders:", error));
setInterval(() => {
    if (localDateKey() !== observedDay) return checkDayChange();
    refreshReminders(isDashboard).catch(error => console.error("Could not refresh reminders:", error));
}, 60000);

function scheduleMidnightCheck() {
    const now = new Date();
    const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
    setTimeout(() => {
        checkDayChange();
        scheduleMidnightCheck();
    }, midnight.getTime() - now.getTime() + 50);
}

scheduleMidnightCheck();
window.addEventListener("focus", checkDayChange);
document.addEventListener("visibilitychange", () => {
    if (!document.hidden) checkDayChange();
});
