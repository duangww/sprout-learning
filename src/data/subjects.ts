export type SubjectCode = 'math' | 'eng'

export interface SubjectMeta {
  code: SubjectCode
  /** 中文名，界面上直接显示 */
  label: string
  /** 英文名，用在 eyebrow 这种小标上 */
  en: string
  /** 科目图标（Material 图标名） */
  icon: string
  /** 首页副标题 */
  intro: string
}

/** 目前只有数学、英语两科；加科目就在这张表和 taxonomy.json 里同时加 */
export const subjects: SubjectMeta[] = [
  {
    code: 'math',
    label: '数学',
    en: 'Math',
    icon: 'calculate',
    intro: '阴影面积、多圆重叠，一道一道弄明白。'
  },
  {
    code: 'eng',
    label: '英语',
    en: 'English',
    icon: 'translate',
    intro: '英语题还没攒够，先专心数学；有照片放进来就会出现在这里。'
  }
]

export function subjectMeta(code: SubjectCode): SubjectMeta {
  return subjects.find((s) => s.code === code) ?? subjects[0]
}
