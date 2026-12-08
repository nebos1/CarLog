const { getDatabase } = require("../database");
const { randomBytes, scrypt, timingSafeEqual } = require("node:crypto");
const { promisify } = require("node:util");
const { checkManagerExist } = require("../database/auth/accounts.js");

async function createAccount(account) {
    if(account.role === "manager" && checkManagerExist() >= 1) {
        return {
            success: false,
            message: "A manager account already exists!"
        };
    }

    // Hash the password, then insert the account here.

}