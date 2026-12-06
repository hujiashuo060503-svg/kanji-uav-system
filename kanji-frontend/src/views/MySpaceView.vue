<template>
  <div class="my-page">
    <!-- 飞手档案横幅 -->
    <div class="pilot-banner">
      <div class="pilot-left">
        <el-avatar :size="64" class="pilot-avatar">
          {{ (profileForm.nickname || '飞').slice(0, 1) }}
        </el-avatar>
        <div>
          <div class="pilot-name-row">
            <h2>{{ profileForm.nickname || userStore.userInfo?.nickname }}</h2>
            <el-tag size="small" effect="dark" round>{{ userStore.userInfo?.role === 'ADMIN' ? '平台管理员' : '认证飞手' }}</el-tag>
          </div>
          <div class="pilot-gear">
            <el-icon><Camera /></el-icon> {{ profileForm.droneGear || '暂未登记常用无人机机型' }}
          </div>
          <div v-if="profileForm.bio" class="pilot-bio">{{ profileForm.bio }}</div>
        </div>
      </div>

      <div class="pilot-stats tabular-nums">
        <div class="p-stat">
          <span class="p-num">{{ myMedia.length }}</span>
          <span class="p-lbl">我的影像</span>
        </div>
        <div class="p-stat">
          <span class="p-num">{{ myAlbums.length }}</span>
          <span class="p-lbl">我的专辑</span>
        </div>
        <el-button type="primary" round @click="router.push('/upload')">
          <el-icon style="margin-right: 4px"><UploadFilled /></el-icon>上传新作品
        </el-button>
      </div>
    </div>

    <el-card shadow="never" style="margin-top: 18px">
      <el-tabs v-model="activeTab">
        <el-tab-pane label="我的航拍影像" name="media">
          <el-table :data="myMedia" stripe>
            <el-table-column label="预览" width="120">
              <template #default="{ row }">
                <el-image
                  v-if="row.thumbUrl || row.mediaType !== 'VIDEO'"
                  :src="row.thumbUrl || row.watermarkUrl"
                  :preview-src-list="[row.watermarkUrl || row.fileUrl]"
                  preview-teleported
                  fit="cover"
                  style="width: 92px; height: 56px; border-radius: 6px"
                />
                <el-tag v-else type="danger" size="small">短视频</el-tag>
              </template>
            </el-table-column>
            <el-table-column prop="title" label="作品标题" min-width="180" />
            <el-table-column prop="droneModel" label="识别机型" width="160" />
            <el-table-column label="审核状态" width="110">
              <template #default="{ row }">
                <el-tag :type="statusTag(row.auditStatus)" effect="light" round>{{ row.auditStatus }}</el-tag>
              </template>
            </el-table-column>
            <el-table-column prop="auditRemark" label="审核备注" />
            <el-table-column label="操作" width="160">
              <template #default="{ row }">
                <el-button size="small" link type="primary" @click="router.push(`/media/${row.id}`)">查看详情</el-button>
                <el-popconfirm title="确定永久删除该影像作品吗？" @confirm="deleteMedia(row.id)">
                  <template #reference>
                    <el-button size="small" link type="danger">删除</el-button>
                  </template>
                </el-popconfirm>
              </template>
            </el-table-column>
          </el-table>
        </el-tab-pane>

        <el-tab-pane label="我的航拍专辑" name="albums">
          <div style="margin-bottom: 14px">
            <el-button type="primary" round size="small" @click="albumDialog = true">
              <el-icon style="margin-right: 4px"><Plus /></el-icon>新建航拍专辑
            </el-button>
          </div>
          <el-table :data="myAlbums" stripe>
            <el-table-column prop="name" label="专辑名称" />
            <el-table-column prop="description" label="简介" />
            <el-table-column prop="shareCode" label="分享短码" width="140" />
            <el-table-column label="权限" width="100">
              <template #default="{ row }">
                <el-tag size="small" :type="row.isPublic === 1 ? 'success' : 'info'" effect="light">
                  {{ row.isPublic === 1 ? '公开' : '私密' }}
                </el-tag>
              </template>
            </el-table-column>
            <el-table-column label="操作" width="160">
              <template #default="{ row }">
                <el-button size="small" link type="primary" @click="router.push(`/albums/${row.id}`)">查看</el-button>
                <el-popconfirm title="确定删除该专辑吗？" @confirm="deleteAlbum(row.id)">
                  <template #reference>
                    <el-button size="small" link type="danger">删除</el-button>
                  </template>
                </el-popconfirm>
              </template>
            </el-table-column>
          </el-table>
        </el-tab-pane>

        <el-tab-pane label="个人资料与设备" name="profile">
          <el-form :model="profileForm" label-width="110px" style="max-width: 540px; margin-top: 12px">
            <el-form-item label="飞手昵称">
              <el-input v-model="profileForm.nickname" prefix-icon="User" />
            </el-form-item>
            <el-form-item label="联系邮箱">
              <el-input v-model="profileForm.email" prefix-icon="Message" />
            </el-form-item>
            <el-form-item label="常用无人机">
              <el-input v-model="profileForm.droneGear" prefix-icon="Camera" placeholder="例如：DJI Mavic 3 Pro" />
            </el-form-item>
            <el-form-item label="个人简介">
              <el-input v-model="profileForm.bio" type="textarea" :rows="3" />
            </el-form-item>
            <el-form-item>
              <el-button type="primary" round @click="saveProfile">保存个人资料</el-button>
            </el-form-item>
          </el-form>
        </el-tab-pane>
      </el-tabs>
    </el-card>

    <el-dialog v-model="albumDialog" title="新建航拍专辑" width="440px">
      <el-form :model="albumForm" label-width="80px">
        <el-form-item label="专辑名称" required>
          <el-input v-model="albumForm.name" placeholder="例如：2026 川西秋色航拍集" />
        </el-form-item>
        <el-form-item label="专辑简介">
          <el-input v-model="albumForm.description" type="textarea" :rows="2" />
        </el-form-item>
        <el-form-item label="可见性">
          <el-segmented
            v-model="albumForm.isPublic"
            :options="[
              { label: '公开展示', value: 1 },
              { label: '仅自己可见', value: 0 }
            ]"
          />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button round @click="albumDialog = false">取消</el-button>
        <el-button type="primary" round @click="createAlbum">确认创建</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { onMounted, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import request from '@/api/request'
import { useUserStore } from '@/stores/user'

const router = useRouter()
const userStore = useUserStore()

const activeTab = ref('media')
const myMedia = ref([])
const myAlbums = ref([])
const albumDialog = ref(false)
const albumForm = reactive({ name: '', description: '', isPublic: 1 })
const profileForm = reactive({ nickname: '', email: '', droneGear: '', bio: '' })

function statusTag(s) {
  if (s === 'APPROVED') return 'success'
  if (s === 'REJECTED') return 'danger'
  return 'warning'
}

async function loadAll() {
  const [mRes, aRes, meRes] = await Promise.all([
    request.get('/media/my'),
    request.get('/albums/my'),
    request.get('/auth/me')
  ])
  myMedia.value = mRes.data || []
  myAlbums.value = aRes.data || []
  if (meRes.data) {
    Object.assign(profileForm, {
      nickname: meRes.data.nickname || '',
      email: meRes.data.email || '',
      droneGear: meRes.data.droneGear || '',
      bio: meRes.data.bio || ''
    })
  }
}

async function deleteMedia(id) {
  await request.delete(`/media/${id}`)
  ElMessage.success('已删除')
  loadAll()
}

async function createAlbum() {
  if (!albumForm.name.trim()) return
  await request.post('/albums', albumForm)
  ElMessage.success('专辑创建成功')
  albumDialog.value = false
  albumForm.name = ''
  albumForm.description = ''
  loadAll()
}

async function deleteAlbum(id) {
  await request.delete(`/albums/${id}`)
  ElMessage.success('专辑已删除')
  loadAll()
}

async function saveProfile() {
  const res = await request.put('/auth/profile', profileForm)
  userStore.userInfo = res.data
  localStorage.setItem('kanji_user', JSON.stringify(res.data))
  ElMessage.success('个人资料已更新')
}

onMounted(loadAll)
</script>

<style scoped>
.pilot-banner {
  background: linear-gradient(135deg, #0f172a 0%, #0369a1 100%);
  border-radius: 18px;
  padding: 26px 28px;
  color: #ffffff;
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 20px;
}
.pilot-left {
  display: flex;
  align-items: center;
  gap: 18px;
}
.pilot-avatar {
  background: rgba(255, 255, 255, 0.22);
  border: 2px solid rgba(255, 255, 255, 0.45);
  color: #fff;
  font-size: 26px;
  font-weight: 800;
}
.pilot-name-row {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 6px;
}
.pilot-name-row h2 {
  margin: 0;
  font-size: 22px;
}
.pilot-gear {
  font-size: 13px;
  color: #bae6fd;
  display: flex;
  align-items: center;
  gap: 5px;
}
.pilot-bio {
  margin-top: 4px;
  font-size: 12px;
  color: #cbd5e1;
}
.pilot-stats {
  display: flex;
  align-items: center;
  gap: 24px;
}
.p-stat {
  display: flex;
  flex-direction: column;
  align-items: center;
}
.p-num {
  font-size: 26px;
  font-weight: 800;
  line-height: 1.1;
}
.p-lbl {
  font-size: 12px;
  color: #bae6fd;
  margin-top: 2px;
}
</style>
