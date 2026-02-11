const express = require('express');
const Database = require('better-sqlite3');
const path = require('path');

const app = express();
const db = new Database('./data/expenses.db');

// Initialize Database Table
db.exec(`
  CREATE TABLE IF NOT EXISTS expenses (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    amount REAL NOT NULL,
    category TEXT,
    date TEXT NOT NULL
  )
`);

app.use(express.json());
app.use(express.static('public'));

// GET all expenses (with optional filtering)
app.get('/expenses', (req, res) => {
    const { category, startDate, endDate } = req.query;
    let query = "SELECT * FROM expenses WHERE 1=1";
    const params = [];

    if (category) {
        query += " AND category = ?";
        params.push(category);
    }
    if (startDate && endDate) {
        query += " AND date BETWEEN ? AND ?";
        params.push(startDate, endDate);
    }

    const rows = db.prepare(query).all(params);
    res.json(rows);
});

// POST new expense
app.post('/expenses', (req, res) => {
    const { title, amount, category, date } = req.body;
    const info = db.prepare('INSERT INTO expenses (title, amount, category, date) VALUES (?, ?, ?, ?)')
                   .run(title, amount, category, date);
    res.json({ id: info.lastInsertRowid });
});

// PUT update expense
app.put('/expenses/:id', (req, res) => {
    const { title, amount, category, date } = req.body;
    db.prepare('UPDATE expenses SET title=?, amount=?, category=?, date=? WHERE id=?')
      .run(title, amount, category, date, req.params.id);
    res.sendStatus(200);
});

// DELETE expense
app.delete('/expenses/:id', (req, res) => {
    db.prepare('DELETE FROM expenses WHERE id=?').run(req.params.id);
    res.sendStatus(200);
});

app.listen(3000, () => console.log('Server running on http://localhost:3000'));