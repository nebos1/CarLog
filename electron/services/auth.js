const { randomBytes, scrypt, timingSafeEqual } = require("node:crypto");
const { promisify } = require("node:util");
const { checkManagerExist, insertAccount, findAccount } = require("../database/auth/accounts.js");
const { nativeImage } = require("electron");


const hashPassword = promisify(scrypt);
const validName = /^[A-Za-zА-Яа-я]+$/;

async function createAccount(account) {
    if(!account || account.role !== "manager" && account.role !== "worker") {
        return {
            success: false,
            message: "Invalid account type!"
        };
    }

    if(
        typeof account.firstName !== "string" || !validName.test(account.firstName.trim()) ||
        typeof account.lastName !== "string" || !validName.test(account.lastName.trim())
    ) {
        return {
            success: false,
            message: "Check the account names!"
        }
    }

    if (account.secondName != null) {
        if (typeof account.secondName !== "string") {
            return { 
                success: false, 
                message: "Check the account names!" 
            };
        }

        const secondName = account.secondName.trim();

        if (secondName !== "" && !validName.test(secondName)) {
            return { 
                success: false, 
                message: "Check the account names!" 
            };
        }
    }

    if(
        typeof account.username !== "string" || !/^[a-zA-Z0-9]{3,}$/.test(account.username.trim()) ||
        typeof account.phone !== "string" || !/^\+?[0-9]{7,15}$/.test(account.phone.trim()) ||
        typeof account.password !== "string" || account.password.length < 6 ||
        account.position != null && typeof account.position !== "string"
    ) {
        return { 
            success: false, 
            message: "Check the account fields." 
        };
    }

    try {
        if(account.role === "manager" && checkManagerExist() > 0) {
            return {
                success: false,
                message: "A manager account already exists!"
            };
        }
        let photo = null;
        if (account.photo != null) {
            if (!(account.photo instanceof ArrayBuffer) || !account.photo.byteLength ||
                account.photo.byteLength > 5 * 1024 * 1024) {
                return { success: false, message: "Choose a PNG or JPEG up to 5 MB." };
            }
            photo = Buffer.from(account.photo);
            const png = photo.subarray(0, 8).toString("hex") === "89504e470d0a1a0a";
            const jpeg = photo.subarray(0, 3).toString("hex") === "ffd8ff";
            if ((!png && !jpeg) || nativeImage.createFromBuffer(photo).isEmpty()) {
                return { success: false, message: "Invalid photo. Choose a PNG or JPEG." };
            }
        }
        const salt = randomBytes(16).toString("hex");
        const hash = await hashPassword(account.password, salt, 64);
        const result = insertAccount(account, hash.toString("hex"), salt, photo);
        
        if(result.changes === 0) {
            return {
                success: false,
                message: "A manager account already exists!"
            };
        }

        return {
            success: true,
            message: "Account created successfully!"
        };
    } catch(error) {
        if(error.errcode === 2067 && error.message.includes("accounts.username")) {
            return {
                success: false,
                message: "Username already taken!"
            };
        }
        return {
            success: false,
            message: "Error, could not save the account!"
        };
    }
}

async function login(credentials) {
    const invalid = { 
            success: false,
            message: "Invalid username or password for this login." 
        };

    if (!credentials || typeof credentials.username !== "string" || typeof credentials.password !== "string" || (credentials.role !== "worker" && credentials.role !== "manager")) return invalid;

    const account = findAccount(credentials.username.trim());

    if (!account || account.role !== credentials.role) return invalid;
    
    const expected = Buffer.from(account.password_hash, "hex");
    const actual = await hashPassword(credentials.password, account.password_salt, 64);
    
    if (expected.length !== actual.length || !timingSafeEqual(expected, actual)) return invalid;
    return {
        success: true,
        user: { 
            id: account.id, 
            username: account.username, 
            role: account.role,
            firstName: account.first_name, 
            lastName: account.last_name 
        }
    };
}

module.exports = { createAccount, login };  