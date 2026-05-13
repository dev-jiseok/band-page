import Database from "better-sqlite3";
import path from "path";

const DB_PATH = path.join(process.cwd(), "data", "band.db");

let db: Database.Database | null = null;

export function getDb(): Database.Database {
  if (db) {
    try {
      db.pragma("journal_mode");
      return db;
    } catch {
      db = null;
    }
  }

  const fs = require("fs");
  const dir = path.dirname(DB_PATH);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });

  db = new Database(DB_PATH);
  db.pragma("journal_mode = WAL");
  db.pragma("foreign_keys = ON");
  initSchema(db);
  return db;
}

function initSchema(db: Database.Database) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS bands (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      slug TEXT UNIQUE NOT NULL,
      name TEXT NOT NULL,
      createdAt TEXT DEFAULT (datetime('now'))
    );
  `);

  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE NOT NULL,
      name TEXT NOT NULL,
      passwordHash TEXT NOT NULL,
      createdAt TEXT DEFAULT (datetime('now'))
    );
  `);

  db.exec(`
    CREATE TABLE IF NOT EXISTS songs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      artist TEXT NOT NULL,
      session TEXT NOT NULL,
      difficulty INTEGER NOT NULL CHECK(difficulty BETWEEN 1 AND 5),
      youtubeUrl TEXT,
      memo TEXT,
      authorId INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      createdAt TEXT DEFAULT (datetime('now'))
    );
  `);

  db.exec(`
    CREATE TABLE IF NOT EXISTS votes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      value TEXT NOT NULL CHECK(value IN ('O', 'X')),
      userId INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      songId INTEGER NOT NULL REFERENCES songs(id) ON DELETE CASCADE,
      createdAt TEXT DEFAULT (datetime('now')),
      UNIQUE(userId, songId)
    );
  `);

  db.exec(`
    CREATE TABLE IF NOT EXISTS comments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      body TEXT NOT NULL,
      userId INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      songId INTEGER NOT NULL REFERENCES songs(id) ON DELETE CASCADE,
      createdAt TEXT DEFAULT (datetime('now'))
    );
  `);

  db.exec(`
    CREATE TABLE IF NOT EXISTS schedule_votes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      date TEXT NOT NULL,
      value TEXT NOT NULL CHECK(value IN ('O', 'X')),
      timeSlot TEXT DEFAULT '',
      userId INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      createdAt TEXT DEFAULT (datetime('now')),
      UNIQUE(date, userId)
    );
  `);

  db.exec(`
    CREATE TABLE IF NOT EXISTS calendar_events (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      date TEXT NOT NULL,
      title TEXT NOT NULL,
      type TEXT NOT NULL DEFAULT 'memo',
      userId INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      createdAt TEXT DEFAULT (datetime('now'))
    );
  `);

  db.exec(`
    CREATE TABLE IF NOT EXISTS activity_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      userId INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      action TEXT NOT NULL,
      detail TEXT,
      createdAt TEXT DEFAULT (datetime('now'))
    );
  `);

  db.exec(`
    CREATE TABLE IF NOT EXISTS rounds (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      startDate TEXT NOT NULL,
      endDate TEXT NOT NULL,
      createdBy INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      createdAt TEXT DEFAULT (datetime('now'))
    );
  `);

  // --- 마이그레이션들 ---

  // schedule_votes에 timeSlot 컬럼
  const svCols = db.prepare("PRAGMA table_info(schedule_votes)").all() as { name: string }[];
  if (!svCols.find((c) => c.name === "timeSlot")) {
    db.exec("ALTER TABLE schedule_votes ADD COLUMN timeSlot TEXT DEFAULT ''");
  }

  // songs에 picked 컬럼
  const songColsPicked = db.prepare("PRAGMA table_info(songs)").all() as { name: string }[];
  if (!songColsPicked.find((c) => c.name === "picked")) {
    db.exec("ALTER TABLE songs ADD COLUMN picked INTEGER DEFAULT 0");
  }

  // songs에 roundId 컬럼
  const songCols = db.prepare("PRAGMA table_info(songs)").all() as { name: string }[];
  if (!songCols.find((c) => c.name === "roundId")) {
    db.exec("ALTER TABLE songs ADD COLUMN roundId INTEGER REFERENCES rounds(id) ON DELETE SET NULL");
  }

  // isAdmin 컬럼
  const cols = db.prepare("PRAGMA table_info(users)").all() as { name: string }[];
  if (!cols.find((c) => c.name === "isAdmin")) {
    db.exec("ALTER TABLE users ADD COLUMN isAdmin INTEGER DEFAULT 0");
    db.exec("UPDATE users SET isAdmin = 1 WHERE username = 'admin'");
  }

  // isSuperAdmin 컬럼
  if (!cols.find((c) => c.name === "isSuperAdmin")) {
    db.exec("ALTER TABLE users ADD COLUMN isSuperAdmin INTEGER DEFAULT 0");
    db.exec("UPDATE users SET isSuperAdmin = 1 WHERE username = 'admin'");
  }

  // --- bandId 마이그레이션 ---
  // bands 기본 데이터
  const bandExists = db.prepare("SELECT id FROM bands WHERE slug = 'jpop-band'").get();
  if (!bandExists) {
    db.exec("INSERT INTO bands (slug, name) VALUES ('jpop-band', 'JPOP 밴드')");
    db.exec("INSERT OR IGNORE INTO bands (slug, name) VALUES ('cupix-band', 'Cupix 밴드')");
  }

  // users에 bandId
  if (!cols.find((c) => c.name === "bandId")) {
    db.exec("ALTER TABLE users ADD COLUMN bandId INTEGER REFERENCES bands(id)");
    const jpopBand = db.prepare("SELECT id FROM bands WHERE slug = 'jpop-band'").get() as { id: number };
    db.exec(`UPDATE users SET bandId = ${jpopBand.id} WHERE bandId IS NULL`);
  }

  // songs에 bandId
  if (!songCols.find((c) => c.name === "bandId")) {
    db.exec("ALTER TABLE songs ADD COLUMN bandId INTEGER REFERENCES bands(id)");
    const jpopBand = db.prepare("SELECT id FROM bands WHERE slug = 'jpop-band'").get() as { id: number };
    db.exec(`UPDATE songs SET bandId = ${jpopBand.id} WHERE bandId IS NULL`);
  }

  // rounds에 bandId
  const roundCols = db.prepare("PRAGMA table_info(rounds)").all() as { name: string }[];
  if (!roundCols.find((c) => c.name === "bandId")) {
    db.exec("ALTER TABLE rounds ADD COLUMN bandId INTEGER REFERENCES bands(id)");
    const jpopBand = db.prepare("SELECT id FROM bands WHERE slug = 'jpop-band'").get() as { id: number };
    db.exec(`UPDATE rounds SET bandId = ${jpopBand.id} WHERE bandId IS NULL`);
  }

  // schedule_votes에 bandId
  if (!svCols.find((c) => c.name === "bandId")) {
    db.exec("ALTER TABLE schedule_votes ADD COLUMN bandId INTEGER REFERENCES bands(id)");
    const jpopBand = db.prepare("SELECT id FROM bands WHERE slug = 'jpop-band'").get() as { id: number };
    db.exec(`UPDATE schedule_votes SET bandId = ${jpopBand.id} WHERE bandId IS NULL`);
  }

  // calendar_events에 bandId
  const ceCols = db.prepare("PRAGMA table_info(calendar_events)").all() as { name: string }[];
  if (!ceCols.find((c) => c.name === "bandId")) {
    db.exec("ALTER TABLE calendar_events ADD COLUMN bandId INTEGER REFERENCES bands(id)");
    const jpopBand = db.prepare("SELECT id FROM bands WHERE slug = 'jpop-band'").get() as { id: number };
    db.exec(`UPDATE calendar_events SET bandId = ${jpopBand.id} WHERE bandId IS NULL`);
  }

  // activity_logs에 bandId
  const alCols = db.prepare("PRAGMA table_info(activity_logs)").all() as { name: string }[];
  if (!alCols.find((c) => c.name === "bandId")) {
    db.exec("ALTER TABLE activity_logs ADD COLUMN bandId INTEGER REFERENCES bands(id)");
    const jpopBand = db.prepare("SELECT id FROM bands WHERE slug = 'jpop-band'").get() as { id: number };
    db.exec(`UPDATE activity_logs SET bandId = ${jpopBand.id} WHERE bandId IS NULL`);
  }
}
