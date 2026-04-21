import sqlite3 from 'sqlite3';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const dbPath = path.resolve(__dirname, 'database.sqlite');
const db = new sqlite3.Database(dbPath);

const runQuery = (sql, params = []) => {
  return new Promise((resolve, reject) => {
    db.run(sql, params, function (err) {
      if (err) return reject(err);
      resolve(this);
    });
  });
};

async function migrate() {
  try {
    console.log("Starting migration...");

    // 1. Rename existing table
    await runQuery(`ALTER TABLE Complaints RENAME TO Complaints_OLD`);

    // 2. Create the new table
    await runQuery(`
      CREATE TABLE IF NOT EXISTS Complaints (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        firNumber TEXT UNIQUE NOT NULL,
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

    // 3. Copy data
    await runQuery(`
      INSERT INTO Complaints (id, firNumber, name, email, phoneNo, pinCode, address, policeStationName, complaint, imgUpload, status, createdAt)
      SELECT id, firNumber, name, email, phoneNo, pinCode, address, policeStationName, complaint, imgUpload, status, createdAt
      FROM Complaints_OLD
    `);

    // 4. Drop old table
    await runQuery(`DROP TABLE Complaints_OLD`);

    console.log("Migration completed safely.");
    db.close();
  } catch(e) {
    console.error("Migration failed:", e);
    db.close();
  }
}

migrate();
