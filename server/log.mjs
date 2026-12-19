import { appendFileSync, mkdirSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const logDir = join(resolve(here, '..'), 'logs')
mkdirSync(logDir, { recursive: true })

function stamp() {
  const now = new Date()
  const ymd = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
  const hms = now.toTimeString().slice(0, 8)
  return { ymd, text: `${ymd} ${hms}` }
}

/** 同时写控制台和 logs/server-YYYY-MM-DD.log（按日期切分） */
export function logLine(message) {
  const { ymd, text } = stamp()
  const line = `[${text}] ${message}`
  try {
    appendFileSync(join(logDir, `server-${ymd}.log`), line + '\n', 'utf8')
  } catch {
    // 日志写不进去也不能影响服务
  }
  console.log(line)
}

export { logDir }
