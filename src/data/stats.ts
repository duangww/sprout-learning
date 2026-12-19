import type { DayStat, PracticeState, Problem, Stats, TopicStat, TypeStat } from '../types'

function dayKey(ts: number): string {
  const d = new Date(ts)
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`
}

export function formatDate(ts: number): string {
  const d = new Date(ts)
  return `${d.getMonth() + 1}月${d.getDate()}日`
}

export function formatClock(ts: number): string {
  const d = new Date(ts)
  const h = d.getHours().toString().padStart(2, '0')
  const m = d.getMinutes().toString().padStart(2, '0')
  return `${d.getMonth() + 1}/${d.getDate()} ${h}:${m}`
}

export function computeStats(state: PracticeState, problems: Problem[]): Stats {
  const byQid = new Map(problems.map((p) => [p.id, p]))
  const total = state.attempts.length
  const correct = state.attempts.filter((a) => a.correct).length
  const accuracy = total ? Math.round((correct / total) * 100) : 0
  const solved = new Set(state.attempts.map((a) => a.qid)).size

  const days = new Set(state.attempts.map((a) => dayKey(a.at)))
  const today = new Date()
  const cursor = new Date(today.getTime())
  if (!days.has(dayKey(cursor.getTime()))) cursor.setDate(cursor.getDate() - 1)
  let streak = 0
  while (days.has(dayKey(cursor.getTime()))) {
    streak += 1
    cursor.setDate(cursor.getDate() - 1)
  }

  const week: DayStat[] = []
  for (let i = 6; i >= 0; i--) {
    const d = new Date(today.getTime())
    d.setDate(d.getDate() - i)
    const key = dayKey(d.getTime())
    const list = state.attempts.filter((a) => dayKey(a.at) === key)
    week.push({
      key,
      label: `${d.getMonth() + 1}/${d.getDate()}`,
      total: list.length,
      wrong: list.filter((a) => !a.correct).length
    })
  }

  const topicMap = new Map<string, TopicStat>()
  problems.forEach((p) => {
    if (!topicMap.has(p.topic)) topicMap.set(p.topic, { topic: p.topic, total: 0, wrong: 0, todo: 0 })
  })
  state.attempts.forEach((a) => {
    const p = byQid.get(a.qid)
    if (!p) return
    const item = topicMap.get(p.topic)
    if (!item) return
    item.total += 1
    if (!a.correct) item.wrong += 1
  })
  state.wrongs.forEach((w) => {
    const p = byQid.get(w.qid)
    if (!p || w.status !== 'todo') return
    const item = topicMap.get(p.topic)
    if (item) item.todo += 1
  })

  const typeMap = new Map<string, TypeStat>()
  state.wrongs.forEach((w) => {
    const p = byQid.get(w.qid)
    if (!p) return
    const item = typeMap.get(p.type)
    if (item) item.count += 1
    else typeMap.set(p.type, { type: p.type, count: 1 })
  })

  const recentWrongs = [...state.wrongs].sort((a, b) => b.lastAt - a.lastAt)

  return {
    total,
    correct,
    accuracy,
    solved,
    streak,
    todayCount: state.attempts.filter((a) => dayKey(a.at) === dayKey(Date.now())).length,
    todoCount: state.wrongs.filter((w) => w.status === 'todo').length,
    days: week,
    topics: [...topicMap.values()],
    types: [...typeMap.values()],
    recentWrongs
  }
}
