namespace AuthValidation {
    const nameRegex = /^[A-Za-zА-Яа-я]+$/;
    const usernameRegex = /^[a-zA-Z0-9]{3,}$/;
    const phoneRegex = /^\+?[0-9]{7,15}$/;

    export function name(value: string): boolean {
        return nameRegex.test(value.trim());
    }

    export function username(value: string): boolean {
        return usernameRegex.test(value.trim());
    }

    export function phone(value: string): boolean {
        return phoneRegex.test(value.trim());
    }

    export function password(value: string): boolean {
        return value.length >= 6;
    }

    export function confirmPassword(password: string, confirmPassword: string): boolean {
        return password === confirmPassword;
    }

    export function photo(file?: File): boolean {
        if (!file) return true;

        return (file.type === "image/png" || file.type === "image/jpeg") && file.size <= 5 * 1024 * 1024;
    }

    export function required(value: string): boolean {
        return value.trim().length > 0;
    }
}