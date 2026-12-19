<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { useQuasar } from 'quasar'
import { usePracticeStore } from './stores/practice'

const route = useRoute()
const $q = useQuasar()
const store = usePracticeStore()

const isLesson = computed(() => route.path.startsWith('/problem'))
const isDesktop = computed(() => $q.screen.width >= 1280)

const items = [
  { to: '/', icon: 'menu_book', label: '题库', hint: '挑一道题' },
  { to: '/stats', icon: 'bar_chart', label: '概览', hint: '看进度' },
  { to: '/wrongs', icon: 'fact_check', label: '错题集', hint: '再练一次' }
]
</script>

<template>
  <q-layout view="hHh Lpr fFf">
    <q-drawer
      v-if="isDesktop"
      :model-value="true"
      behavior="desktop"
      :width="236"
      bordered
      class="app-drawer"
      :content-style="{ background: 'transparent' }"
    >
      <div class="drawer-inner column">
        <div class="brand">
          <span class="logo">{{ store.subjectInfo.code === 'eng' ? 'E' : '3' }}</span>
          <div class="brand-txt">
            <b>{{ store.subjectInfo.label }}错题练习</b>
            <small>{{ store.subjectInfo.en }} · 六年级</small>
          </div>
        </div>

        <nav class="side-nav">
          <router-link
            v-for="item in items"
            :key="item.to"
            :to="item.to"
            class="side-item"
            active-class="side-item-on"
          >
            <q-icon :name="item.icon" size="20px" />
            <span class="t">{{ item.label }}</span>
            <span class="h">{{ item.hint }}</span>
          </router-link>
        </nav>

        <div class="side-foot">
          做题记录自动保存，做错的题自动进错题集；可以反复「再练一次」。
        </div>
      </div>
    </q-drawer>

    <q-page-container class="app-main">
      <router-view />
    </q-page-container>

    <q-footer v-if="!isLesson" class="app-footer">
      <q-tabs
        no-caps
        active-color="primary"
        indicator-color="transparent"
        class="app-tabs"
        align="justify"
        narrow-indicator
      >
        <q-route-tab v-for="item in items" :key="item.to" :to="item.to" :label="item.label" :icon="item.icon" />
      </q-tabs>
    </q-footer>
  </q-layout>
</template>
