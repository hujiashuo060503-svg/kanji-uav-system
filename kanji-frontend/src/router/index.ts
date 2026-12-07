import { createRouter, createWebHistory, type RouteRecordRaw } from 'vue-router'
import { ElMessage } from 'element-plus'
import Layout from '@/views/Layout.vue'
import type { UserProfile } from '@/types/api'

const routes: RouteRecordRaw[] = [
  {
    path: '/',
    component: Layout,
    children: [
      { path: '', name: 'Home', component: () => import('@/views/HomeView.vue') },
      { path: 'media/:id', name: 'MediaDetail', component: () => import('@/views/MediaDetailView.vue') },
      { path: 'map', name: 'MapFootprint', component: () => import('@/views/MapFootprintView.vue') },
      { path: 'spots', name: 'SpotList', component: () => import('@/views/SpotListView.vue') },
      { path: 'spots/:id', name: 'SpotDetail', component: () => import('@/views/SpotDetailView.vue') },
      { path: 'albums', name: 'AlbumList', component: () => import('@/views/AlbumListView.vue') },
      { path: 'albums/:id', name: 'AlbumDetail', component: () => import('@/views/AlbumDetailView.vue') },
      { path: 'upload', name: 'Upload', meta: { requiresAuth: true }, component: () => import('@/views/UploadView.vue') },
      { path: 'my', name: 'MySpace', meta: { requiresAuth: true }, component: () => import('@/views/MySpaceView.vue') },
      {
        path: 'admin',
        name: 'AdminDashboard',
        meta: { requiresAuth: true, requiresAdmin: true },
        component: () => import('@/views/admin/AdminDashboardView.vue')
      }
    ]
  },
  {
    path: '/login',
    name: 'Login',
    component: () => import('@/views/LoginView.vue')
  }
]

const router = createRouter({
  history: createWebHistory(),
  routes
})

router.beforeEach((to) => {
  const token = localStorage.getItem('kanji_token')
  let user: UserProfile | null = null
  try {
    user = JSON.parse(localStorage.getItem('kanji_user') || 'null') as UserProfile | null
  } catch {
    user = null
  }

  if (to.meta.requiresAuth && !token) {
    ElMessage.warning('请先登录后再访问该页面')
    return '/login'
  }
  if (to.meta.requiresAdmin && user?.role !== 'ADMIN') {
    ElMessage.error('仅管理员可访问后台管理中心')
    return '/'
  }
  return true
})

export default router
