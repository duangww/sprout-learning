export type WrongStatus = 'todo' | 'done'

import type { SubjectCode } from './data/subjects'

export type { SubjectCode }

export interface Step {
  chip: string
  title: string
  bullets: string[]
  show?: string[]
  quiet?: boolean
  hero?: boolean
  bad?: boolean
  wrong?: string
  formula?: string
  note?: string
}

export interface Choice {
  v: string
  ok?: boolean
}

export interface Problem {
  id: string
  /** 科目短码，与文件名里的科目一致：math / eng */
  subject: SubjectCode
  no: string
  title: string
  subtitle: string
  grade: string
  gradeCode?: string
  topic: string
  type: string
  unit: string
  figure: string
  choices: Choice[]
  answerText: string
  steps: Step[]
  /** 教材信息：版本、单元，先留空，等确认教材后再填 */
  textbook?: { version: string; unit: string }
  /** 原图文件名（按 math_g6_circle-area_0001.jpg 规则命名） */
  photo?: string
}

export interface Attempt {
  id: string
  qid: string
  at: number
  correct: boolean
  choice: string
  ms: number
  via: string
}

export interface WrongItem {
  qid: string
  count: number
  firstAt: number
  lastAt: number
  lastChoice: string
  status: WrongStatus
  fixedAt?: number
}

export interface PracticeState {
  version: 1
  attempts: Attempt[]
  wrongs: WrongItem[]
}

export interface DayStat {
  key: string
  label: string
  total: number
  wrong: number
}

export interface TopicStat {
  topic: string
  total: number
  wrong: number
  todo: number
}

export interface TypeStat {
  type: string
  count: number
}

export interface Stats {
  total: number
  correct: number
  accuracy: number
  solved: number
  streak: number
  todayCount: number
  todoCount: number
  days: DayStat[]
  topics: TopicStat[]
  types: TypeStat[]
  recentWrongs: WrongItem[]
}
