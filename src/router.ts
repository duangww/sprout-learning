import { createRouter, createWebHashHistory } from 'vue-router'

const router = createRouter({
  history: createWebHashHistory(),
  routes: [
    { path: '/', name: 'home', component: () => import('./views/HomeView.vue') },
    { path: '/problem/:id', name: 'problem', component: () => import('./views/ProblemView.vue') },
    { path: '/wrongs', name: 'wrongs', component: () => import('./views/WrongsView.vue') },
    { path: '/stats', name: 'stats', component: () => import('./views/StatsView.vue') },
    { path: '/:pathMatch(.*)*', redirect: '/' }
  ],
  scrollBehavior: () => ({ top: 0 })
})

router.afterEach((to) => {
  const names: Record<string, string> = {
    home: '题库',
    problem: '讲解',
    wrongs: '错题集',
    stats: '复习概览'
  }
  const name = names[String(to.name)] || '错题练习'
  document.title = name + ' · 小学数学错题练习'
})

export default router
