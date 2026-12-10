function formatWorkerDate(date: Date): string {
    const day = String(date.getDate()).padStart(2, "0");
    const month = String(date.getMonth() + 1).padStart(2, "0");

    return `${day}-${month}-${date.getFullYear()}`;
}

const workerForm = document.getElementById("worker-form") as HTMLFormElement;
const workerCreatedAtInput = document.getElementById("createdAt") as HTMLInputElement;
workerCreatedAtInput.value = formatWorkerDate(new Date());

const workerError = document.getElementById("error-msg") as HTMLElement;
const workerSuccess = document.querySelector(".signup-success") as HTMLDialogElement;
workerSuccess.addEventListener("close", () => {
    window.location.replace("../../starting-point.html");
});

workerForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const submit = workerForm.querySelector(".form-submit") as HTMLButtonElement;
    if (submit.disabled) return;
    workerError.textContent = "";
    let hasErrors = false;
    document.querySelectorAll(".field-error").forEach((element) => {
        element.textContent = "";
    });

    const firstNameInput = (document.getElementById("firstName") as HTMLInputElement).value.trim();
    const secondNameInput = (document.getElementById("secondName") as HTMLInputElement).value.trim();
    const lastNameInput = (document.getElementById("lastName") as HTMLInputElement).value.trim();
    const usernameInput = (document.getElementById("username") as HTMLInputElement).value.trim();
    const passwordInput = (document.getElementById("password") as HTMLInputElement).value;
    const confirmPasswordInput = (document.getElementById("confirmPassword") as HTMLInputElement).value;
    const photoInput = document.getElementById("photo") as HTMLInputElement;
    const photo = photoInput.files?.[0];
    const phoneInput = (document.getElementById("phone") as HTMLInputElement).value.trim();
    const positionInput = (document.getElementById("position") as HTMLInputElement).value.trim();

    function showFieldError(fieldClass: string, message: string): void {
        document.getElementsByClassName(fieldClass)[0].textContent = message;
        hasErrors = true;
    }

    if (!firstNameInput) {
        showFieldError("firstName-error", "Enter your first name.");
    } else if (!AuthValidation.name(firstNameInput)) {
        showFieldError("firstName-error", "Only Bulgarian and English letters are allowed.");
    }
    if (secondNameInput && !AuthValidation.name(secondNameInput)) {
        showFieldError("secondName-error", "Only Bulgarian and English letters are allowed.");
    }
    if (!lastNameInput) {
        showFieldError("lastName-error", "Enter your family name.");
    } else if (!AuthValidation.name(lastNameInput)) {
        showFieldError("lastName-error", "Only Bulgarian and English letters are allowed.");
    }
    if (!usernameInput) {
        showFieldError("username-error", "Enter your username.");
    } else if (!AuthValidation.username(usernameInput)) {
        showFieldError("username-error", "Username must be at least 3 characters and contain only letters and digits.");
    }
    if (!AuthValidation.password(passwordInput)) {
        showFieldError("password-error", "Password must be at least 6 characters long.");
    }
    if (!AuthValidation.confirmPassword(passwordInput, confirmPasswordInput)) {
        showFieldError("confirmPassword-error", "Passwords do not match.");
    }
    if (!AuthValidation.photo(photo)) {
        showFieldError("photo-error", "Choose a PNG or JPEG up to 5 MB.");
    }
    if (!phoneInput) {
        showFieldError("phone-error", "Phone is required.");
    } else if (!AuthValidation.phone(phoneInput)) {
        showFieldError("phone-error", "Invalid phone number.");
    }

    if (hasErrors) return;

    const workerAccount: SignupRequest = {
        role: "worker",
        firstName: firstNameInput,
        secondName: secondNameInput,
        lastName: lastNameInput,
        username: usernameInput,
        password: passwordInput,
        phone: phoneInput,
        createdAt: new Date(),
        position: positionInput
    };

    submit.disabled = true;
    try {
        if (photo) workerAccount.photo = await photo.arrayBuffer();
        const result = await window.CarLog.signup(workerAccount);
        if (result.success) {
            workerSuccess.showModal();
        } else {
            workerError.textContent = result.message;
        }
    } catch (error) {
        workerError.textContent = "An error occurred while creating the worker account!";
    } finally {
        submit.disabled = workerSuccess.open;
    }

});