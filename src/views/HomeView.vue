<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { problems } from '../data/problems'
import { usePracticeStore } from '../stores/practice'
import PracticeSheet from '../components/PracticeSheet.vue'
import SubjectSwitch from '../components/SubjectSwitch.vue'
import type { Problem } from '../types'

const store = usePracticeStore()
const router = useRouter()

const sheet = ref(false)
const current = ref<Problem>(problems[0])
const list = computed(() => store.subjectProblems)
const info = computed(() => store.subjectInfo)

onMounted(() => store.init())

function practice(p: Problem) {
  current.value = p
  sheet.value = true
}

function goLesson() {
  sheet.value = false
  router.push('/problem/' + current.value.id)
}
</script>

<template>
  <q-page class="page">
    <div class="page-scroll">
      <header class="page-hd">
        <div>
          <div class="eyebrow">{{ info.en }} · 错题练习</div>
          <h1>{{ info.label }} · 今天练一道</h1>
          <p class="sub">{{ info.intro }}</p>
        </div>
      </header>

      <div class="subj-row">
        <SubjectSwitch />
        <span class="subj-count">{{ list.length }} 道题</span>
      </div>

      <div class="stat-strip">
        <button type="button" @click="router.push('/stats')">
          <span class="v">{{ store.stats.total }}</span>
          <span class="k">做题次数</span>
        </button>
        <button type="button" @click="router.push('/stats')">
          <span class="v">{{ store.stats.accuracy }}<small style="font-size: 12px">%</small></span>
          <span class="k">正确率</span>
        </button>
        <button type="button" @click="router.push('/wrongs')">
          <span class="v">{{ store.stats.todoCount }}</span>
          <span class="k">待复习</span>
        </button>
      </div>

      <div v-if="!list.length" class="card card-wide empty">
        <q-icon name="translate" size="32px" color="grey-4" />
        <div class="empty-t">{{ info.label }}还没有题目</div>
        <div class="empty-s">
          这一科先空着，不硬凑题。等把 {{ info.label }} 的题目照片导进来，它就会出现在这里。
        </div>
        <q-btn outline rounded color="grey-8" label="先看数学" @click="store.setSubject('math')" />
      </div>

      <div v-else class="span2 stack">
        <article v-for="p in list" :key="p.id" class="prob-card">
          <div class="row1">
            <span class="tag">{{ p.no }}</span>
            <div class="prob-main">
              <h3>{{ p.title }}</h3>
              <p class="sub">{{ p.subtitle }}</p>
              <div class="meta">
                <span class="pill plain">{{ p.topic }}</span>
                <span class="pill">{{ p.type }}</span>
                <span v-if="store.statusOf(p.id) === 'todo'" class="pill todo">错题待复习</span>
                <span v-else-if="store.statusOf(p.id) === 'done'" class="pill done">已订正</span>
                <span v-else class="pill">还没做过</span>
              </div>
            </div>
          </div>
          <div class="acts">
            <q-btn class="grow" unelevated rounded color="primary" label="做一做" @click="practice(p)" />
            <q-btn class="grow" outline rounded color="grey-8" label="看讲解" @click="router.push('/problem/' + p.id)" />
          </div>
        </article>
      </div>

      <div class="foot-note">
        做完会自动记进「概览」，做错的题会进「错题集」，可以反复再练。数学和英语的统计分开算。
      </div>
    </div>

    <PracticeSheet :problem="current" :open="sheet" via="home" @close="sheet = false" @lesson="goLesson" />
  </q-page>
</template>
