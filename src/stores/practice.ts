import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import { resolveBackend, type Backend } from '../data/backend'
import { computeStats } from '../data/stats'
import { emptyState } from '../data/storage'
import { problems } from '../data/problems'
import type { PracticeState, WrongItem, WrongStatus } from '../types'

export const usePracticeStore = defineStore('practice', () => {
  const state = ref<PracticeState>(emptyState())
  const backend = ref<Backend | null>(null)
  const ready = ref(false)
  const failed = ref(false)

  const stats = computed(() => computeStats(state.value, problems))
  const wrongMap = computed(() => {
    const map = new Map<string, WrongItem>()
    state.value.wrongs.forEach((w) => map.set(w.qid, w))
    return map
  })

  async function init(): Promise<void> {
    if (ready.value) return
    try {
      const b = await resolveBackend()
      backend.value = b
      state.value = await b.load()
    } catch {
      failed.value = true
    } finally {
      ready.value = true
    }
  }

  async function ensure(): Promise<Backend> {
    if (!ready.value) await init()
    if (!backend.value) {
      const b = await resolveBackend()
      backend.value = b
    }
    return backend.value
  }

  async function record(input: {
    qid: string
    choice: string
    correct: boolean
    ms: number
    via: string
  }) {
    const b = await ensure()
    const result = await b.recordAttempt(input)
    state.value = result.state
    return result
  }

  async function setStatus(qid: string, status: WrongStatus): Promise<void> {
    const b = await ensure()
    state.value = await b.setWrongStatus(qid, status)
  }

  async function clearAll(): Promise<void> {
    const b = await ensure()
    state.value = await b.clear()
  }

  function wrongOf(qid: string): WrongItem | undefined {
    return wrongMap.value.get(qid)
  }

  function statusOf(qid: string): 'none' | WrongStatus {
    const item = wrongOf(qid)
    return item ? item.status : 'none'
  }

  return {
    state,
    ready,
    failed,
    stats,
    backend,
    init,
    record,
    setStatus,
    clearAll,
    wrongOf,
    statusOf
  }
})
