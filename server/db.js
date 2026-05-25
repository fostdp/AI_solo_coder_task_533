const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const fs = require('fs');
const { sanitizeNumber, safeJsonStringify } = require('./middleware/sanitizer');

const dataDir = path.join(__dirname, '..', 'data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const dbPath = path.join(dataDir, 'simulations.db');
const db = new sqlite3.Database(dbPath);

db.run(`
  CREATE TABLE IF NOT EXISTS simulations (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    sequence TEXT NOT NULL,
    ph REAL NOT NULL,
    temperature REAL NOT NULL,
    score INTEGER,
    energy REAL,
    steps INTEGER,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    completed_at DATETIME
  )
`);

function sanitizeFloat(value, defaultValue = 0) {
  return sanitizeNumber(value, defaultValue);
}

function sanitizeInt(value, defaultValue = 0) {
  const num = sanitizeNumber(value, defaultValue);
  return Math.floor(num);
}

function createSimulation(sequence, ph, temperature) {
  return new Promise((resolve, reject) => {
    const safePh = sanitizeFloat(ph, 7);
    const safeTemp = sanitizeFloat(temperature, 37);
    
    db.run(
      `INSERT INTO simulations (sequence, ph, temperature) VALUES (?, ?, ?)`,
      [sequence || '', safePh, safeTemp],
      function(err) {
        if (err) reject(err);
        else resolve({ id: this.lastID, createdAt: new Date().toISOString() });
      }
    );
  });
}

function updateSimulation(id, score, energy, steps) {
  return new Promise((resolve, reject) => {
    const safeScore = sanitizeInt(score, 0);
    const safeEnergy = sanitizeFloat(energy, 0);
    const safeSteps = sanitizeInt(steps, 0);
    
    db.run(
      `UPDATE simulations SET score = ?, energy = ?, steps = ?, completed_at = CURRENT_TIMESTAMP WHERE id = ?`,
      [safeScore, safeEnergy, safeSteps, id],
      function(err) {
        if (err) reject(err);
        else resolve({ success: this.changes > 0 });
      }
    );
  });
}

function getSimulations(limit = 20) {
  return new Promise((resolve, reject) => {
    db.all(
      `SELECT * FROM simulations ORDER BY created_at DESC LIMIT ?`,
      [limit],
      (err, rows) => {
        if (err) reject(err);
        else resolve(rows);
      }
    );
  });
}

function getSimulation(id) {
  return new Promise((resolve, reject) => {
    db.get(
      `SELECT * FROM simulations WHERE id = ?`,
      [id],
      (err, row) => {
        if (err) reject(err);
        else resolve(row);
      }
    );
  });
}

module.exports = {
  createSimulation,
  updateSimulation,
  getSimulations,
  getSimulation
};
