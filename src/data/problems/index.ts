import type { Problem } from '../../types'
import { p3Shadow } from './p3-shadow'
import { p2Overlap } from './p2-overlap'

/**
 * 题库入口：加一道题 = 新增一个数据文件 + 在这里挂上。
 * 页面组件（讲解模板、练习弹层、错题集、概览）都按字段通用，不需要改。
 */
export const problems: Problem[] = [p3Shadow, p2Overlap]

export const problemMap = new Map(problems.map((p) => [p.id, p]))

export function getProblem(id: string | string[] | undefined): Problem | undefined {
  if (typeof id !== 'string') return undefined
  return problemMap.get(id)
}

export { p3Shadow, p2Overlap }
