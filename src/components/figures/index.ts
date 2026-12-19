import type { Component } from 'vue'
import P3ShadowFigure from './P3ShadowFigure.vue'
import P2OverlapFigure from './P2OverlapFigure.vue'

/** 图形组件注册表：题目数据里的 figure 字段对应这里的 key */
export const figures: Record<string, Component> = {
  'p3-shadow': P3ShadowFigure,
  'p2-overlap': P2OverlapFigure
}
