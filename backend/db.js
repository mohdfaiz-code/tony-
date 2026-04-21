import sqlite3 from 'sqlite3';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Ensure we connect to a local sqlite database file
const dbPath = path.resolve(__dirname, 'database.sqlite');
const db = new sqlite3.Database(dbPath, (err) => {
  if (err) {
    console.error('Error opening database: ' + err.message);
  } else {
    console.log('Connected to the SQLite database.');
    initializeDatabase();
  }
});

// Run raw SQL wrapper
export const runQuery = (sql, params = []) => {
  return new Promise((resolve, reject) => {
    db.run(sql, params, function (err) {
      if (err) {
        console.error('db.run error', err);
        return reject(err);
      }
      resolve(this);
    });
  });
};

// All/Get raw SQL wrapper
export const getQuery = (sql, params = []) => {
  return new Promise((resolve, reject) => {
    db.all(sql, params, (err, rows) => {
      if (err) {
        console.error('db.all error', err);
        return reject(err);
      }
      resolve(rows);
    });
  });
};

const initializeDatabase = async () => {
  try {
    // 1. Appointments
    await runQuery(`
      CREATE TABLE IF NOT EXISTS Appointments (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        phoneNo TEXT NOT NULL,
        email TEXT,
        pinCode TEXT,
        address TEXT,
        purpose TEXT NOT NULL,
        status TEXT DEFAULT 'Pending' CHECK (status IN ('Pending', 'Approved', 'Rejected')),
        createdAt DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // 2. AdvanceAppointments
    await runQuery(`
      CREATE TABLE IF NOT EXISTS AdvanceAppointments (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT,
        city TEXT,
        phoneNo TEXT,
        email TEXT,
        address TEXT,
        purpose TEXT,
        details TEXT,
        status TEXT DEFAULT 'Pending' CHECK (status IN ('Pending', 'Approved', 'Rejected')),
        createdAt DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // 3. ComplaintFeedbacks
    await runQuery(`
      CREATE TABLE IF NOT EXISTS ComplaintFeedbacks (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        complaintNumber TEXT NOT NULL,
        name TEXT NOT NULL,
        phoneNumber TEXT NOT NULL,
        policeStation TEXT NOT NULL,
        feedbacktext TEXT NOT NULL,
        rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
        createdAt DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // 4. OtherFeedbacks
    await runQuery(`
      CREATE TABLE IF NOT EXISTS OtherFeedbacks (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        policeStation TEXT NOT NULL,
        phone TEXT NOT NULL,
        feedback TEXT NOT NULL,
        rating INTEGER NOT NULL,
        status TEXT DEFAULT 'Pending' CHECK (status IN ('Pending', 'Approved', 'Rejected')),
        createdAt DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // 5. Complaints
    await runQuery(`
      CREATE TABLE IF NOT EXISTS Complaints (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        complaintNumber TEXT UNIQUE NOT NULL,
        name TEXT DEFAULT 'Anonymous User',
        email TEXT DEFAULT 'Not Provided',
        phoneNo TEXT DEFAULT 'Not Provided',
        pinCode TEXT NOT NULL,
        address TEXT NOT NULL,
        policeStationName TEXT NOT NULL,
        complaint TEXT NOT NULL,
        imgUpload TEXT,
        status TEXT DEFAULT 'Pending' CHECK (status IN ('Pending', 'In Progress', 'Resolved', 'Completed', 'Denied')),
        createdAt DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // 6. Authentication Profiles
    await runQuery(`
      CREATE TABLE IF NOT EXISTS AuthUsers (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        username TEXT UNIQUE NOT NULL,
        password TEXT NOT NULL,
        role TEXT NOT NULL CHECK (role IN ('police', 'authority'))
      )
    `);

    // Seed dummy users if table is empty
    const users = await getQuery('SELECT * FROM AuthUsers');
    if (users.length === 0) {
      await runQuery('INSERT INTO AuthUsers (username, password, role) VALUES (?, ?, ?)', ['policeAdmin', 'secure123', 'police']);
      await runQuery('INSERT INTO AuthUsers (username, password, role) VALUES (?, ?, ?)', ['highAdmin', 'secure123', 'authority']);
      console.log('Seeded default authentication users (policeAdmin / highAdmin).');
    }

    console.log('Database tables successfully initialized or already exist.');
  } catch (error) {
    console.error('Error defining tables: ', error);
  }
};

export default db;
