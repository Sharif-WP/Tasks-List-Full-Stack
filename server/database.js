const mysql = require('mysql2');

// Read DB config from environment variables with sensible defaults.
const DB_HOST = process.env.DB_HOST || 'localhost';
const DB_USER = process.env.DB_USER || 'root';
const DB_PASSWORD = process.env.DB_PASSWORD || '';
const DB_NAME = process.env.DB_NAME || 'task_manager';

// Create a MySQL connection. Adjust credentials via environment variables.
// Database wrapper that supports SQLite (default, zero-config) and MySQL (optional via env)
const path = require('path');
const fs = require('fs');

const DB_CLIENT = (process.env.DB_CLIENT || 'sqlite').toLowerCase();

if (DB_CLIENT === 'mysql' || DB_CLIENT === 'mariadb') {
    // Use MySQL
    const mysql = require('mysql2');
    const DB_HOST = process.env.DB_HOST || 'localhost';
    const DB_USER = process.env.DB_USER || 'root';
    const DB_PASSWORD = process.env.DB_PASSWORD || '';
    const DB_NAME = process.env.DB_NAME || 'task_manager';

    const db = mysql.createConnection({
        host: DB_HOST,
        user: DB_USER,
        password: DB_PASSWORD,
        database: DB_NAME,
    });

    db.connect((err) => {
        if (err) {
            console.error('Error connecting to MySQL:', err.message);
            console.error('Tip: set environment variables DB_HOST, DB_USER, DB_PASSWORD, DB_NAME to match your MySQL setup.');
        } else {
            console.log(`Connected to MySQL database \`${DB_NAME}\` at ${DB_HOST} as ${DB_USER}`);
        }
    });

    // Create the tasks table if it doesn't exist
    db.query(`
        CREATE TABLE IF NOT EXISTS tasks (
            id INT AUTO_INCREMENT PRIMARY KEY,
            title VARCHAR(255) NOT NULL,
            description TEXT,
            status ENUM('pending','completed') DEFAULT 'pending',
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );
    `, (err) => {
        if (err) {
            console.error('Error creating tasks table:', err.message);
        } else {
            console.log(`Tasks table setup successfully.`);
        }
    });

    // Export the mysql2 connection which has a compatible query(sql, params, cb) API
    module.exports = db;

} else {
    // Default: use SQLite (zero config)
    const sqlite3 = require('sqlite3').verbose();
    const dbFile = process.env.SQLITE_FILE || path.join(__dirname, '..', 'data', 'task_manager.sqlite');

    // Ensure data directory exists
    const dataDir = path.dirname(dbFile);
    if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });

    const sqlite = new sqlite3.Database(dbFile, (err) => {
        if (err) {
            console.error('Error opening SQLite database:', err.message);
        } else {
            console.log('Connected to SQLite database at', dbFile);
        }
    });

    // Initialize table if it doesn't exist
    const initSql = `
    CREATE TABLE IF NOT EXISTS tasks (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        title TEXT NOT NULL,
        description TEXT,
        status TEXT DEFAULT 'pending',
        created_at DATETIME DEFAULT (datetime('now'))
    );`;

    sqlite.run(initSql, (err) => {
        if (err) console.error('Error creating tasks table:', err.message);
    });

    // Provide a query(sql, params, cb) interface compatible with mysql2 used in server.js
    function query(sql, params, cb) {
        // Normalize params
        if (typeof params === 'function') {
            cb = params;
            params = [];
        }

        const sqlTrim = sql.trim().toUpperCase();
        if (sqlTrim.startsWith('SELECT')) {
            sqlite.all(sql, params, (err, rows) => {
                if (cb) cb(err, rows);
            });
        } else if (sqlTrim.startsWith('INSERT')) {
            sqlite.run(sql, params, function (err) {
                if (cb) cb(err, { insertId: this ? this.lastID : undefined, affectedRows: this ? this.changes : 0 });
            });
        } else {
            // UPDATE or DELETE or others
            sqlite.run(sql, params, function (err) {
                if (cb) cb(err, { affectedRows: this ? this.changes : 0 });
            });
        }
    }

        module.exports = { query };
    }
