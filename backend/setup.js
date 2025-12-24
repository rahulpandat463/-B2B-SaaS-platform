const Database = require('better-sqlite3');
const fs = require('fs');
const path = require('path');

// Path to database and schema
const dbPath = path.join(__dirname, 'database.db');
const schemaPath = path.join(__dirname, 'schema_sqlite.sql');

// Create database instance
const db = new Database(dbPath);

// Read schema file
const schema = fs.readFileSync(schemaPath, 'utf8');

// Execute the entire schema
try {
  db.exec(schema);
  console.log('Database setup complete.');
} catch (err) {
  console.error('Error executing schema:', err.message);
}

db.close();
