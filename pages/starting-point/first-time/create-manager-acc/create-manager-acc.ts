interface ManagerAccount {
    firstName: string;
    secondName?: string; // optional
    lastName: string;
    username: string;
    password: string;
    photo?: File; // optional
    phone: string;
    createdAt: Date;
}

function formatManagerDate(date: Date): string {
    const day = String(date.getDate()).padStart(2, "0");
    const month = String(date.getMonth() + 1).padStart(2, "0");

    return `${day}-${month}-${date.getFullYear()}`;
}

const managerForm = document.getElementById("manager-form") as HTMLFormElement;
const managerCreatedAtInput = document.getElementById("createdAt") as HTMLInputElement;
managerCreatedAtInput.value = formatManagerDate(new Date());

managerForm.addEventListener("submit", (event) => {
    event.preventDefault();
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

    const nameRegex = /^[A-Za-zА-Яа-я]+$/;
    const phoneRegex = /^\+?[0-9]{7,15}$/;
    const usernameRegex = /^[a-zA-Z0-9]{3,}$/;

    function showFieldError(field: string, message: string): void {
        document.getElementById(field)!.textContent = message;
        hasErrors = true;
    }

    if (!firstNameInput) {
        showFieldError("firstName-error", "Enter your first name.");
    } else if (!nameRegex.test(firstNameInput)) {
        showFieldError("firstName-error", "Only Bulgarian and English letters are allowed.");
    }
    if (secondNameInput && !nameRegex.test(secondNameInput)) {
        showFieldError("secondName-error", "Only Bulgarian and English letters are allowed.");
    }
    if (!lastNameInput) {
        showFieldError("lastName-error", "Enter your family name.");
    } else if (!nameRegex.test(lastNameInput)) {
        showFieldError("lastName-error", "Only Bulgarian and English letters are allowed.");
    }
    if (!usernameInput) {
        showFieldError("username-error", "Enter your username.");
    } else if (!usernameRegex.test(usernameInput)) {
        showFieldError("username-error", "Username must be at least 3 characters and contain only letters and digits.");
    }
    if (passwordInput.length < 8) {
        showFieldError("password-error", "Password must be at least 8 characters long.");
    }
    if (passwordInput !== confirmPasswordInput) {
        showFieldError("confirmPassword-error", "Passwords do not match.");
    }
    if (photo && !photo.type.startsWith("image/")) {
        showFieldError("photo-error", "Choose an image file.");
    }
    if (!phoneInput) {
        showFieldError("phone-error", "Phone is required.");
    } else if (!phoneRegex.test(phoneInput)) {
        showFieldError("phone-error", "Invalid phone number.");
    }

    if (hasErrors) return;

    const ManagerAccountOBJ: ManagerAccount = {
        firstName: firstNameInput,
        secondName: secondNameInput,
        lastName: lastNameInput,
        username: usernameInput,
        password: passwordInput,
        photo: photo,
        phone: phoneInput,
        createdAt: new Date()
    };

    if (secondNameInput) ManagerAccountOBJ.secondName = secondNameInput;
    if (photo) ManagerAccountOBJ.photo = photo;

    void ManagerAccountOBJ;
});