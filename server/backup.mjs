import { copyFileSync, mkdirSync } from 'node:fs'
import { join } from 'node:path'
import * as sqlite from 'node:sqlite'
import { db, dbPath, dataDir } from './db.mjs'

const dir = join(dataDir, 'backups')
mkdirSync(dir, { recursive: true })

const stamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-')
const target = join(dir, `math-${stamp}.db`)

// 优先用 SQLite 官方备份 API（在线备份，不用停服务）
if (typeof sqlite.backup === 'function') {
  await sqlite.backup(db, target)
} else {
  db.exec('PRAGMA wal_checkpoint(TRUNCATE)')
  copyFileSync(dbPath, target)
}

console.log('备份完成：' + target)
console.log('恢复方法：停掉服务，把备份文件复制成 data/math.db（同时删掉 data/math.db-wal、math.db-shm）再启动。')
