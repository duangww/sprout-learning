import express from 'express'
import { existsSync } from 'node:fs'
import { networkInterfaces } from 'node:os'
import { join } from 'node:path'
import { db, dbPath, projectRoot, seedProblems, getProblem, readState } from './db.mjs'
import { logLine } from './log.mjs'

seedProblems()

const app = express()
const PORT = Number(process.env.PORT || 5178)
const HOST = process.env.HOST || '0.0.0.0'

app.disable('x-powered-by')
app.use(express.json({ limit: '64kb' }))

/* ---------- 基础限流：每 IP 每分钟 120 次，提交答案 30 次 ---------- */
const buckets = new Map()
function limit(max, key) {
  return (req, res, next) => {
    const id = key + (req.ip || 'unknown')
    const now = Date.now()
    let bucket = buckets.get(id)
    if (!bucket || now - bucket.start > 60_000) {
      bucket = { start: now, count: 0 }
      buckets.set(id, bucket)
    }
    bucket.count += 1
    if (bucket.count > max) {
      res.status(429).json({ ok: false, error: 'RATE_LIMITED' })
      return
    }
    next()
  }
}
setInterval(() => {
  const now = Date.now()
  for (const [id, bucket] of buckets) if (now - bucket.start > 120_000) buckets.delete(id)
}, 60_000).unref()

const generalLimit = limit(120, 'all:')
const attemptLimit = limit(30, 'attempt:')
app.use('/api', generalLimit)

const wrongRow = (qid) =>
  db
    .prepare(
      'SELECT qid, count, first_at AS firstAt, last_at AS lastAt, last_choice AS lastChoice, status, fixed_at AS fixedAt FROM wrongs WHERE qid = ?'
    )
    .get(qid) ?? null

const bad = (res, code, error) => res.status(code).json({ ok: false, error })

/* ---------- API ---------- */
app.get('/api/health', (req, res) => {
  const count = db.prepare('SELECT COUNT(*) AS n FROM problems').get().n
  res.json({ ok: true, backend: 'sqlite', problems: count, db: dbPath })
})

app.get('/api/state', (req, res) => {
  res.json(readState())
})

app.post('/api/attempts', attemptLimit, (req, res) => {
  const body = req.body ?? {}
  const qid = typeof body.qid === 'string' ? body.qid.trim() : ''
  if (!/^[A-Za-z0-9_-]{3,80}$/.test(qid)) return bad(res, 400, 'BAD_QID')

  const problem = getProblem(qid)
  if (!problem) return bad(res, 404, 'UNKNOWN_PROBLEM')

  const choice = String(body.choice ?? '').trim().slice(0, 32)
  if (!choice) return bad(res, 400, 'BAD_CHOICE')

  const ms = Number(body.ms)
  if (!Number.isFinite(ms) || ms < 0 || ms > 600_000) return bad(res, 400, 'BAD_MS')

  const via = typeof body.via === 'string' ? body.via.slice(0, 24) : 'web'
  const at = Date.now()
  const id = 'att_' + at.toString(36) + Math.random().toString(36).slice(2, 8)
  const correct = problem.answer != null && String(problem.answer) === choice

  db.prepare('INSERT INTO attempts (id, qid, at, correct, choice, ms, via) VALUES (?, ?, ?, ?, ?, ?, ?)').run(
    id,
    qid,
    at,
    correct ? 1 : 0,
    choice,
    Math.round(ms),
    via
  )

  const existing = wrongRow(qid)
  let fixed = false
  if (!correct) {
    if (existing) {
      db.prepare(
        'UPDATE wrongs SET count = count + 1, last_at = ?, last_choice = ?, status = ?, fixed_at = NULL WHERE qid = ?'
      ).run(at, choice, 'todo', qid)
    } else {
      db.prepare(
        'INSERT INTO wrongs (qid, count, first_at, last_at, last_choice, status) VALUES (?, ?, ?, ?, ?, ?)'
      ).run(qid, 1, at, at, choice, 'todo')
    }
  } else if (existing && existing.status === 'todo') {
    db.prepare('UPDATE wrongs SET status = ?, fixed_at = ? WHERE qid = ?').run('done', at, qid)
    fixed = true
  }

  res.json({ state: readState(), wrong: wrongRow(qid), fixed })
})

app.patch('/api/wrongs/:qid', (req, res) => {
  const qid = String(req.params.qid || '')
  const status = req.body?.status
  if (!/^[A-Za-z0-9_-]{3,80}$/.test(qid)) return bad(res, 400, 'BAD_QID')
  if (status !== 'todo' && status !== 'done') return bad(res, 400, 'BAD_STATUS')

  const existing = wrongRow(qid)
  if (!existing) return bad(res, 404, 'NOT_A_WRONG')

  db.prepare('UPDATE wrongs SET status = ?, fixed_at = ? WHERE qid = ?').run(
    status,
    status === 'done' ? Date.now() : null,
    qid
  )
  res.json(readState())
})

app.delete('/api/state', (req, res) => {
  db.exec('DELETE FROM attempts; DELETE FROM wrongs;')
  res.json(readState())
})

app.get('/api/stats', (req, res) => {
  const total = db.prepare('SELECT COUNT(*) AS n FROM attempts').get().n
  const correct = db.prepare('SELECT COUNT(*) AS n FROM attempts WHERE correct = 1').get().n
  const todo = db.prepare('SELECT COUNT(*) AS n FROM wrongs WHERE status = ?').get('todo').n
  const byTopic = db
    .prepare(
      `SELECT p.topic AS topic, COUNT(*) AS attempts,
              SUM(CASE WHEN a.correct = 0 THEN 1 ELSE 0 END) AS wrong
       FROM attempts a JOIN problems p ON p.id = a.qid
       GROUP BY p.topic`
    )
    .all()
  const since = Date.now() - 7 * 86_400_000
  const last7 = db
    .prepare('SELECT COUNT(*) AS n FROM attempts WHERE at >= ?')
    .get(since).n

  res.json({
    ok: true,
    total,
    correct,
    accuracy: total ? Math.round((correct / total) * 100) : 0,
    todo,
    last7,
    byTopic
  })
})

/* ---------- 静态站点（构建产物 dist） ---------- */
const dist = join(projectRoot, 'dist')
if (existsSync(dist)) {
  app.use(
    express.static(dist, {
      index: 'index.html',
      setHeaders: (res, filePath) => {
        if (filePath.endsWith('sw.js') || filePath.endsWith('index.html')) {
          res.setHeader('Cache-Control', 'no-cache')
        }
      }
    })
  )
  app.use((req, res, next) => {
    if (req.method !== 'GET' || req.path.startsWith('/api/')) return next()
    res.sendFile(join(dist, 'index.html'))
  })
} else {
  app.use((req, res, next) => {
    if (req.path.startsWith('/api/')) return next()
    res.status(503).type('text/plain; charset=utf-8').send('还没有构建产物：先在项目里运行 npm run build')
  })
}

app.use('/api', (req, res) => bad(res, 404, 'NOT_FOUND'))

app.use((err, req, res, next) => {
  logLine('[ERROR] ' + (err?.stack || err?.message || String(err)))
  if (res.headersSent) return next(err)
  res.status(500).json({ ok: false, error: 'INTERNAL' })
})

const server = app.listen(PORT, HOST)

server.on('listening', () => {
  logLine(`服务启动成功，监听 ${HOST}:${PORT}`)
  const lan = Object.values(networkInterfaces())
    .flat()
    .filter((item) => item && item.family === 'IPv4' && !item.internal)
    .map((item) => item.address)
  for (const address of lan) {
    logLine(`局域网访问：http://${address}:${PORT}`)
  }
  logLine(`数据库文件：${dbPath}`)
  logLine(`进程号：${process.pid}`)
})

server.on('error', (err) => {
  if (err.code === 'EADDRINUSE') {
    logLine(`[ERROR] 端口 ${PORT} 已被占用，服务没有启动。`)
    logLine(`        处理办法：查占用进程 → netstat -ano | findstr :${PORT}，或换端口 → $env:PORT=5180; npm run serve`)
    process.exit(2)
  }
  if (err.code === 'EACCES') {
    logLine(`[ERROR] 没有权限监听 ${HOST}:${PORT}（端口可能被系统保留）。换一个端口再试。`)
    process.exit(3)
  }
  logLine('[ERROR] ' + (err.stack || err.message))
  process.exit(1)
})
