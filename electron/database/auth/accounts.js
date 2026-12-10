const { getDatabase } = require("../../database.js");

function checkManagerExist() {
    const result = getDatabase().prepare(`
        SELECT COUNT(*) AS count
        FROM accounts
        WHERE role = ?
    `).get("manager");

    return result.count;
}

// writing acc to SQLite
function insertAccount(account, passwordHash, passwordSalt, photo) {
    const db = getDatabase();

    const statements = db.prepare(`
        INSERT INTO accounts (
            first_name, 
            second_name,
            last_name,
            username,
            password_hash,
            password_salt,
            phone,
            role,
            position,
            photo
        )
        VALUES (
            ?,
            ?,
            ?,
            ?,
            ?,
            ?,
            ?,
            ?,
            ?,
            ?
        )
        ON CONFLICT(role) WHERE role = 'manager' DO NOTHING
    `);
    return statements.run(
        account.firstName.trim(),
        account.secondName?.trim() || null,
        account.lastName.trim(),
        account.username.trim(),
        passwordHash,
        passwordSalt,
        account.phone.trim(),
        account.role,
        account.role == "worker" ? account.position?.trim() || null : null,
        photo,
    );
}

function findAccount(username) {
    return getDatabase().prepare(`
        SELECT id, first_name, last_name, username, role, password_hash, password_salt
        FROM accounts WHERE username = ?
    `).get(username);
}

module.exports = { checkManagerExist, insertAccount, findAccount };