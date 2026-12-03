'use strict';

const express = require('express');
const { Pool } = require('pg');

// 1. Configuration comes from environment variables, never hard-coded.
const required = ['POSTGRES_USER', 'POSTGRES_PASSWORD', 'POSTGRES_DB'];
for (const name of required) {
  if (!process.env[name]) {
    console.error(`Missing required environment variable: ${name}`);
    process.exit(1);
  }
}

const PORT = Number(process.env.PORT) || 3000;

// 2. A pool keeps a few connections open and reuses them.
const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT) || 5432,
  user: process.env.POSTGRES_USER,
  password: process.env.POSTGRES_PASSWORD,
  database: process.env.POSTGRES_DB,
  max: 5,
});
pool.on('error', (err) => console.error('Idle database client error:', err.message));

const app = express();
app.use(express.json({ limit: '10kb' }));

// 3. Health check: 200 only if the database answers.
app.get('/api/health', async (req, res) => {
  try {
    await pool.query('SELECT 1');
    res.json({ status: 'ok', db: 'up' });
  } catch (err) {
    console.error('Health check failed:', err.message);
    res.status(503).json({ status: 'error', db: 'down' });
  }
});

// 4. List the newest notes.
app.get('/api/notes', async (req, res) => {
  const { rows } = await pool.query(
    'SELECT id, content, created_at FROM notes ORDER BY id DESC LIMIT 100'
  );
  res.json(rows);
});

// 5. Create a note. "$1" is a parameter: input is never glued into the SQL.
app.post('/api/notes', async (req, res) => {
  const content = typeof req.body?.content === 'string' ? req.body.content.trim() : '';
  if (content.length < 1 || content.length > 500) {
    return res.status(400).json({ error: 'content must be 1-500 characters' });
  }
  const { rows } = await pool.query(
    'INSERT INTO notes (content) VALUES ($1) RETURNING id, content, created_at',
    [content]
  );
  res.status(201).json(rows[0]);
});

// 6. Unknown /api routes get JSON, not an HTML page.
app.use('/api', (req, res) => res.status(404).json({ error: 'not found' }));

// 7. Last-resort error handler: log details, return a generic message.
app.use((err, req, res, next) => {
  if (err.status >= 400 && err.status < 500) {
    return res.status(err.status).json({ error: 'bad request' });
  }
  console.error(err);
  res.status(500).json({ error: 'internal server error' });
});

// 8. Create the table on startup. Retry, because in Docker the DB may start later.
async function initDb(retries = 10) {
  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      await pool.query(`
        CREATE TABLE IF NOT EXISTS notes (
          id SERIAL PRIMARY KEY,
          content TEXT NOT NULL,
          created_at TIMESTAMPTZ NOT NULL DEFAULT now()
        )`);
      return;
    } catch (err) {
      console.error(`Database not ready (attempt ${attempt}/${retries}): ${err.message}`);
      if (attempt === retries) throw err;
      await new Promise((resolve) => setTimeout(resolve, 2000));
    }
  }
}

async function main() {
  await initDb();
  const server = app.listen(PORT, () => console.log(`API listening on port ${PORT}`));

  // Stop cleanly on Ctrl+C or "docker stop", so containers shut down fast.
  const shutdown = (signal) => {
    console.log(`${signal} received, shutting down`);
    server.close(() => pool.end().then(() => process.exit(0)));
  };
  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
}

main().catch((err) => {
  console.error('Fatal startup error:', err.message);
  process.exit(1);
});