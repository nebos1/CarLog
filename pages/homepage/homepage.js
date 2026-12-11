if (window.lucide) {
    window.lucide.createIcons();
}

const signedInUser = document.getElementById("signed-in-user");
const logoutButton = document.getElementById("logout-button");
const startingPage = "../starting-point/starting-point.html";

async function updateSignedInUser() {
    const user = await window.CarLog.getCurrentUser();
    if (user) {
        signedInUser.textContent = `Signed in as: ${user.username}`;
        signedInUser.title = signedInUser.textContent;
    } else {
        window.location.replace(startingPage);
    }
}

window.addEventListener("pageshow", updateSignedInUser);

logoutButton.addEventListener("click", async () => {
    await window.CarLog.logout();
    window.location.replace(startingPage);
});