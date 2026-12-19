import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import { resolveBackend, type Backend } from '../data/backend'
import { computeStats } from '../data/stats'
import { emptyState } from '../data/storage'
import { problems } from '../data/problems'
import { subjectMeta, type SubjectCode } from '../data/subjects'
import type { PracticeState, WrongItem, WrongStatus } from '../types'

const SUBJECT_KEY = 'mp.subject'

function storedSubject(): SubjectCode {
  try {
    const v = localStorage.getItem(SUBJECT_KEY)
    return v === 'eng' ? 'eng' : 'math'
  } catch {
    return 'math'
  }
}

export const usePracticeStore = defineStore('practice', () => {
  const state = ref<PracticeState>(emptyState())
  const backend = ref<Backend | null>(null)
  const ready = ref(false)
  const failed = ref(false)
  /** 当前科目：题库、概览、错题集都只看这一科 */
  const subject = ref<SubjectCode>(storedSubject())

  function setSubject(code: SubjectCode) {
    subject.value = code
    try {
      localStorage.setItem(SUBJECT_KEY, code)
    } catch {
      /* 隐私模式下写不了就算了，就当只改当前会话 */
    }
  }

  const subjectInfo = computed(() => subjectMeta(subject.value))
  /** 当前科目的题目 */
  const subjectProblems = computed(() => problems.filter((p) => p.subject === subject.value))

  /** 只保留当前科目的做题记录，交给 computeStats，两科不会互相算进去 */
  const subjectState = computed<PracticeState>(() => {
    const ids = new Set(subjectProblems.value.map((p) => p.id))
    return {
      version: 1,
      attempts: state.value.attempts.filter((a) => ids.has(a.qid)),
      wrongs: state.value.wrongs.filter((w) => ids.has(w.qid))
    }
  })

  const stats = computed(() => computeStats(subjectState.value, subjectProblems.value))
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
    subject,
    subjectInfo,
    subjectProblems,
    setSubject,
    init,
    record,
    setStatus,
    clearAll,
    wrongOf,
    statusOf
  }
})
