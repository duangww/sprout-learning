<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { Notify, useQuasar } from 'quasar'
import type { Choice, Problem } from '../types'
import { usePracticeStore } from '../stores/practice'

const props = defineProps<{
  problem: Problem
  open: boolean
  via?: string
}>()

const emit = defineEmits<{
  (e: 'close'): void
  (e: 'lesson'): void
}>()

const $q = useQuasar()
const store = usePracticeStore()

const phase = ref<'quiz' | 'result'>('quiz')
const picked = ref<string | null>(null)
const correct = ref(false)
const fixed = ref(false)
const wrongAdded = ref(false)
const ms = ref(0)
const busy = ref(false)

let startedAt = 0

const answer = computed(() => props.problem.choices.find((c) => c.ok))
const seconds = computed(() => Math.max(1, Math.round(ms.value / 1000)))
const isWide = computed(() => $q.screen.width >= 768)

function reset() {
  phase.value = 'quiz'
  picked.value = null
  correct.value = false
  fixed.value = false
  wrongAdded.value = false
  ms.value = 0
  startedAt = performance.now()
}

watch(
  () => props.open,
  (open) => {
    if (open) reset()
  },
  { immediate: true }
)

function onModel(v: boolean) {
  if (!v) emit('close')
}

function choose(c: Choice) {
  if (phase.value !== 'quiz') return
  picked.value = c.v
}

async function submit() {
  if (!picked.value || busy.value) return
  busy.value = true
  const choice = picked.value
  const ok = props.problem.choices.find((c) => c.v === choice)?.ok === true
  ms.value = Math.round(performance.now() - startedAt)
  correct.value = ok
  try {
    const result = await store.record({
      qid: props.problem.id,
      choice,
      correct: ok,
      ms: ms.value,
      via: props.via || 'lesson'
    })
    fixed.value = result.fixed
    wrongAdded.value = !ok && !!result.wrong
  } catch {
    wrongAdded.value = !ok
  } finally {
    busy.value = false
    phase.value = 'result'
    Notify.create({ message: ok ? '答对了，记录已保存' : '已加入错题集' })
  }
}
</script>

<template>
  <q-dialog
    :model-value="open"
    :position="isWide ? 'standard' : 'bottom'"
    transition-show="slide-up"
    transition-hide="slide-down"
    @update:model-value="onModel"
  >
    <q-card class="sheet-card" :class="{ 'sheet-card-mobile': !isWide }">
      <q-card-section class="stack">
        <div class="sheet-title">
          {{ phase === 'quiz' ? '做一做 · 把答案选出来' : '这一题的结果' }}
        </div>

        <div class="sheet-q">
          <div class="no">{{ problem.no }} · {{ problem.topic }}</div>
          <div class="txt">{{ problem.title }}</div>
          <div class="tip">{{ problem.subtitle }}。先想清楚「一块阴影怎么来」，再选答案。</div>
        </div>

        <div v-if="phase === 'quiz'" class="choices">
          <button
            v-for="c in problem.choices"
            :key="c.v"
            type="button"
            class="choice"
            :class="{ on: picked === c.v }"
            @click="choose(c)"
          >
            {{ c.v }}
            <small>{{ problem.unit }}</small>
          </button>
        </div>

        <template v-if="phase === 'quiz'">
          <q-btn unelevated rounded color="primary" label="提交答案" :disable="!picked" :loading="busy" @click="submit" />
          <q-btn flat rounded color="grey-8" label="先不做" @click="emit('close')" />
        </template>

        <template v-else>
          <div class="result" :class="{ bad: !correct }">
            <div class="mark">{{ correct ? '✓' : '×' }}</div>
            <div>
              <div class="ttl">{{ correct ? '做对了' : '还差一点' }}</div>
              <div class="dsc">
                你选的是 <b>{{ picked }}</b> {{ problem.unit }}，用时 <b>{{ seconds }} 秒</b>；正确答案是
                <b>{{ answer?.v }}</b> {{ problem.unit }}。
                <template v-if="!correct && wrongAdded">这一题已经自动放进错题集，稍后可以「再练一次」。</template>
                <template v-if="correct && fixed">这道题从「待复习」里划掉了，标记为已掌握。</template>
              </div>
            </div>
          </div>

          <div class="choices" aria-hidden="true">
            <button
              v-for="c in problem.choices"
              :key="c.v"
              type="button"
              class="choice"
              :class="{ right: c.ok, wrongpick: picked === c.v && !c.ok }"
              disabled
            >
              {{ c.v }}
              <small>{{ problem.unit }}</small>
            </button>
          </div>

          <q-btn unelevated rounded color="primary" label="看这一步的讲解" @click="emit('lesson')" />
          <q-btn flat rounded color="grey-8" label="再练一次" @click="reset" />
          <q-btn flat rounded color="grey-8" label="回到题目" @click="emit('close')" />
        </template>
      </q-card-section>
    </q-card>
  </q-dialog>
</template>
