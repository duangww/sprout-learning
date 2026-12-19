<script setup lang="ts">
import { computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { Dialog, Notify } from 'quasar'
import type { EChartsOption } from 'echarts'
import EChart from '../components/EChart.vue'
import SubjectSwitch from '../components/SubjectSwitch.vue'
import { problemMap } from '../data/problems'
import { formatClock } from '../data/stats'
import { usePracticeStore } from '../stores/practice'

const store = usePracticeStore()
const router = useRouter()

const palette = ['#f2822f', '#2f7fd6', '#1f9d6b', '#e2483d', '#8a6fd1']

onMounted(() => store.init())

const stats = computed(() => store.stats)

const trendOption = computed<EChartsOption>(() => ({
  grid: { left: 2, right: 8, top: 26, bottom: 2, containLabel: true },
  tooltip: {
    trigger: 'axis',
    axisPointer: { type: 'shadow' },
    backgroundColor: 'rgba(36,49,61,.92)',
    borderWidth: 0,
    textStyle: { color: '#fff', fontSize: 11 }
  },
  legend: {
    top: 0,
    left: 0,
    itemWidth: 8,
    itemHeight: 8,
    itemGap: 10,
    textStyle: { fontSize: 10, color: '#8d9aa6' }
  },
  xAxis: {
    type: 'category',
    data: stats.value.days.map((d) => d.label),
    axisLine: { lineStyle: { color: '#efe2d2' } },
    axisTick: { show: false },
    axisLabel: { fontSize: 10, color: '#9aa6b1' }
  },
  yAxis: {
    type: 'value',
    minInterval: 1,
    splitLine: { lineStyle: { color: '#f6ece0' } },
    axisLabel: { fontSize: 10, color: '#9aa6b1' }
  },
  series: [
    {
      name: '答对',
      type: 'bar',
      stack: 'sum',
      barWidth: 14,
      data: stats.value.days.map((d) => d.total - d.wrong),
      itemStyle: { color: '#1f9d6b' }
    },
    {
      name: '做错',
      type: 'bar',
      stack: 'sum',
      barWidth: 14,
      data: stats.value.days.map((d) => d.wrong),
      itemStyle: { color: '#e2483d', borderRadius: [4, 4, 0, 0] }
    }
  ]
}))

const topicOption = computed<EChartsOption>(() => ({
  grid: { left: 2, right: 26, top: 6, bottom: 2, containLabel: true },
  tooltip: {
    trigger: 'axis',
    axisPointer: { type: 'shadow' },
    backgroundColor: 'rgba(36,49,61,.92)',
    borderWidth: 0,
    textStyle: { color: '#fff', fontSize: 11 }
  },
  xAxis: {
    type: 'value',
    minInterval: 1,
    splitLine: { lineStyle: { color: '#f6ece0' } },
    axisLabel: { fontSize: 10, color: '#9aa6b1' }
  },
  yAxis: {
    type: 'category',
    data: stats.value.topics.map((t) => t.topic),
    axisLine: { show: false },
    axisTick: { show: false },
    axisLabel: { fontSize: 11, color: '#5b6b7a', fontWeight: 'bold' }
  },
  series: [
    {
      name: '做错次数',
      type: 'bar',
      barWidth: 16,
      data: stats.value.topics.map((t) => t.wrong),
      itemStyle: { color: '#f2822f', borderRadius: [0, 8, 8, 0] },
      label: { show: true, position: 'right', fontSize: 11, color: '#a35a12', fontWeight: 'bold' }
    }
  ]
}))

const typeOption = computed<EChartsOption>(() => ({
  tooltip: {
    trigger: 'item',
    backgroundColor: 'rgba(36,49,61,.92)',
    borderWidth: 0,
    textStyle: { color: '#fff', fontSize: 11 },
    formatter: '{b}：{c} 道（{d}%）'
  },
  color: palette,
  series: [
    {
      type: 'pie',
      radius: ['54%', '78%'],
      center: ['50%', '50%'],
      avoidLabelOverlap: true,
      label: { show: false },
      labelLine: { show: false },
      itemStyle: { borderColor: '#fff', borderWidth: 2 },
      data: stats.value.types.map((t) => ({ name: t.type, value: t.count }))
    }
  ]
}))

const topicHeight = computed(() => Math.max(90, stats.value.topics.length * 46 + 26))

function pickTopic(params: Record<string, unknown>) {
  const name = params.name
  if (typeof name === 'string' && name) router.push({ path: '/wrongs', query: { topic: name } })
}

function pickType(params: Record<string, unknown>) {
  const name = params.name
  if (typeof name === 'string' && name) router.push({ path: '/wrongs', query: { type: name } })
}

function confirmClear() {
  Dialog.create({
    title: '清空所有记录？',
    message: '做题次数、正确率和错题都会一起清空，无法恢复。',
    ok: { label: '清空', color: 'negative', unelevated: true, rounded: true },
    cancel: { label: '再想想', flat: true, rounded: true }
  }).onOk(async () => {
    await store.clearAll()
    Notify.create({ message: '记录已清空' })
  })
}
</script>

<template>
  <q-page class="page">
    <div class="page-scroll">
      <header class="page-hd">
        <div>
          <div class="eyebrow">{{ store.subjectInfo.en }} · Review</div>
          <h1>{{ store.subjectInfo.label }} · 复习概览</h1>
          <p class="sub">只统计 {{ store.subjectInfo.label }} 的题目；点图表就能跳到对应的错题。</p>
        </div>
      </header>

      <div class="subj-row">
        <SubjectSwitch />
        <span class="subj-count">{{ store.subjectProblems.length }} 道题</span>
      </div>

      <div class="kpi-grid">
        <div class="kpi">
          <div class="ic">
            <q-icon name="menu_book" size="20px" />
          </div>
          <div class="grow">
            <div class="num">{{ stats.total }}</div>
            <div class="lab">做题次数</div>
          </div>
        </div>

        <div class="kpi">
          <div class="ring" :style="{ '--p': stats.accuracy }"><span>{{ stats.accuracy }}%</span></div>
          <div class="grow">
            <div class="num">{{ stats.correct }}<small> / {{ stats.total }}</small></div>
            <div class="lab">答对题数</div>
          </div>
        </div>

        <div class="kpi">
          <div class="ic green"><q-icon name="local_fire_department" size="20px" /></div>
          <div class="grow">
            <div class="num">{{ stats.streak }}<small>天</small></div>
            <div class="lab">连续练习</div>
          </div>
        </div>

        <div class="kpi">
          <div class="ic red"><q-icon name="error_outline" size="20px" /></div>
          <div class="grow">
            <div class="num">{{ stats.todoCount }}</div>
            <div class="lab">错题待复习</div>
          </div>
        </div>
      </div>

      <div v-if="!stats.total" class="card card-wide empty">
        <q-icon name="insights" size="34px" color="grey-4" />
        <div>还没有做题记录，先做一道题，这里就会有数据</div>
        <q-btn unelevated rounded color="primary" label="去题库做题" @click="router.push('/')" />
      </div>

      <template v-else>
        <section class="card card-wide">
          <div class="card-hd">
            <h3>最近 7 天</h3>
            <span class="card-sub" style="margin: 0">今天 {{ stats.todayCount }} 题</span>
          </div>
          <div class="chart-scroll">
            <div class="chart-inner">
              <EChart :option="trendOption" :height="160" />
            </div>
          </div>
        </section>

        <section class="card">
          <div class="card-hd">
            <h3>按知识点看错题</h3>
            <button type="button" class="more" @click="router.push('/wrongs')">错题集 ›</button>
          </div>
          <p class="card-sub">点一下条形图，就能看到这个知识点下的错题</p>
          <EChart :option="topicOption" :height="topicHeight" @select="pickTopic" />
        </section>

        <section class="card">
          <div class="card-hd">
            <h3>错题题型分布</h3>
            <span class="card-sub" style="margin: 0">共 {{ stats.recentWrongs.length }}</span>
          </div>
          <div v-if="stats.types.length" class="type-box">
            <EChart :option="typeOption" :height="150" style="flex: 1 1 auto; min-width: 0" @select="pickType" />
            <ul class="type-legend">
              <li v-for="(t, i) in stats.types" :key="t.type">
                <i :style="{ background: palette[i % palette.length] }"></i>
                <span>{{ t.type }}</span>
                <b>{{ t.count }}</b>
              </li>
            </ul>
          </div>
          <div v-else class="chart-empty">还没有错题，继续保持</div>
        </section>

        <section class="card card-wide">
          <div class="card-hd">
            <h3>最近的错题</h3>
            <button type="button" class="more" @click="router.push('/wrongs')">全部 ›</button>
          </div>
          <div v-if="stats.recentWrongs.length" class="stack">
            <button
              v-for="w in stats.recentWrongs.slice(0, 3)"
              :key="w.qid"
              type="button"
              class="mini-row"
              @click="router.push({ path: '/problem/' + w.qid, query: { practice: '1' } })"
            >
              <i class="dot" :class="{ done: w.status === 'done' }"></i>
              <span class="t">
                {{ problemMap.get(w.qid)?.title }}
                <span>
                  错过 {{ w.count }} 次 · 最近 {{ formatClock(w.lastAt) }} ·
                  {{ w.status === 'todo' ? '待复习' : '已掌握' }}
                </span>
              </span>
              <span class="go">›</span>
            </button>
          </div>
          <div v-else class="chart-empty">暂时没有错题，很棒</div>
        </section>
      </template>

      <div class="data-note">
        <b>记录存在哪？</b> 网页版在这台设备浏览器里；本地起服务时写进项目 data 目录的 SQLite 数据库。
        换设备不会自动同步。
      </div>

      <button class="danger-btn" type="button" @click="confirmClear">清空所有记录</button>
    </div>
  </q-page>
</template>
