/** 体检：端口监听 / /api/health / 局域网地址 / 数据库路径与条数 */
import { request } from 'node:http'
import { connect } from 'node:net'
import { networkInterfaces } from 'node:os'
import { readdirSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { DatabaseSync } from 'node:sqlite'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const port = Number(process.env.PORT || 5178)
const dbPath = join(root, 'data', 'math.db')
const logDir = join(root, 'logs')

const lanIPs = Object.values(networkInterfaces())
  .flat()
  .filter((item) => item && item.family === 'IPv4' && !item.internal)
  .map((item) => item.address)

function checkPort(host, ms = 1200) {
  return new Promise((res) => {
    const socket = connect({ host, port })
    const done = (ok, extra = '') => {
      socket.destroy()
      res({ ok, extra })
    }
    socket.setTimeout(ms)
    socket.once('connect', () => done(true))
    socket.once('timeout', () => done(false, '超时'))
    socket.once('error', (err) => done(false, err.code || err.message))
  })
}

function getHealth(url) {
  return new Promise((res) => {
    const req = request(url + '/api/health', { timeout: 2500 }, (response) => {
      let body = ''
      response.on('data', (chunk) => (body += chunk))
      response.on('end', () => {
        try {
          res({ ok: response.statusCode === 200, data: JSON.parse(body) })
        } catch {
          res({ ok: false, data: null })
        }
      })
    })
    req.on('timeout', () => {
      req.destroy()
      res({ ok: false, data: null })
    })
    req.on('error', () => res({ ok: false, data: null }))
    req.end()
  })
}

let healthy = true
const lines = []
lines.push('== 服务体检 ==')

const local = await checkPort('127.0.0.1')
lines.push(`端口 ${port}（127.0.0.1）：${local.ok ? '正在监听' : '未监听' + (local.extra ? '（' + local.extra + '）' : '')}`)
if (!local.ok) healthy = false

const health = await getHealth(`http://127.0.0.1:${port}`)
lines.push(
  `API /api/health：${health.ok ? '正常（backend=' + health.data.backend + '，题目 ' + health.data.problems + ' 道）' : '不可用'}`
)
if (!health.ok) healthy = false

lines.push(
  `局域网地址：${lanIPs.length ? lanIPs.map((ip) => `http://${ip}:${port}`).join('  ') : '未发现局域网 IPv4（可能没连 Wi-Fi）'}`
)

for (const ip of lanIPs) {
  const probe = await getHealth(`http://${ip}:${port}`)
  lines.push(`  自测 ${ip}：${probe.ok ? '可访问（注意：本机自测不代表手机一定能连，防火墙/AP 隔离另说）' : '不可访问'}`)
}

try {
  const db = new DatabaseSync(dbPath, { readOnly: true })
  const attempts = db.prepare('SELECT COUNT(*) AS n FROM attempts').get().n
  const wrongs = db.prepare('SELECT COUNT(*) AS n FROM wrongs').get().n
  const todo = db.prepare('SELECT COUNT(*) AS n FROM wrongs WHERE status = ?').get('todo').n
  const problems = db.prepare('SELECT COUNT(*) AS n FROM problems').get().n
  lines.push(`数据库：${dbPath}`)
  lines.push(`  题目 ${problems} 道 · 做题记录 ${attempts} 条 · 错题 ${wrongs} 条（待复习 ${todo}）`)
  db.close()
} catch (err) {
  lines.push(`数据库：${dbPath}（读取失败：${err.message}）`)
  healthy = false
}

try {
  const logs = readdirSync(logDir).filter((name) => name.startsWith('server-')).sort()
  lines.push(`日志：${join(logDir, logs.length ? logs[logs.length - 1] : 'server-YYYY-MM-DD.log')}`)
} catch {
  lines.push(`日志：${logDir}（还没有日志文件）`)
}

lines.push(`结论：${healthy ? '一切正常' : '有异常，见上面带「未/不可」的条目'}`)
console.log(lines.join('\n'))
process.exit(healthy ? 0 : 1)
