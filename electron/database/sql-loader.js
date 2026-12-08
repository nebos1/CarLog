// reads all sql files and returns their content as string
const { app, BrowserWindow, ipcMain } = require('electron');
const fs = require('fs').promises;
const path = require('path');

// read check-manager-exist.sql file
async function loadCheckManagerExistSQL() {
    const fullPath = path.join(__dirname, 'check-manager-exist.sql');
    try {
        const sqlContent = await fs.readFile(fullPath, 'utf-8');
        return sqlContent;
    }
    catch (error) {
        console.error(`Error reading SQL file at ${fullPath}:`, error);
        throw error;
    }
}