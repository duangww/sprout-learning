<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { Notify, useQuasar } from 'quasar'
import { problemMap } from '../data/problems'
import { formatClock } from '../data/stats'
import { usePracticeStore } from '../stores/practice'
import SubjectSwitch from '../components/SubjectSwitch.vue'
import type { WrongItem } from '../types'

const store = usePracticeStore()
const route = useRoute()
const router = useRouter()
const $q = useQuasar()

const filter = ref<'all' | 'todo' | 'done'>('all')
const topicFilter = ref('')
const typeFilter = ref('')

watch(
  () => route.query,
  (q) => {
    topicFilter.value = typeof q.topic === 'string' ? q.topic : ''
    typeFilter.value = typeof q.type === 'string' ? q.type : ''
  },
  { immediate: true }
)

onMounted(() => store.init())

const all = computed(() =>
  store.state.wrongs
    .map((w) => ({ wrong: w, problem: problemMap.get(w.qid) }))
    .filter((x) => x.problem && x.problem.subject === store.subject)
    .sort((a, b) => b.wrong.lastAt - a.wrong.lastAt)
)

const filtered = computed(() =>
  all.value.filter(({ wrong, problem }) => {
    if (filter.value !== 'all' && wrong.status !== filter.value) return false
    if (topicFilter.value && problem!.topic !== topicFilter.value) return false
    if (typeFilter.value && problem!.type !== typeFilter.value) return false
    return true
  })
)

const groups = computed(() => {
  const map = new Map<string, typeof filtered.value>()
  filtered.value.forEach((row) => {
    const topic = row.problem!.topic
    const list = map.get(topic)
    if (list) list.push(row)
    else map.set(topic, [row])
  })
  return [...map.entries()]
})

const counts = computed(() => ({
  all: all.value.length,
  todo: all.value.filter((x) => x.wrong.status === 'todo').length,
  done: all.value.filter((x) => x.wrong.status === 'done').length
}))

const hasFilter = computed(() => !!topicFilter.value || !!typeFilter.value)
const showTable = computed(() => $q.screen.width >= 1024)

const columns = [
  { name: 'title', label: '题目', field: 'title', align: 'left' as const, sortable: true },
  { name: 'topic', label: '知识点', field: 'topic', align: 'left' as const, sortable: true },
  { name: 'count', label: '错过', field: 'count', align: 'center' as const, sortable: true },
  { name: 'lastAt', label: '最近', field: 'lastAt', align: 'left' as const, sortable: true },
  { name: 'status', label: '状态', field: 'status', align: 'center' as const },
  { name: 'actions', label: '操作', field: 'qid', align: 'right' as const }
]

const tableRows = computed(() =>
  filtered.value.map(({ wrong, problem }) => ({
    qid: wrong.qid,
    title: `${problem!.no} · ${problem!.title}`,
    topic: problem!.topic,
    count: wrong.count,
    lastAt: formatClock(wrong.lastAt),
    status: wrong.status === 'todo' ? '待复习' : '已掌握',
    statusRaw: wrong.status,
    lastChoice: wrong.lastChoice
  }))
)

function clearFilter() {
  router.replace('/wrongs')
}

function retry(wrong: { qid: string }) {
  router.push({ path: '/problem/' + wrong.qid, query: { practice: '1' } })
}

function lesson(wrong: { qid: string }) {
  router.push('/problem/' + wrong.qid)
}

async function toggle(wrong: WrongItem) {
  const next = wrong.status === 'todo' ? 'done' : 'todo'
  await store.setStatus(wrong.qid, next)
  Notify.create({ message: next === 'done' ? '已标记为掌握' : '已放回待复习' })
}
</script>

<template>
  <q-page class="page">
    <div class="page-scroll">
      <header class="page-hd">
        <div>
          <div class="eyebrow">{{ store.subjectInfo.en }} · Wrong Book</div>
          <h1>{{ store.subjectInfo.label }} · 错题集</h1>
          <p class="sub">按知识点归类，做对一次就自动划掉。</p>
        </div>
      </header>

      <div class="subj-row">
        <SubjectSwitch />
        <span class="subj-count">{{ counts.all }} 道错题</span>
      </div>

      <div class="seg">
        <button type="button" :class="{ on: filter === 'all' }" @click="filter = 'all'">
          全部<span class="n">{{ counts.all }}</span>
        </button>
        <button type="button" :class="{ on: filter === 'todo' }" @click="filter = 'todo'">
          待复习<span class="n">{{ counts.todo }}</span>
        </button>
        <button type="button" :class="{ on: filter === 'done' }" @click="filter = 'done'">
          已掌握<span class="n">{{ counts.done }}</span>
        </button>
      </div>

      <div v-if="hasFilter" class="rowx span2">
        <span class="pill todo">筛选：{{ topicFilter || typeFilter }}</span>
        <q-btn flat dense no-caps color="primary" label="清除筛选" @click="clearFilter" />
      </div>

      <div v-if="!all.length" class="card card-wide empty">
        <q-icon name="task_alt" size="34px" color="grey-4" />
        <div>还没有错题，做错的题会自动出现在这里</div>
        <q-btn unelevated rounded color="primary" label="去做一道题" @click="router.push('/')" />
      </div>

      <div v-else-if="!filtered.length" class="card card-wide empty">
        <div>{{ filter === 'done' ? '还没有已掌握的题' : '这个分类下暂时没有错题' }}</div>
        <q-btn outline rounded color="grey-8" label="看全部错题" @click="clearFilter" />
      </div>

      <template v-else>
        <q-table
          v-if="showTable"
          class="wrong-table card-wide"
          flat
          bordered
          dense
          wrap-cells
          :rows="tableRows"
          :columns="columns"
          row-key="qid"
          :pagination="{ rowsPerPage: 0 }"
          hide-pagination
        >
          <template #body-cell-status="props">
            <q-td :props="props">
              <span class="pill" :class="props.row.statusRaw === 'todo' ? 'todo' : 'done'">{{ props.value }}</span>
            </q-td>
          </template>
          <template #body-cell-actions="props">
            <q-td :props="props">
              <q-btn dense flat no-caps color="primary" label="再练" @click="retry(props.row)" />
              <q-btn dense flat no-caps color="grey-8" label="讲解" @click="lesson(props.row)" />
            </q-td>
          </template>
        </q-table>

        <template v-else>
          <section v-for="[topic, rows] in groups" :key="topic" class="span2 stack">
            <div class="wrong-group-hd">
              <span class="t">{{ topic }}</span>
              <span class="n">{{ rows.length }} 道</span>
            </div>

            <div class="list-stack">
              <article v-for="row in rows" :key="row.wrong.qid" class="wrong-card">
                <div class="top">
                  <h4>{{ row.problem!.no }} · {{ row.problem!.title }}</h4>
                  <span class="pill" :class="row.wrong.status === 'todo' ? 'todo' : 'done'">
                    {{ row.wrong.status === 'todo' ? '待复习' : '已掌握' }}
                  </span>
                </div>

                <div class="meta">
                  错过 <b>{{ row.wrong.count }}</b> 次 · 最近 {{ formatClock(row.wrong.lastAt) }}<br />
                  上次选的答案：<b>{{ row.wrong.lastChoice }}</b> {{ row.problem!.unit }} · 正确答案：
                  {{ row.problem!.answerText }}
                </div>

                <div class="acts">
                  <q-btn class="grow" dense unelevated rounded color="primary" label="再练一次" @click="retry(row.wrong)" />
                  <q-btn class="grow" dense outline rounded color="grey-8" label="看讲解" @click="lesson(row.wrong)" />
                  <q-btn
                    class="grow"
                    dense
                    flat
                    rounded
                    color="grey-8"
                    :label="row.wrong.status === 'todo' ? '标记已掌握' : '放回待复习'"
                    @click="toggle(row.wrong)"
                  />
                </div>
              </article>
            </div>
          </section>
        </template>
      </template>

      <div class="data-note">
        <b>记录存在哪？</b> 网页版存在这台设备的浏览器里（iPad 上就是 Safari 本地存储），换设备不同步；
        用本地服务运行时，记录会写进项目 data 目录下的 SQLite 数据库。
      </div>
    </div>
  </q-page>
</template>
