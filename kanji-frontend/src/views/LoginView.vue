<template>
  <div class="login-page" :style="{ backgroundImage: `url('/uploads/banner/demo_banner_01_hangzhou_westlake_sunrise.jpg')` }">
    <div class="login-backdrop">
      <div class="login-shell">
        <!-- 左侧品牌展示 -->
        <div class="brand-panel">
          <div class="brand-badge">KANJI AERIAL PLATFORM</div>
          <h1>瞰迹 · 无人机航拍影像管理与共享系统</h1>
          <p class="brand-desc">
            专为航拍飞手打造的高清影像归档与地理足迹社区，留住每一次升空的经纬度、飞行高度与光影瞬间。
          </p>
          <div class="feature-grid">
            <div class="feat-item">
              <el-icon class="feat-icon"><Cpu /></el-icon>
              <div>
                <div class="feat-title">EXIF / GPS 自动解析</div>
                <div class="feat-sub">上传原图自动识别无人机型号、海拔与经纬度</div>
              </div>
            </div>
            <div class="feat-item">
              <el-icon class="feat-icon"><Stamp /></el-icon>
              <div>
                <div class="feat-title">3 种版权水印保护</div>
                <div class="feat-sub">内置大疆风格 EXIF 参数相框、角标与防盗斜纹</div>
              </div>
            </div>
            <div class="feat-item">
              <el-icon class="feat-icon"><MapLocation /></el-icon>
              <div>
                <div class="feat-title">航迹地图与双图对比</div>
                <div class="feat-sub">点亮城市足迹，丝滑拖动对比调色前后与日夜变化</div>
              </div>
            </div>
          </div>
        </div>

        <!-- 右侧毛玻璃表单卡 -->
        <div class="form-panel">
          <el-card class="glass-card" shadow="never">
            <div class="form-head">
              <h2>欢迎回到瞰迹</h2>
              <el-button link type="primary" @click="router.push('/')">返回广场 →</el-button>
            </div>

            <el-alert
              type="info"
              :closable="false"
              show-icon
              style="margin-bottom: 16px"
              title="演示账号：admin / 123456（管理员）或 pilot01 / 123456（飞手）"
            />

            <el-tabs v-model="activeTab" stretch>
              <el-tab-pane label="账号登录" name="login">
                <el-form :model="loginForm" label-position="top" size="large">
                  <el-form-item label="登录账号">
                    <el-input v-model="loginForm.username" prefix-icon="User" placeholder="请输入账号" />
                  </el-form-item>
                  <el-form-item label="登录密码">
                    <el-input
                      v-model="loginForm.password"
                      type="password"
                      prefix-icon="Lock"
                      show-password
                      placeholder="请输入密码"
                      @keyup.enter="handleLogin"
                    />
                  </el-form-item>
                  <el-button type="primary" size="large" round style="width: 100%; margin-top: 6px" :loading="loading" @click="handleLogin">
                    立即登录
                  </el-button>
                </el-form>
              </el-tab-pane>

              <el-tab-pane label="飞手注册" name="register">
                <el-form :model="regForm" label-position="top">
                  <el-form-item label="登录账号" required>
                    <el-input v-model="regForm.username" prefix-icon="User" placeholder="建议使用字母或数字" />
                  </el-form-item>
                  <el-form-item label="登录密码" required>
                    <el-input v-model="regForm.password" type="password" prefix-icon="Lock" show-password placeholder="请设置密码" />
                  </el-form-item>
                  <el-form-item label="飞手昵称">
                    <el-input v-model="regForm.nickname" prefix-icon="Avatar" placeholder="例如：云端追风者" />
                  </el-form-item>
                  <el-form-item label="常用无人机型号">
                    <el-input v-model="regForm.droneGear" prefix-icon="Camera" placeholder="例如：DJI Mini 4 Pro" />
                  </el-form-item>
                  <el-button type="success" size="large" round style="width: 100%" :loading="loading" @click="handleRegister">
                    创建飞手账号
                  </el-button>
                </el-form>
              </el-tab-pane>
            </el-tabs>
          </el-card>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { useUserStore } from '@/stores/user'
import request from '@/api/request'

const router = useRouter()
const userStore = useUserStore()
const activeTab = ref('login')
const loading = ref(false)

const loginForm = reactive({ username: 'admin', password: '' })
const regForm = reactive({ username: '', password: '', nickname: '', droneGear: '' })

async function handleLogin() {
  loading.value = true
  try {
    await userStore.login(loginForm)
    ElMessage.success('欢迎回来！')
    router.push('/')
  } finally {
    loading.value = false
  }
}

async function handleRegister() {
  if (!regForm.username || !regForm.password) {
    ElMessage.warning('请填写账号和密码')
    return
  }
  loading.value = true
  try {
    await request.post('/auth/register', regForm)
    ElMessage.success('注册成功，请登录')
    loginForm.username = regForm.username
    loginForm.password = regForm.password
    activeTab.value = 'login'
  } finally {
    loading.value = false
  }
}
</script>

<style scoped>
.login-page {
  min-height: 100vh;
  background-color: #0f172a;
  background-size: cover;
  background-position: center;
}
.login-backdrop {
  min-height: 100vh;
  background: linear-gradient(120deg, rgba(2, 6, 23, 0.82) 0%, rgba(15, 23, 42, 0.62) 55%, rgba(2, 132, 199, 0.35) 100%);
  backdrop-filter: blur(4px);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 28px;
}
.login-shell {
  width: 100%;
  max-width: 1040px;
  display: grid;
  grid-template-columns: 1.1fr 0.9fr;
  gap: 44px;
  align-items: center;
}
.brand-panel {
  color: #ffffff;
}
.brand-badge {
  display: inline-block;
  padding: 5px 14px;
  border-radius: 999px;
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 2px;
  background: rgba(56, 189, 248, 0.22);
  border: 1px solid rgba(125, 211, 252, 0.5);
  color: #bae6fd;
  margin-bottom: 18px;
}
.brand-panel h1 {
  margin: 0 0 14px;
  font-size: 36px;
  line-height: 1.25;
  font-weight: 800;
}
.brand-desc {
  margin: 0 0 28px;
  font-size: 15px;
  color: #cbd5e1;
  line-height: 1.7;
}
.feature-grid {
  display: flex;
  flex-direction: column;
  gap: 16px;
}
.feat-item {
  display: flex;
  align-items: flex-start;
  gap: 14px;
  padding: 14px 16px;
  border-radius: 14px;
  background: rgba(255, 255, 255, 0.08);
  border: 1px solid rgba(255, 255, 255, 0.14);
  backdrop-filter: blur(8px);
}
.feat-icon {
  font-size: 22px;
  color: #38bdf8;
  margin-top: 2px;
}
.feat-title {
  font-size: 15px;
  font-weight: 700;
  margin-bottom: 3px;
}
.feat-sub {
  font-size: 12px;
  color: #cbd5e1;
}
.glass-card {
  background: rgba(255, 255, 255, 0.94) !important;
  backdrop-filter: blur(20px);
  border-radius: 20px !important;
  padding: 8px;
}
.form-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 14px;
}
.form-head h2 {
  margin: 0;
  font-size: 22px;
  color: #0f172a;
}
@media (max-width: 860px) {
  .login-shell {
    grid-template-columns: 1fr;
  }
  .brand-panel {
    display: none;
  }
}
</style>
