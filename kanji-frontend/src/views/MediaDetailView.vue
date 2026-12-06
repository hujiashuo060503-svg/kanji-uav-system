<template>
  <div v-if="detail" class="detail-page">
    <el-breadcrumb separator="/" class="crumb">
      <el-breadcrumb-item :to="{ path: '/' }">航拍广场</el-breadcrumb-item>
      <el-breadcrumb-item v-if="detail.categoryName">{{ detail.categoryName }}</el-breadcrumb-item>
      <el-breadcrumb-item>{{ media.title }}</el-breadcrumb-item>
    </el-breadcrumb>

    <el-row :gutter="22">
      <!-- 左侧暗房作品展台 + 互动 + 评论 -->
      <el-col :xs="24" :lg="16">
        <div class="darkroom-stage">
          <div class="stage-topbar">
            <div class="stage-title-wrap">
              <h1>{{ media.title }}</h1>
              <div class="stage-meta">
                <el-avatar :size="24" class="stage-avatar">
                  {{ (detail.authorNickname || '飞').slice(0, 1) }}
                </el-avatar>
                <span class="author-name">{{ detail.authorNickname }}</span>
                <el-tag v-if="detail.categoryName" size="small" effect="dark" round>{{ detail.categoryName }}</el-tag>
                <span class="meta-stat tabular-nums"><el-icon><View /></el-icon> {{ media.viewCount || 0 }} 次浏览</span>
              </div>
            </div>

            <el-segmented
              v-if="media.mediaType !== 'VIDEO' && media.compareUrl"
              v-model="viewMode"
              :options="[
                { label: '⇄ 卷帘对比', value: 'compare' },
                { label: '水印预览', value: 'single' }
              ]"
            />
          </div>

          <!-- 视频播放器 -->
          <div v-if="media.mediaType === 'VIDEO'" class="media-canvas">
            <video :src="media.fileUrl" :poster="media.thumbUrl" controls class="main-video"></video>
          </div>

          <!-- 双图卷帘对比（EXIF相框样式在对比模式用无边框高清图保证像素严格对齐） -->
          <ImageCompareSlider
            v-else-if="media.compareUrl && viewMode === 'compare'"
            :before-image="media.compareUrl"
            :after-image="media.watermarkStyle === 'EXIF_FRAME' ? media.fileUrl : (media.watermarkUrl || media.fileUrl)"
            :before-label="leftLabel"
            :after-label="rightLabel"
          />

          <!-- 单图水印预览（点击可呼出 Element Plus 全屏灯箱放大查看） -->
          <div v-else class="media-canvas">
            <el-image
              :src="media.watermarkUrl || media.fileUrl"
              :preview-src-list="[media.watermarkUrl || media.fileUrl]"
              fit="contain"
              preview-teleported
              class="preview-el-image"
            />
            <div class="zoom-tip"><el-icon><ZoomIn /></el-icon> 点击图片可全屏灯箱放大与旋转查看</div>
          </div>

          <p v-if="media.description" class="stage-desc">{{ media.description }}</p>

          <div class="stage-actions">
            <div class="left-actions">
              <el-button :type="detail.liked ? 'danger' : 'default'" round @click="toggleAction('LIKE')">
                <el-icon style="margin-right: 4px"><Pointer /></el-icon>
                点赞 ({{ media.likeCount || 0 }})
              </el-button>
              <el-button :type="detail.collected ? 'warning' : 'default'" round @click="toggleAction('COLLECT')">
                <el-icon style="margin-right: 4px"><Star /></el-icon>
                收藏 ({{ media.collectCount || 0 }})
              </el-button>
              <el-button round plain type="info" @click="reportVisible = true">
                <el-icon style="margin-right: 4px"><Warning /></el-icon>举报
              </el-button>
            </div>
            <div class="right-actions">
              <template v-if="media.mediaType === 'VIDEO'">
                <el-button v-if="detail.isOwner || media.allowDownload !== 'NONE'" type="primary" round @click="downloadImage('ORIGINAL')">
                  <el-icon style="margin-right: 4px"><Download /></el-icon>下载航拍原视频
                </el-button>
              </template>
              <template v-else>
                <el-button v-if="detail.isOwner || media.allowDownload !== 'NONE'" type="primary" round @click="downloadImage('WATERMARK')">
                  <el-icon style="margin-right: 4px"><Download /></el-icon>下载版权水印版
                </el-button>
                <el-button v-if="detail.isOwner || media.allowDownload === 'ORIGINAL'" type="success" round @click="downloadImage('ORIGINAL')">
                  <el-icon style="margin-right: 4px"><PictureFilled /></el-icon>下载无水印原图
                </el-button>
              </template>
            </div>
          </div>
        </div>

        <!-- 评论区 -->
        <el-card shadow="never" class="comment-card">
          <template #header>
            <div class="section-head">
              <span><el-icon><ChatDotRound /></el-icon> 飞手交流评论</span>
              <el-tag round size="small" type="info">{{ comments.length }} 条</el-tag>
            </div>
          </template>
          <div class="comment-input">
            <el-input v-model="commentContent" type="textarea" :rows="3" placeholder="聊聊拍摄机位、曝光参数、滤镜或后期思路..." />
            <div style="display: flex; justify-content: flex-end; margin-top: 10px">
              <el-button type="primary" round @click="submitComment">发表评论</el-button>
            </div>
          </div>
          <el-divider />
          <el-empty v-if="comments.length === 0" :image-size="68" description="暂无评论，来抢个沙发吧" />
          <div v-for="c in comments" :key="c.id" class="comment-item">
            <el-avatar :size="36" class="comment-avatar">{{ (c.nickname || '飞').slice(0, 1) }}</el-avatar>
            <div class="comment-main">
              <div class="comment-head">
                <b>{{ c.nickname }}</b>
                <span class="comment-time">{{ c.createTime }}</span>
              </div>
              <div class="comment-body">{{ c.content }}</div>
            </div>
          </div>
        </el-card>
      </el-col>

      <!-- 右侧：DJI 飞行仪表盘 EXIF 参数卡 + 关联机位 -->
      <el-col :xs="24" :lg="8">
        <el-card shadow="never" class="telemetry-card">
          <template #header>
            <div class="section-head">
              <span><el-icon><Odometer /></el-icon> 飞行与 EXIF 仪表参数</span>
              <el-tag size="small" type="primary" effect="light">{{ media.mediaType === 'VIDEO' ? 'VIDEO' : 'EXIF' }}</el-tag>
            </div>
          </template>

          <!-- 顶部机型横幅 -->
          <div class="drone-banner">
            <el-icon class="drone-ico"><Camera /></el-icon>
            <div>
              <div class="drone-label">拍摄无人机型号</div>
              <div class="drone-name">{{ media.droneModel || '未识别无人机机型' }}</div>
            </div>
          </div>

          <!-- 四格核心曝光仪表 -->
          <div class="exif-grid tabular-nums">
            <div class="exif-tile">
              <span class="tile-label">焦距</span>
              <span class="tile-val">{{ exifObj.focalLength || '--' }}</span>
            </div>
            <div class="exif-tile">
              <span class="tile-label">光圈</span>
              <span class="tile-val">{{ exifObj.aperture || '--' }}</span>
            </div>
            <div class="exif-tile">
              <span class="tile-label">快门</span>
              <span class="tile-val">{{ exifObj.shutter || '--' }}</span>
            </div>
            <div class="exif-tile">
              <span class="tile-label">ISO</span>
              <span class="tile-val">{{ exifObj.iso || '--' }}</span>
            </div>
          </div>

          <!-- 地理与版权参数列表 -->
          <div class="meta-rows tabular-nums">
            <div class="meta-row">
              <span class="meta-k"><el-icon><Top /></el-icon> 拍摄海拔</span>
              <span class="meta-v highlight">{{ media.altitude ? `${media.altitude} m` : '未知' }}</span>
            </div>
            <div class="meta-row">
              <span class="meta-k"><el-icon><Location /></el-icon> GPS 坐标</span>
              <span class="meta-v">
                {{ media.longitude && media.latitude ? `${media.longitude}, ${media.latitude}` : '无 GPS 数据' }}
              </span>
            </div>
            <div class="meta-row">
              <span class="meta-k"><el-icon><Clock /></el-icon> 拍摄时间</span>
              <span class="meta-v">{{ media.shootTime || '未知' }}</span>
            </div>
            <div class="meta-row">
              <span class="meta-k"><el-icon><Stamp /></el-icon> 版权水印</span>
              <el-tag size="small" :type="media.enableWatermark === 1 ? 'success' : 'info'" effect="light">
                {{ watermarkLabel }}
              </el-tag>
            </div>
            <div class="meta-row">
              <span class="meta-k"><el-icon><Download /></el-icon> 下载策略</span>
              <el-tag size="small" type="warning" effect="light">{{ downloadLabel }}</el-tag>
            </div>
          </div>
        </el-card>

        <el-card v-if="detail.spot" shadow="never" class="spot-link-card">
          <template #header>
            <div class="section-head">
              <span><el-icon><LocationInformation /></el-icon> 关联航拍机位</span>
              <el-tag size="small" effect="plain">{{ detail.spot.city }}</el-tag>
            </div>
          </template>
          <div class="spot-name">{{ detail.spot.name }}</div>
          <p class="spot-meta">{{ detail.spot.address }}</p>
          <p v-if="detail.spot.bestTime" class="spot-tip"><b>推荐时段：</b>{{ detail.spot.bestTime }}</p>
          <el-button type="primary" plain round style="width: 100%; margin-top: 8px" @click="router.push(`/spots/${detail.spot.id}`)">
            查看机位详情与同机位对比 →
          </el-button>
        </el-card>
      </el-col>
    </el-row>

    <el-dialog v-model="reportVisible" title="举报违规影像" width="440px">
      <el-input v-model="reportReason" type="textarea" :rows="3" placeholder="请描述违规原因（如盗图、涉密禁飞区、不当内容等）" />
      <template #footer>
        <el-button @click="reportVisible = false">取消</el-button>
        <el-button type="danger" @click="submitReport">提交举报</el-button>
      </template>
    </el-dialog>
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
const viewMode = ref('compare')
const reportVisible = ref(false)
const reportReason = ref('')

const media = computed(() => detail.value?.media || {})
const exifObj = computed(() => {
  try {
    return media.value.exifJson ? JSON.parse(media.value.exifJson) : {}
  } catch {
    return {}
  }
})
const leftLabel = computed(() => (media.value.compareLabel?.split('/')[0] || '对比图').trim())
const rightLabel = computed(() => (media.value.compareLabel?.split('/')[1] || '成片').trim())

const watermarkLabel = computed(() => {
  if (media.value.mediaType === 'VIDEO') return '视频免水印'
  if (media.value.enableWatermark !== 1) return '未开启'
  const map = { EXIF_FRAME: '底部 EXIF 相框', CORNER: '右下角角标', TILED: '居中防盗斜纹' }
  return map[media.value.watermarkStyle] || media.value.watermarkStyle
})

const downloadLabel = computed(() => {
  const map = { WATERMARK: '仅下载水印版', ORIGINAL: '开放原始文件', NONE: '禁止访客下载' }
  return map[media.value.allowDownload] || '受控下载'
})

async function loadDetail() {
  const res = await request.get(`/media/public/${route.params.id}`)
  detail.value = res.data
}

async function loadComments() {
  const res = await request.get('/comments/public/list', {
    params: { targetType: 'MEDIA', targetId: route.params.id }
  })
  comments.value = res.data || []
}

async function toggleAction(actionType) {
  if (!userStore.token) {
    ElMessage.warning('请先登录')
    router.push('/login')
    return
  }
  await request.post('/interactions/toggle', {
    targetType: 'MEDIA',
    targetId: Number(route.params.id),
    actionType
  })
  await loadDetail()
}

function downloadImage(type) {
  const tokenParam = userStore.token ? `&token=${encodeURIComponent(userStore.token)}` : ''
  window.open(`/api/media/download/${route.params.id}?type=${type}${tokenParam}`, '_blank')
}

async function submitComment() {
  if (!userStore.token) {
    ElMessage.warning('请先登录后再发表评论')
    router.push('/login')
    return
  }
  if (!commentContent.value.trim()) {
    ElMessage.warning('请输入评论内容')
    return
  }
  await request.post('/comments', {
    targetType: 'MEDIA',
    targetId: Number(route.params.id),
    content: commentContent.value
  })
  commentContent.value = ''
  ElMessage.success('评论成功')
  loadComments()
}

async function submitReport() {
  if (!userStore.token) {
    ElMessage.warning('请先登录')
    return
  }
  if (!reportReason.value.trim()) {
    ElMessage.warning('请填写举报原因')
    return
  }
  await request.post('/reports', {
    targetType: 'MEDIA',
    targetId: Number(route.params.id),
    reason: reportReason.value
  })
  reportVisible.value = false
  reportReason.value = ''
  ElMessage.success('举报工单已提交，管理员将尽快处理')
}

onMounted(() => {
  loadDetail()
  loadComments()
})
</script>

<style scoped>
.crumb {
  margin-bottom: 16px;
}

/* 摄影暗房展台 */
.darkroom-stage {
  background: linear-gradient(180deg, #0b1120 0%, #0f172a 100%);
  border-radius: 18px;
  padding: 20px 22px 22px;
  color: #f8fafc;
  box-shadow: 0 18px 40px rgba(15, 23, 42, 0.22);
}
.stage-topbar {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  flex-wrap: wrap;
  gap: 12px;
  margin-bottom: 16px;
}
.stage-title-wrap h1 {
  margin: 0 0 8px;
  font-size: 22px;
  font-weight: 700;
  color: #ffffff;
}
.stage-meta {
  display: flex;
  align-items: center;
  gap: 10px;
  font-size: 13px;
  color: #94a3b8;
  flex-wrap: wrap;
}
.stage-avatar {
  background: linear-gradient(135deg, #0284c7, #38bdf8);
  color: #fff;
  font-size: 11px;
  font-weight: 700;
}
.author-name {
  color: #e2e8f0;
  font-weight: 600;
}
.meta-stat {
  display: inline-flex;
  align-items: center;
  gap: 4px;
}
.media-canvas {
  background: #020617;
  border-radius: 14px;
  overflow: hidden;
  text-align: center;
}
.preview-el-image {
  width: 100%;
  max-height: 560px;
  display: block;
}
.zoom-tip {
  padding: 8px;
  font-size: 12px;
  color: #94a3b8;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  background: rgba(15, 23, 42, 0.75);
}
.main-video {
  width: 100%;
  max-height: 560px;
  display: block;
}
.stage-desc {
  margin: 16px 0 0;
  color: #cbd5e1;
  font-size: 14px;
  line-height: 1.7;
}
.stage-actions {
  display: flex;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 12px;
  margin-top: 18px;
  padding-top: 16px;
  border-top: 1px solid rgba(148, 163, 184, 0.18);
}
.left-actions,
.right-actions {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

/* 右侧飞行仪表盘 */
.section-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-weight: 700;
}
.section-head span {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}
.drone-banner {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 14px;
  border-radius: 12px;
  background: linear-gradient(135deg, #f0f9ff 0%, #e0f2fe 100%);
  border: 1px solid #bae6fd;
  margin-bottom: 14px;
}
.drone-ico {
  font-size: 26px;
  color: #0284c7;
}
.drone-label {
  font-size: 11px;
  color: #0369a1;
}
.drone-name {
  font-size: 16px;
  font-weight: 800;
  color: #0f172a;
}
.exif-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 10px;
  margin-bottom: 16px;
}
.exif-tile {
  background: #f8fafc;
  border: 1px solid #e2e8f0;
  border-radius: 12px;
  padding: 12px;
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.tile-label {
  font-size: 11px;
  color: #64748b;
}
.tile-val {
  font-size: 16px;
  font-weight: 800;
  color: #0f172a;
}
.meta-rows {
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.meta-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 13px;
  padding-bottom: 9px;
  border-bottom: 1px dashed #e2e8f0;
}
.meta-row:last-child {
  border-bottom: none;
  padding-bottom: 0;
}
.meta-k {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  color: #64748b;
}
.meta-v {
  color: #0f172a;
  font-weight: 600;
}
.meta-v.highlight {
  color: #0284c7;
}

.comment-card,
.spot-link-card {
  margin-top: 18px;
}
.comment-item {
  display: flex;
  gap: 12px;
  padding: 12px 0;
  border-bottom: 1px solid #f1f5f9;
}
.comment-avatar {
  background: #e0f2fe;
  color: #0284c7;
  font-weight: 700;
  flex-shrink: 0;
}
.comment-main {
  flex: 1;
}
.comment-head {
  display: flex;
  justify-content: space-between;
  font-size: 13px;
  margin-bottom: 4px;
}
.comment-time {
  color: #94a3b8;
  font-size: 12px;
}
.comment-body {
  font-size: 14px;
  color: #334155;
  line-height: 1.6;
}
.spot-name {
  font-size: 16px;
  font-weight: 700;
  margin-bottom: 6px;
}
.spot-meta,
.spot-tip {
  font-size: 13px;
  color: #475569;
  margin: 0 0 6px;
}
</style>
