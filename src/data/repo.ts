import { createLocalAdapter, emptyState, type StorageAdapter } from './storage'
import type { PracticeState, WrongItem, WrongStatus } from '../types'

let seq = 0
function uid(): string {
  seq += 1
  return Date.now().toString(36) + '-' + seq.toString(36)
}

export interface RecordInput {
  qid: string
  choice: string
  correct: boolean
  ms: number
  via: string
}

export interface RecordResult {
  state: PracticeState
  wrong: WrongItem | null
  fixed: boolean
}

/**
 * 数据仓库：视图只通过它读写做题记录。
 * 换后端时只需要把 createLocalAdapter 换成新的 StorageAdapter 实现。
 */
export function createRepo(adapter: StorageAdapter = createLocalAdapter()) {
  let cache: PracticeState | null = null
  let queue: Promise<unknown> = Promise.resolve()

  async function ensure(): Promise<PracticeState> {
    if (cache) return cache
    const loaded = await adapter.load()
    cache = loaded ?? emptyState()
    return cache
  }

  function enqueue<T>(task: () => Promise<T>): Promise<T> {
    const run = queue.then(task, task)
    queue = run.catch(() => undefined)
    return run
  }

  async function commit(next: PracticeState): Promise<PracticeState> {
    cache = next
    try {
      await adapter.save(next)
    } catch {
      // 写失败也不阻塞本次学习，内存里已经更新
    }
    return next
  }

  return {
    adapter,
    load(): Promise<PracticeState> {
      return enqueue(ensure)
    },
    recordAttempt(input: RecordInput): Promise<RecordResult> {
      return enqueue(async () => {
        const state = await ensure()
        const at = Date.now()
        const attempts = [...state.attempts, { id: uid(), at, ...input }]
        const wrongs = state.wrongs.map((w) => ({ ...w }))
        const index = wrongs.findIndex((w) => w.qid === input.qid)
        let wrong: WrongItem | null = null
        let fixed = false

        if (!input.correct) {
          if (index >= 0) {
            const prev = wrongs[index]
            wrongs[index] = {
              ...prev,
              count: prev.count + 1,
              lastAt: at,
              lastChoice: input.choice,
              status: 'todo',
              fixedAt: undefined
            }
          } else {
            wrongs.push({
              qid: input.qid,
              count: 1,
              firstAt: at,
              lastAt: at,
              lastChoice: input.choice,
              status: 'todo'
            })
          }
          wrong = wrongs.find((w) => w.qid === input.qid) ?? null
        } else if (index >= 0 && wrongs[index].status === 'todo') {
          wrongs[index] = { ...wrongs[index], status: 'done', fixedAt: at }
          wrong = wrongs[index]
          fixed = true
        }

        const next: PracticeState = { version: 1, attempts, wrongs }
        await commit(next)
        return { state: next, wrong, fixed }
      })
    },
    setWrongStatus(qid: string, status: WrongStatus): Promise<PracticeState> {
      return enqueue(async () => {
        const state = await ensure()
        const wrongs = state.wrongs.map((w) =>
          w.qid === qid
            ? { ...w, status, fixedAt: status === 'done' ? Date.now() : undefined }
            : w
        )
        return commit({ ...state, wrongs })
      })
    },
    clear(): Promise<PracticeState> {
      return enqueue(async () => {
        await adapter.clear()
        const next = emptyState()
        cache = next
        return next
      })
    }
  }
}

export const repo = createRepo()
export { createMemoryAdapter, createLocalAdapter } from './storage'
export type { StorageAdapter } from './storage'
