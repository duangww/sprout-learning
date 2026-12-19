<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { getProblem } from '../data/problems'
import { figures } from '../components/figures'
import PracticeSheet from '../components/PracticeSheet.vue'

const route = useRoute()
const router = useRouter()

const problem = computed(() => getProblem(route.params.id))
const figure = computed(() => (problem.value ? figures[problem.value.figure] : null))
const steps = computed(() => problem.value?.steps ?? [])
const cur = ref(0)
const sheetOpen = ref(false)
const via = ref('lesson')

const step = computed(() => steps.value[cur.value])
const isLast = computed(() => cur.value === steps.value.length - 1)

const panel = ref<HTMLElement | null>(null)
const stageEl = ref<HTMLElement | null>(null)

function go(i: number) {
  const max = steps.value.length - 1
  cur.value = Math.max(0, Math.min(max, i))
  if (panel.value) panel.value.scrollTop = 0
}

function openPractice(from: string) {
  via.value = from
  sheetOpen.value = true
}

watch(
  () => route.query.practice,
  (v) => {
    if (v) openPractice('wrongs')
  }
)

onMounted(() => {
  if (route.query.practice) openPractice('wrongs')
  document.addEventListener('keydown', onKey)
  bindStage()
})

onBeforeUnmount(() => {
  document.removeEventListener('keydown', onKey)
  unbindStage()
})

function onKey(e: KeyboardEvent) {
  if (sheetOpen.value) return
  if (e.key === 'ArrowRight' || e.key === ' ') go(cur.value + 1)
  if (e.key === 'ArrowLeft') go(cur.value - 1)
}

// ---- 手势：左右滑动翻步、轻点图形进入下一步 ----
let sx = 0
let sy = 0
let st = 0
let moved = false
let tracking = false

function down(x: number, y: number) {
  sx = x
  sy = y
  st = Date.now()
  moved = false
  tracking = true
}
function move(x: number, y: number) {
  if (!tracking) return
  if (Math.abs(x - sx) > 12 || Math.abs(y - sy) > 14) moved = true
}
function up(x: number, y: number) {
  if (!tracking) return
  tracking = false
  const dx = x - sx
  const dy = y - sy
  if (Math.abs(dx) > 46 && Math.abs(dx) > Math.abs(dy)) {
    go(dx < 0 ? cur.value + 1 : cur.value - 1)
  } else if (!moved && Date.now() - st < 400) {
    go(cur.value + 1)
  }
}

function onTouchStart(e: TouchEvent) {
  down(e.touches[0].clientX, e.touches[0].clientY)
}
function onTouchMove(e: TouchEvent) {
  move(e.touches[0].clientX, e.touches[0].clientY)
}
function onTouchEnd(e: TouchEvent) {
  up(e.changedTouches[0].clientX, e.changedTouches[0].clientY)
}

function bindStage() {
  nextTick(() => {
    const el = stageEl.value
    if (!el) return
    el.addEventListener('touchstart', onTouchStart, { passive: true })
    el.addEventListener('touchmove', onTouchMove, { passive: true })
    el.addEventListener('touchend', onTouchEnd, { passive: true })
  })
}
function unbindStage() {
  const el = stageEl.value
  if (!el) return
  el.removeEventListener('touchstart', onTouchStart)
  el.removeEventListener('touchmove', onTouchMove)
  el.removeEventListener('touchend', onTouchEnd)
}

function onStageClick() {
  if (window.matchMedia('(hover:hover)').matches) go(cur.value + 1)
}

function backHome() {
  router.push('/')
}
</script>

<template>
  <q-page class="lesson-page">
  <div v-if="!problem" class="page-scroll">
    <div class="empty">
      <div class="big">?</div>
      没有找到这道题<br />
      <q-btn class="q-mt-md" outline rounded color="grey-8" label="回到题库" @click="backHome" />
    </div>
  </div>

  <div v-else class="app">
    <header class="hd">
      <button class="btn-ic" aria-label="返回题库" @click="backHome">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"
          stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="M14.5 5.5 8 12l6.5 6.5" />
        </svg>
      </button>
      <span class="tag">{{ problem.no }}</span>
      <div class="title-wrap">
        <h1>{{ problem.title }}</h1>
        <p class="sub">{{ problem.subtitle }}</p>
      </div>
      <button class="btn sm" @click="openPractice('lesson')">做一做</button>
    </header>

    <div class="bar">
      <q-linear-progress
        :value="(cur + 1) / steps.length"
        rounded
        instant-feedback
        size="5px"
        color="primary"
        track-color="grey-3"
      />
    </div>

    <div ref="stageEl" class="stage" @click="onStageClick">
      <component :is="figure" v-if="figure" :show="step?.show ?? []" :quiet="!!step?.quiet" />
    </div>

    <section ref="panel" class="panel" aria-live="polite">
      <template v-if="step">
        <div class="chip"><i></i>{{ step.chip }}</div>
        <h2>{{ step.title }}</h2>
        <ul class="pts">
          <li v-for="(b, k) in step.bullets" :key="k" :style="{ '--d': k * 80 + 'ms' }" v-html="b"></li>
        </ul>
        <div v-if="step.wrong" class="wrongcard">
          <span class="lab">草稿上被划掉的那一步</span>
          {{ step.wrong }}
          <svg class="redx" viewBox="0 0 100 100" aria-hidden="true">
            <path d="M6 92 L94 8" />
            <path d="M96 90 L2 10" />
          </svg>
        </div>
        <div
          class="formula"
          :class="{ bad: step.bad, hero: step.hero }"
          v-html="step.formula"
        ></div>
        <div v-if="step.note" class="note">{{ step.note }}</div>

        <div v-if="isLast" class="act-row">
          <button class="btn" style="flex: 1" @click="openPractice('lesson')">做一遍这道题</button>
          <button class="btn ghost" @click="backHome">回题库</button>
        </div>
      </template>
    </section>

    <nav class="nav">
      <button class="btn ghost" :disabled="cur === 0" aria-label="上一步" @click="go(cur - 1)">‹ 上一步</button>
      <div class="dots">
        <button
          v-for="(s, i) in steps"
          :key="i"
          :class="{ act: i === cur }"
          :aria-label="'第 ' + (i + 1) + ' 步'"
          @click="go(i)"
        ></button>
      </div>
      <button class="btn" :disabled="isLast" aria-label="下一步" @click="go(cur + 1)">
        {{ isLast ? '已经看完啦' : '下一步 ›' }}
      </button>
    </nav>
    <div class="hint">轻点图形 / 左右滑动，也能翻步</div>

    <PracticeSheet :problem="problem" :open="sheetOpen" :via="via" @close="sheetOpen = false"
      @lesson="sheetOpen = false" />
  </div>
  </q-page>
</template>
