import { DatabaseSync } from 'node:sqlite'
import { mkdirSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
export const projectRoot = resolve(here, '..')
export const dataDir = process.env.DATA_DIR ? resolve(process.env.DATA_DIR) : join(projectRoot, 'data')
export const dbPath = join(dataDir, 'math.db')

mkdirSync(dataDir, { recursive: true })

export const db = new DatabaseSync(dbPath)

db.exec(`
  PRAGMA journal_mode = WAL;
  PRAGMA foreign_keys = ON;

  CREATE TABLE IF NOT EXISTS problems (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    subject TEXT NOT NULL,
    grade TEXT NOT NULL,
    topic TEXT NOT NULL,
    type TEXT,
    unit TEXT,
    answer TEXT,
    photo_path TEXT,
    status TEXT NOT NULL DEFAULT 'needs-review',
    textbook_version TEXT,
    textbook_unit TEXT,
    created_at INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS attempts (
    id TEXT PRIMARY KEY,
    qid TEXT NOT NULL,
    at INTEGER NOT NULL,
    correct INTEGER NOT NULL,
    choice TEXT,
    ms INTEGER,
    via TEXT
  );
  CREATE INDEX IF NOT EXISTS idx_attempts_at ON attempts(at);
  CREATE INDEX IF NOT EXISTS idx_attempts_qid ON attempts(qid);

  CREATE TABLE IF NOT EXISTS wrongs (
    qid TEXT PRIMARY KEY,
    count INTEGER NOT NULL DEFAULT 0,
    first_at INTEGER NOT NULL,
    last_at INTEGER NOT NULL,
    last_choice TEXT,
    status TEXT NOT NULL DEFAULT 'todo',
    fixed_at INTEGER
  );

  -- 媒体（以后放音频/图片）：只存路径和元信息，不存二进制
  CREATE TABLE IF NOT EXISTS media (
    id TEXT PRIMARY KEY,
    problem_id TEXT,
    kind TEXT,
    path TEXT NOT NULL,
    mime TEXT,
    bytes INTEGER,
    created_at INTEGER NOT NULL
  );
`)

/** 已上线的题目：答案由服务端判定，前端只提交选项 */
export const knownProblems = [
  {
    id: 'math_g6_circle-area_0001',
    title: '求图中阴影部分的面积',
    subject: 'math',
    grade: 'g6',
    topic: '圆面积·割补',
    type: '阴影面积',
    unit: '平方分米',
    answer: '8',
    photo: '数学题目照片/math_g6_circle-area_0001.jpg',
    status: 'ready'
  }
]

export function seedProblems() {
  const stmt = db.prepare(`
    INSERT INTO problems (id, title, subject, grade, topic, type, unit, answer, photo_path, status, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET
      title = excluded.title,
      topic = excluded.topic,
      type = excluded.type,
      unit = excluded.unit,
      answer = excluded.answer,
      photo_path = excluded.photo_path,
      status = excluded.status
  `)
  const now = Date.now()
  for (const p of knownProblems) {
    stmt.run(p.id, p.title, p.subject, p.grade, p.topic, p.type, p.unit, p.answer, p.photo, p.status, now)
  }
}

export function getProblem(id) {
  return db.prepare('SELECT * FROM problems WHERE id = ?').get(id)
}

export function readState() {
  const attempts = db
    .prepare('SELECT id, qid, at, correct, choice, ms, via FROM attempts ORDER BY at ASC')
    .all()
    .map((a) => ({ ...a, correct: !!a.correct }))
  const wrongs = db
    .prepare(
      'SELECT qid, count, first_at AS firstAt, last_at AS lastAt, last_choice AS lastChoice, status, fixed_at AS fixedAt FROM wrongs'
    )
    .all()
  return { version: 1, attempts, wrongs }
}
