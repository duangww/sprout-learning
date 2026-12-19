/**
 * 常驻看护进程：拉起 server/index.mjs，异常退出 3 秒后自动重启。
 * 计划任务直接运行这个文件（node scripts/watchdog.mjs）。
 * 退出码约定：2 = 端口被占用（不再无意义重试）。
 */
import { spawn } from 'node:child_process'
import { join, resolve } from 'node:path'
import { dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { logLine } from '../server/log.mjs'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const serverEntry = join(root, 'server', 'index.mjs')
const restartDelay = 3000

let child = null
let stopping = false
let restarts = 0

function start() {
  restarts += 1
  logLine(`[watchdog] 启动服务（第 ${restarts} 次），端口 ${process.env.PORT || 5178}，看护进程 ${process.pid}`)
  child = spawn(process.execPath, [serverEntry], {
    cwd: root,
    env: process.env,
    stdio: 'inherit'
  })

  child.on('exit', (code, signal) => {
    child = null
    if (stopping) {
      logLine(`[watchdog] 收到停止信号，服务已退出（code=${code}）`)
      process.exit(0)
    }
    if (code === 2) {
      logLine('[watchdog] 端口被占用，停止自动拉起。请先释放端口再重启计划任务。')
      process.exit(2)
    }
    logLine(`[watchdog] 服务退出（code=${code}, signal=${signal || 'none'}），${restartDelay / 1000} 秒后自动重启`)
    setTimeout(start, restartDelay)
  })
}

function shutdown(signal) {
  stopping = true
  logLine(`[watchdog] 收到 ${signal}，正在停止服务`)
  if (child) child.kill()
  else process.exit(0)
}

process.on('SIGINT', () => shutdown('SIGINT'))
process.on('SIGTERM', () => shutdown('SIGTERM'))

start()
