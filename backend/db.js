const Database = require('better-sqlite3');
const path = require('path');
const fs = require('fs');

// Create database file path
const dbPath = path.join(__dirname, 'database.db');

// Create database instance
const db = new Database(dbPath);

// Enable WAL mode for better performance
db.pragma('journal_mode = WAL');

// Test database connection
console.log('Connected to SQLite database');

// Export the database instance
module.exports = db;
