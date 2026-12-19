import type { Component } from 'vue'
import P3ShadowFigure from './P3ShadowFigure.vue'

/** 图形组件注册表：题目数据里的 figure 字段对应这里的 key */
export const figures: Record<string, Component> = {
  'p3-shadow': P3ShadowFigure
}
