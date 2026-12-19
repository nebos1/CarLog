const sidebar = document.querySelector(".sidebar");

sidebar.innerHTML = `
    <nav>
        <a class="nav-item" href="../homepage/homepage.html" title="Dashboard">
            <i data-lucide="layout-dashboard"></i>
            <span>Dashboard</span>
        </a>
        <a class="nav-item" href="../vehicles/vehicles.html" title="Vehicles">
            <i data-lucide="car-front"></i>
            <span>Vehicles</span>
        </a>
        <a class="nav-item" href="../vehicles/edit-vehicle.html?mode=add" title="Add vehicle">
            <i data-lucide="plus"></i>
            <span>Add vehicle</span>
        </a>
        <a class="nav-item" href="../history/history.html" title="Service history">
            <i data-lucide="history"></i>
            <span>Service history</span>
        </a>
        <a class="nav-item" href="../reminders/reminders.html" title="Reminders">
            <i data-lucide="bell"></i>
            <span>Reminders</span>
            <strong id="due-count" hidden></strong>
        </a>
    </nav>
    <a class="nav-item" href="../settings/settings.html" title="Settings">
        <i data-lucide="settings"></i>
        <span>Settings</span>
    </a>
`;

const vehiclePage = location.pathname.endsWith("/vehicle-details.html") ||
    location.pathname.endsWith("/add-service.html") ||
    (location.pathname.endsWith("/edit-vehicle.html") && !location.search.includes("mode=add"));
for (const link of sidebar.querySelectorAll("a")) {
    if (link.href === location.href || (vehiclePage && link.title === "Vehicles") ||
        (location.pathname.endsWith("/reminders.html") && link.title === "Reminders")) {
        link.classList.add("current-page");
        link.setAttribute("aria-current", "page");
    }
}

translatePage();

function showDueCount(reminders) {
    const count = reminders.filter(item => item.due && !item.done).length;
    const badge = document.getElementById("due-count");
    badge.hidden = count === 0;
    badge.textContent = count;
}
