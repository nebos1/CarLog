const { getDatabase } = require("../../database.js");

function checkManagerExist() {
    const result = getDatabase().prepare(`
        SELECT COUNT(*) AS count
        FROM accounts
        WHERE role = ?
    `).get("manager");

    return result.count;
}

module.exports = { checkManagerExist };