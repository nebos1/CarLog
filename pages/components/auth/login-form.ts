const loginForm = document.querySelector(".login-form") as HTMLFormElement;

loginForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const username = (document.getElementById("username") as HTMLInputElement).value.trim();
    const password = (document.getElementById("password") as HTMLInputElement).value;
    const error = loginForm.querySelector(".password-error") as HTMLElement;
    error.textContent = "";
    
    if (!username || !password) {
        error.textContent = "Enter your username and password.";
        return;
    }
    const role = loginForm.id === "manager-login-form" ? "manager" : "worker";
    try {
        const result = await window.CarLog.login({ username, password, role });
        if (result.success) {
            window.location.replace("../../homepage/homepage.html");
        } else {
            error.textContent = result.message;
        }
    } catch {
        error.textContent = "Could not reach the account service.";
    }
});
