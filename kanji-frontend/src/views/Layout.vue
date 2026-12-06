<template>
  <el-container class="app-shell">
    <el-header class="top-nav" height="66px">
      <div class="nav-inner">
        <div class="brand" @click="router.push('/')">
          <div class="logo-mark" aria-hidden="true">
            <svg viewBox="0 0 36 36" width="32" height="32" fill="none">
              <rect width="36" height="36" rx="10" fill="url(#kanjiGrad)" />
              <circle cx="11" cy="11" r="3" stroke="#fff" stroke-width="1.8" />
              <circle cx="25" cy="11" r="3" stroke="#fff" stroke-width="1.8" />
              <circle cx="11" cy="25" r="3" stroke="#fff" stroke-width="1.8" />
              <circle cx="25" cy="25" r="3" stroke="#fff" stroke-width="1.8" />
              <path d="M13.5 13.5L22.5 22.5M22.5 13.5L13.5 22.5" stroke="#e0f2fe" stroke-width="1.8" stroke-linecap="round" />
              <circle cx="18" cy="18" r="3.4" fill="#fff" />
              <defs>
                <linearGradient id="kanjiGrad" x1="0" y1="0" x2="36" y2="36" gradientUnits="userSpaceOnUse">
                  <stop stop-color="#0284c7" />
                  <stop offset="1" stop-color="#0f172a" />
                </linearGradient>
              </defs>
            </svg>
          </div>
          <div class="brand-text">
            <span class="brand-logo">瞰迹</span>
            <span class="brand-sub">KANJI AERIAL</span>
          </div>
        </div>

        <el-menu mode="horizontal" :default-active="activeMenu" router :ellipsis="false" class="nav-menu">
          <el-menu-item index="/">
            <el-icon><Picture /></el-icon>
            <span>航拍广场</span>
          </el-menu-item>
          <el-menu-item index="/map">
            <el-icon><MapLocation /></el-icon>
            <span>航迹地图</span>
          </el-menu-item>
          <el-menu-item index="/spots">
            <el-icon><LocationInformation /></el-icon>
            <span>机位共享</span>
          </el-menu-item>
          <el-menu-item index="/albums">
            <el-icon><Collection /></el-icon>
            <span>航拍专辑</span>
          </el-menu-item>
          <el-menu-item v-if="userStore.userInfo?.role === 'ADMIN'" index="/admin">
            <el-icon><DataAnalysis /></el-icon>
            <span>后台管理</span>
          </el-menu-item>
        </el-menu>

        <div class="user-actions">
          <el-button type="primary" round class="upload-cta" @click="router.push('/upload')">
            <el-icon style="margin-right: 4px"><UploadFilled /></el-icon>
            发布作品
          </el-button>

          <template v-if="userStore.token">
            <el-dropdown trigger="click" @command="handleUserCommand">
              <div class="user-pill">
                <el-avatar :size="32" class="user-avatar">
                  {{ (userStore.userInfo?.nickname || '飞').slice(0, 1) }}
                </el-avatar>
                <div class="user-brief">
                  <span class="user-name">{{ userStore.userInfo?.nickname }}</span>
                  <span class="user-role">{{ userStore.userInfo?.role === 'ADMIN' ? '管理员' : '认证飞手' }}</span>
                </div>
                <el-icon class="caret"><ArrowDown /></el-icon>
              </div>
              <template #dropdown>
                <el-dropdown-menu>
                  <el-dropdown-item command="my">
                    <el-icon><User /></el-icon>个人中心与专辑
                  </el-dropdown-item>
                  <el-dropdown-item command="upload">
                    <el-icon><UploadFilled /></el-icon>上传航拍影像
                  </el-dropdown-item>
                  <el-dropdown-item v-if="userStore.userInfo?.role === 'ADMIN'" command="admin">
                    <el-icon><DataAnalysis /></el-icon>后台审核看板
                  </el-dropdown-item>
                  <el-dropdown-item divided command="logout">
                    <el-icon><SwitchButton /></el-icon>退出登录
                  </el-dropdown-item>
                </el-dropdown-menu>
              </template>
            </el-dropdown>
          </template>
          <el-button v-else round plain @click="router.push('/login')">登录 / 注册</el-button>
        </div>
      </div>
    </el-header>

    <el-main class="main-container">
      <router-view />
    </el-main>

    <el-footer class="app-footer" height="auto">
      <div class="footer-inner">
        <div class="footer-left">
          <span class="footer-brand">瞰迹 · 无人机航拍影像管理与共享系统</span>
          <span class="footer-sep">|</span>
          <span>EXIF/GPS 自动解析 · 版权水印保护 · 航迹地图 · 双图卷帘对比</span>
        </div>
        <div class="footer-right">Node.js + Vue.js + Element Plus + MySQL</div>
      </div>
    </el-footer>

    <el-backtop :right="28" :bottom="32" />
  </el-container>
</template>

<script setup>
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useUserStore } from '@/stores/user'

const route = useRoute()
const router = useRouter()
const userStore = useUserStore()

const activeMenu = computed(() => {
  if (route.path.startsWith('/spots')) return '/spots'
  if (route.path.startsWith('/albums')) return '/albums'
  if (route.path.startsWith('/media')) return '/'
  return route.path
})

function handleUserCommand(cmd) {
  if (cmd === 'my') router.push('/my')
  else if (cmd === 'upload') router.push('/upload')
  else if (cmd === 'admin') router.push('/admin')
  else if (cmd === 'logout') {
    userStore.logout()
    router.push('/')
  }
}
</script>

<style scoped>
.app-shell {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
}
.top-nav {
  position: sticky;
  top: 0;
  z-index: 200;
  background: rgba(255, 255, 255, 0.86);
  backdrop-filter: blur(14px);
  border-bottom: 1px solid rgba(226, 232, 240, 0.85);
  padding: 0 24px;
}
.nav-inner {
  max-width: 1320px;
  height: 100%;
  margin: 0 auto;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
}
.brand {
  display: flex;
  align-items: center;
  gap: 10px;
  cursor: pointer;
  flex-shrink: 0;
}
.brand-text {
  display: flex;
  flex-direction: column;
  line-height: 1.1;
}
.brand-logo {
  font-size: 20px;
  font-weight: 800;
  color: #0f172a;
  letter-spacing: 2px;
}
.brand-sub {
  font-size: 10px;
  font-weight: 600;
  color: #0284c7;
  letter-spacing: 1.5px;
  margin-top: 2px;
}
.nav-menu {
  border-bottom: none !important;
  background: transparent !important;
  flex: 1;
  justify-content: center;
}
:deep(.el-menu--horizontal > .el-menu-item) {
  border-bottom: 2px solid transparent;
  font-weight: 500;
  color: #334155;
  gap: 5px;
}
:deep(.el-menu--horizontal > .el-menu-item.is-active) {
  color: #0284c7 !important;
  border-bottom-color: #0284c7 !important;
  background: transparent !important;
  font-weight: 600;
}
.user-actions {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-shrink: 0;
}
.upload-cta {
  background: linear-gradient(135deg, #0284c7, #0ea5e9);
  border: none;
  box-shadow: 0 4px 12px rgba(2, 132, 199, 0.28);
}
.user-pill {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 4px 10px 4px 4px;
  border-radius: 999px;
  background: #f1f5f9;
  cursor: pointer;
  transition: background 0.2s;
}
.user-pill:hover {
  background: #e2e8f0;
}
.user-avatar {
  background: linear-gradient(135deg, #0284c7, #0f172a);
  color: #fff;
  font-weight: 700;
  font-size: 13px;
}
.user-brief {
  display: flex;
  flex-direction: column;
  line-height: 1.15;
}
.user-name {
  font-size: 13px;
  font-weight: 600;
  color: #0f172a;
}
.user-role {
  font-size: 10px;
  color: #64748b;
}
.caret {
  font-size: 12px;
  color: #64748b;
}
.main-container {
  max-width: 1320px;
  width: 100%;
  margin: 0 auto;
  padding: 24px 24px 40px;
  flex: 1;
}
.app-footer {
  background: #ffffff;
  border-top: 1px solid #e2e8f0;
  padding: 18px 24px;
}
.footer-inner {
  max-width: 1320px;
  margin: 0 auto;
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
  font-size: 12px;
  color: #64748b;
}
.footer-brand {
  font-weight: 700;
  color: #0f172a;
}
.footer-sep {
  margin: 0 8px;
  color: #cbd5e1;
}
</style>
