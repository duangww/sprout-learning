import { repo, type RecordInput, type RecordResult } from './repo'
import { emptyState } from './storage'
import type { PracticeState, WrongStatus } from '../types'

export interface Backend {
  readonly kind: 'local' | 'api'
  readonly label: string
  load(): Promise<PracticeState>
  recordAttempt(input: RecordInput): Promise<RecordResult>
  setWrongStatus(qid: string, status: WrongStatus): Promise<PracticeState>
  clear(): Promise<PracticeState>
}

const localBackend: Backend = {
  kind: 'local',
  label: '本机存储',
  load: () => repo.load(),
  recordAttempt: (input) => repo.recordAttempt(input),
  setWrongStatus: (qid, status) => repo.setWrongStatus(qid, status),
  clear: () => repo.clear()
}

const API_BASE = '/api'

async function call<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(API_BASE + path, {
    headers: { 'Content-Type': 'application/json' },
    ...init
  })
  if (!res.ok) throw new Error('请求失败 ' + res.status)
  return (await res.json()) as T
}

const apiBackend: Backend = {
  kind: 'api',
  label: '学习记录服务',
  async load() {
    const data = await call<Partial<PracticeState>>('/state')
    return { ...emptyState(), ...data }
  },
  async recordAttempt(input) {
    return call<RecordResult>('/attempts', {
      method: 'POST',
      body: JSON.stringify(input)
    })
  },
  async setWrongStatus(qid, status) {
    return call<PracticeState>('/wrongs/' + encodeURIComponent(qid), {
      method: 'PATCH',
      body: JSON.stringify({ status })
    })
  },
  async clear() {
    return call<PracticeState>('/state', { method: 'DELETE' })
  }
}

let backendPromise: Promise<Backend> | null = null

/**
 * 运时分流：同一份前端，静态部署时用本机存储；
 * 起 Node 服务时自动走 /api（SQLite）。视图层不关心用哪个。
 */
export function resolveBackend(): Promise<Backend> {
  if (backendPromise) return backendPromise
  backendPromise = (async () => {
    try {
      const controller = new AbortController()
      const timer = setTimeout(() => controller.abort(), 1200)
      const res = await fetch(API_BASE + '/health', { signal: controller.signal })
      clearTimeout(timer)
      if (res.ok) {
        const data = (await res.json()) as { ok?: boolean }
        if (data && data.ok) return apiBackend
      }
    } catch {
      // 没有后端：静默回退到本机存储
    }
    return localBackend
  })()
  return backendPromise
}
