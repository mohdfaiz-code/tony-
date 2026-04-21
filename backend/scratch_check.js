import sqlite3 from 'sqlite3';
const db = new sqlite3.Database('./database.sqlite');
db.all("SELECT sql FROM sqlite_master WHERE type='table' AND name='Complaints'", (err, rows) => {
  console.log(rows);
});
