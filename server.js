const express = require('express');
const cors = require('cors');
const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Database setup
const db = new sqlite3.Database('./comparison_problems.db', (err) => {
    if (err) {
        console.error('Error opening database:', err.message);
    } else {
        console.log('Connected to SQLite database.');
        createTables();
    }
});

function createTables() {
    db.run(`CREATE TABLE IF NOT EXISTS problems (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        problem_text TEXT NOT NULL,
        solution TEXT NOT NULL,
        difficulty TEXT DEFAULT 'medium',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )`);

    db.run(`CREATE TABLE IF NOT EXISTS user_progress (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id TEXT,
        problem_id INTEGER,
        solved BOOLEAN DEFAULT FALSE,
        time_taken INTEGER,
        attempts INTEGER DEFAULT 1,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (problem_id) REFERENCES problems (id)
    )`);
}

// API Routes
app.get('/api/problems', (req, res) => {
    const difficulty = req.query.difficulty || 'medium';
    db.all('SELECT * FROM problems WHERE difficulty = ? ORDER BY RANDOM() LIMIT 10',
        [difficulty], (err, rows) => {
        if (err) {
            res.status(500).json({ error: err.message });
            return;
        }
        res.json(rows);
    });
});

app.post('/api/problems', (req, res) => {
    const { problem_text, solution, difficulty } = req.body;
    db.run('INSERT INTO problems (problem_text, solution, difficulty) VALUES (?, ?, ?)',
        [problem_text, solution, difficulty || 'medium'], function(err) {
        if (err) {
            res.status(500).json({ error: err.message });
            return;
        }
        res.json({ id: this.lastID });
    });
});

app.post('/api/progress', (req, res) => {
    const { user_id, problem_id, solved, time_taken, attempts } = req.body;
    db.run(`INSERT INTO user_progress (user_id, problem_id, solved, time_taken, attempts)
            VALUES (?, ?, ?, ?, ?)`,
        [user_id, problem_id, solved, time_taken, attempts], function(err) {
        if (err) {
            res.status(500).json({ error: err.message });
            return;
        }
        res.json({ id: this.lastID });
    });
});

app.get('/api/progress/:user_id', (req, res) => {
    const user_id = req.params.user_id;
    db.all('SELECT * FROM user_progress WHERE user_id = ? ORDER BY created_at DESC',
        [user_id], (err, rows) => {
        if (err) {
            res.status(500).json({ error: err.message });
            return;
        }
        res.json(rows);
    });
});

// Serve the frontend
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'index.html'));
});

app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});