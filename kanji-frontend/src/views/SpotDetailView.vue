<template>
  <div v-if="detail">
    <el-breadcrumb separator="/" style="margin-bottom: 16px">
      <el-breadcrumb-item :to="{ path: '/spots' }">机位共享</el-breadcrumb-item>
      <el-breadcrumb-item>{{ spot.city }}</el-breadcrumb-item>
      <el-breadcrumb-item>{{ spot.name }}</el-breadcrumb-item>
    </el-breadcrumb>

    <el-card shadow="never">
      <div class="spot-header">
        <div>
          <div style="display: flex; align-items: center; gap: 10px; flex-wrap: wrap">
            <h1 style="margin: 0; font-size: 24px">{{ spot.name }}</h1>
            <el-tag type="primary" effect="light" round>{{ spot.city }}</el-tag>
          </div>
          <div class="coord tabular-nums">
            <el-icon><Location /></el-icon> GPS 坐标：{{ spot.longitude }}, {{ spot.latitude }}
          </div>
        </div>
        <div class="spot-actions">
          <el-button :type="detail.collected ? 'warning' : 'default'" round @click="toggleSpotAction('COLLECT')">
            <el-icon style="margin-right: 4px"><Star /></el-icon>
            收藏机位 ({{ spot.collectCount || 0 }})
          </el-button>
          <el-button :type="detail.checkedIn ? 'success' : 'primary'" round @click="toggleSpotAction('CHECKIN')">
            <el-icon style="margin-right: 4px"><LocationFilled /></el-icon>
            飞手打卡 ({{ spot.checkinCount || 0 }})
          </el-button>
        </div>
      </div>

      <el-descriptions :column="2" border style="margin-top: 16px">
        <el-descriptions-item label="起飞点地址">{{ spot.address || '-' }}</el-descriptions-item>
        <el-descriptions-item label="推荐拍摄时段">{{ spot.bestTime || '全天' }}</el-descriptions-item>
        <el-descriptions-item label="适飞注意事项" :span="2">{{ spot.flightTips || '请遵守当地空域管理规定' }}</el-descriptions-item>
      </el-descriptions>
    </el-card>

    <!-- 同机位双图卷帘对比（暗房展台风格） -->
    <div class="compare-stage">
      <div class="compare-header">
        <div>
          <h3>⇄ 同机位双图卷帘对比</h3>
          <span>自由挑选该机位下的任意两张航拍作品，对比日夜光影或季节变迁</span>
        </div>
        <div v-if="mediaList.length >= 2" class="compare-selectors">
          <el-select v-model="leftId" size="small" style="width: 190px" placeholder="选择左侧影像">
            <el-option v-for="m in mediaList" :key="m.id" :label="m.title" :value="m.id" />
          </el-select>
          <span class="vs-pill">VS</span>
          <el-select v-model="rightId" size="small" style="width: 190px" placeholder="选择右侧影像">
            <el-option v-for="m in mediaList" :key="m.id" :label="m.title" :value="m.id" />
          </el-select>
        </div>
      </div>

      <ImageCompareSlider
        v-if="leftMedia && rightMedia"
        :before-image="leftMedia.watermarkStyle === 'EXIF_FRAME' ? leftMedia.fileUrl : (leftMedia.watermarkUrl || leftMedia.fileUrl)"
        :after-image="rightMedia.watermarkStyle === 'EXIF_FRAME' ? rightMedia.fileUrl : (rightMedia.watermarkUrl || rightMedia.fileUrl)"
        :before-label="leftMedia.title"
        :after-label="rightMedia.title"
      />
      <el-empty v-else description="该机位关联满 2 张公开航拍作品后，即可开启同机位双图卷帘对比！" />
    </div>

    <!-- 该机位样片列表 -->
    <el-card shadow="never" style="margin-top: 18px">
      <template #header>
        <div style="display: flex; justify-content: space-between; align-items: center; font-weight: 700">
          <span>该机位航拍样片 ({{ mediaList.length }})</span>
          <el-button type="primary" link @click="router.push('/upload')">上传该机位新样片 →</el-button>
        </div>
      </template>
      <el-empty v-if="mediaList.length === 0" description="暂无关联样片，上传影像时选择该机位即可展示在这里" />
      <el-row v-else :gutter="18">
        <el-col v-for="m in mediaList" :key="m.id" :xs="24" :sm="12" :md="8">
          <div class="sample-card" @click="router.push(`/media/${m.id}`)">
            <img :src="m.thumbUrl || m.watermarkUrl" class="sample-img" />
            <div class="sample-info">
              <div class="sample-title">{{ m.title }}</div>
              <div class="sample-sub">{{ m.droneModel || '未识别机型' }}</div>
            </div>
          </div>
        </el-col>
      </el-row>
    </el-card>

    <!-- 机位点评 -->
    <el-card shadow="never" style="margin-top: 18px">
      <template #header>
        <span style="font-weight: 700">机位飞手点评 ({{ comments.length }})</span>
      </template>
      <el-input v-model="commentContent" type="textarea" :rows="2" placeholder="分享该机位最新的起飞条件、风速或限飞情况..." />
      <div style="display: flex; justify-content: flex-end; margin-top: 10px">
        <el-button type="primary" round @click="submitComment">发表点评</el-button>
      </div>
      <el-divider />
      <el-empty v-if="comments.length === 0" :image-size="60" description="暂无飞手点评" />
      <div v-for="c in comments" :key="c.id" class="comment-item">
        <el-avatar :size="34" class="c-avatar">{{ (c.nickname || '飞').slice(0, 1) }}</el-avatar>
        <div style="flex: 1">
          <div class="comment-head"><b>{{ c.nickname }}</b><span>{{ c.createTime }}</span></div>
          <div class="comment-body">{{ c.content }}</div>
        </div>
      </div>
    </el-card>
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import request from '@/api/request'
import { useUserStore } from '@/stores/user'
import ImageCompareSlider from '@/components/ImageCompareSlider.vue'

const route = useRoute()
const router = useRouter()
const userStore = useUserStore()

const detail = ref(null)
const comments = ref([])
const commentContent = ref('')
const leftId = ref(null)
const rightId = ref(null)

const spot = computed(() => detail.value?.spot || {})
const mediaList = computed(() => detail.value?.mediaList || [])
const leftMedia = computed(() => mediaList.value.find((m) => m.id === leftId.value))
const rightMedia = computed(() => mediaList.value.find((m) => m.id === rightId.value))

async function loadDetail() {
  const res = await request.get(`/spots/public/${route.params.id}`)
  detail.value = res.data
  if (mediaList.value.length >= 2) {
    leftId.value = mediaList.value[0].id
    rightId.value = mediaList.value[1].id
  }
}

async function loadComments() {
  const res = await request.get('/comments/public/list', {
    params: { targetType: 'SPOT', targetId: route.params.id }
  })
  comments.value = res.data || []
}

async function toggleSpotAction(actionType) {
  if (!userStore.token) {
    ElMessage.warning('请先登录')
    router.push('/login')
    return
  }
  await request.post('/interactions/toggle', {
    targetType: 'SPOT',
    targetId: Number(route.params.id),
    actionType
  })
  loadDetail()
}

async function submitComment() {
  if (!userStore.token) {
    ElMessage.warning('请先登录')
    router.push('/login')
    return
  }
  if (!commentContent.value.trim()) return
  await request.post('/comments', {
    targetType: 'SPOT',
    targetId: Number(route.params.id),
    content: commentContent.value
  })
  commentContent.value = ''
  ElMessage.success('点评成功')
  loadComments()
}

onMounted(() => {
  loadDetail()
  loadComments()
})
</script>

<style scoped>
.spot-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 12px;
}
.coord {
  margin-top: 8px;
  font-size: 13px;
  color: #0284c7;
  display: inline-flex;
  align-items: center;
  gap: 4px;
}
.spot-actions {
  display: flex;
  gap: 10px;
}
.compare-stage {
  margin-top: 18px;
  background: linear-gradient(180deg, #0b1120 0%, #0f172a 100%);
  border-radius: 18px;
  padding: 20px 22px;
  color: #f8fafc;
}
.compare-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 12px;
  margin-bottom: 16px;
}
.compare-header h3 {
  margin: 0 0 4px;
  font-size: 18px;
}
.compare-header span {
  font-size: 12px;
  color: #94a3b8;
}
.compare-selectors {
  display: flex;
  align-items: center;
  gap: 8px;
}
.vs-pill {
  padding: 2px 8px;
  border-radius: 999px;
  background: #0284c7;
  color: #fff;
  font-size: 11px;
  font-weight: 800;
}
.sample-card {
  border-radius: 12px;
  overflow: hidden;
  border: 1px solid #e2e8f0;
  cursor: pointer;
  margin-bottom: 14px;
  transition: transform 0.2s;
}
.sample-card:hover {
  transform: translateY(-4px);
}
.sample-img {
  width: 100%;
  height: 185px;
  object-fit: cover;
  display: block;
}
.sample-info {
  padding: 10px 12px;
}
.sample-title {
  font-weight: 700;
  font-size: 14px;
}
.sample-sub {
  font-size: 12px;
  color: #64748b;
  margin-top: 3px;
}
.comment-item {
  display: flex;
  gap: 12px;
  padding: 12px 0;
  border-bottom: 1px solid #f1f5f9;
}
.c-avatar {
  background: #e0f2fe;
  color: #0284c7;
  font-weight: 700;
  flex-shrink: 0;
}
.comment-head {
  display: flex;
  justify-content: space-between;
  font-size: 13px;
  color: #64748b;
  margin-bottom: 4px;
}
.comment-body {
  font-size: 14px;
  color: #334155;
}
</style>
