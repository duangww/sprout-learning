import type { PracticeState } from '../types'

/**
 * 存储适配层：页面与视图只依赖这个接口。
 * 现在用 localStorage，将来接后端时只需要换一个实现（或换 repo 里的 adapter），
 * 视图层代码不用动。所有方法都是异步的，和后端请求保持同样的调用形态。
 */
export interface StorageAdapter {
  readonly name: string
  load(): Promise<PracticeState | null>
  save(state: PracticeState): Promise<void>
  clear(): Promise<void>
}

const KEY = 'math-practice:v1'

export function emptyState(): PracticeState {
  return { version: 1, attempts: [], wrongs: [] }
}

function normalize(raw: unknown): PracticeState | null {
  if (!raw || typeof raw !== 'object') return null
  const obj = raw as Partial<PracticeState>
  if (obj.version !== 1) return null
  return {
    version: 1,
    attempts: Array.isArray(obj.attempts) ? obj.attempts : [],
    wrongs: Array.isArray(obj.wrongs) ? obj.wrongs : []
  }
}

export function createLocalAdapter(storageKey = KEY): StorageAdapter {
  let memory: string | null = null

  function read(): string | null {
    try {
      return window.localStorage.getItem(storageKey)
    } catch {
      return memory
    }
  }

  return {
    name: 'localStorage',
    async load() {
      const text = read()
      if (!text) return null
      try {
        return normalize(JSON.parse(text))
      } catch {
        return null
      }
    },
    async save(state) {
      const text = JSON.stringify(state)
      try {
        window.localStorage.setItem(storageKey, text)
      } catch {
        // 隐私模式等场景写不进去，退化成内存存储，至少本次会话可用
        memory = text
      }
    },
    async clear() {
      try {
        window.localStorage.removeItem(storageKey)
      } catch {
        memory = null
      }
      memory = null
    }
  }
}

/** 纯内存实现，用于测试或不允许写本地存储的环境 */
export function createMemoryAdapter(): StorageAdapter {
  let data: PracticeState | null = null
  return {
    name: 'memory',
    async load() {
      return data
    },
    async save(state) {
      data = JSON.parse(JSON.stringify(state))
    },
    async clear() {
      data = null
    }
  }
}
