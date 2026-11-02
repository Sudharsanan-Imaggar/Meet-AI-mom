import Database from 'better-sqlite3';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const databasePath = process.env.MEETAI_DB_PATH || path.join(here, 'data', 'meetai.db');
fs.mkdirSync(path.dirname(databasePath), { recursive: true });
const db = new Database(databasePath);
db.pragma('foreign_keys = ON');
db.pragma('journal_mode = WAL');

db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT NOT NULL COLLATE NOCASE UNIQUE,
    password_hash TEXT NOT NULL,
    password_salt TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );
  CREATE TABLE IF NOT EXISTS sessions (
    token_hash TEXT PRIMARY KEY,
    user_id INTEGER NOT NULL,
    expires_at INTEGER NOT NULL,
    disclaimer_accepted INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
  );
  CREATE TABLE IF NOT EXISTS meetings (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    audio_filename TEXT,
    transcript TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );
  CREATE TABLE IF NOT EXISTS tasks (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    meeting_id INTEGER NOT NULL,
    title TEXT NOT NULL,
    assigned_to TEXT NOT NULL DEFAULT '',
    due_date TEXT,
    status TEXT NOT NULL DEFAULT 'Pending' CHECK(status IN ('Pending','Completed')),
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY(meeting_id) REFERENCES meetings(id) ON DELETE CASCADE
  );
`);

const meetingColumns = new Set(db.pragma('table_info(meetings)').map(column => column.name));
const sessionColumns = new Set(db.pragma('table_info(sessions)').map(column => column.name));
if (!sessionColumns.has('disclaimer_accepted')) {
  db.exec('ALTER TABLE sessions ADD COLUMN disclaimer_accepted INTEGER NOT NULL DEFAULT 0');
}
if (!meetingColumns.has('user_id')) {
  db.exec('ALTER TABLE meetings ADD COLUMN user_id INTEGER REFERENCES users(id) ON DELETE CASCADE');
}
if (!meetingColumns.has('mom_json')) {
  db.exec('ALTER TABLE meetings ADD COLUMN mom_json TEXT');
}
db.exec('CREATE INDEX IF NOT EXISTS sessions_expires_at ON sessions(expires_at)');
db.exec('CREATE INDEX IF NOT EXISTS meetings_user_id ON meetings(user_id)');
export default db;
