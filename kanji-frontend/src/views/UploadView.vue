<template>
  <div class="upload-page">
    <div class="page-head">
      <div>
        <h1>发布航拍影像</h1>
        <p>上传高清航拍原图自动解析 EXIF/GPS 参数并生成版权水印；支持双图卷帘对比与 MP4/WebM 航拍短视频。</p>
      </div>
      <el-button round plain @click="router.push('/my')">
        <el-icon style="margin-right: 4px"><FolderOpened /></el-icon>我的作品管理
      </el-button>
    </div>

    <el-row :gutter="22">
      <!-- 左侧：Element Plus 拖拽上传区与实时预览 -->
      <el-col :xs="24" :lg="10">
        <el-card shadow="never" class="drop-card">
          <template #header>
            <div class="card-title">
              <span><el-icon><UploadFilled /></el-icon> 主作品文件（必填）</span>
              <el-tag v-if="mainFile" :type="isVideoSelected ? 'danger' : 'success'" size="small" round>
                {{ isVideoSelected ? '航拍短视频' : '高清航拍图' }} · {{ formatSize(mainFile.size) }}
              </el-tag>
            </div>
          </template>

          <el-upload
            drag
            :auto-upload="false"
            :show-file-list="false"
            accept="image/*,video/mp4,video/webm,video/quicktime"
            :on-change="onMainFileChange"
            class="uploader-box"
          >
            <div v-if="mainPreviewUrl && !isVideoSelected" class="preview-box">
              <img :src="mainPreviewUrl" class="preview-img" alt="预览图" />
              <div class="preview-bar">
                <span class="file-name">{{ mainFile?.name }}</span>
                <span class="reselect">点击或拖拽替换</span>
              </div>
            </div>
            <div v-else-if="mainFile && isVideoSelected" class="preview-video-box">
              <el-icon class="video-ico"><VideoCameraFilled /></el-icon>
              <div class="video-name">{{ mainFile.name }}</div>
              <div class="video-sub">{{ formatSize(mainFile.size) }} · 点击或拖拽替换视频</div>
            </div>
            <div v-else class="upload-placeholder">
              <el-icon class="up-ico"><UploadFilled /></el-icon>
              <div class="up-title">将航拍原图或短视频拖到此处，或 <em>点击选取</em></div>
              <div class="up-sub">支持 JPG / PNG（自动解析 EXIF/GPS）与 MP4 / WebM / MOV（最大 200MB）</div>
            </div>
          </el-upload>

          <el-divider />

          <!-- 第二上传区：图片对比图 OR 视频封面图 -->
          <div class="card-title" style="margin-bottom: 12px">
            <span v-if="!isVideoSelected"><el-icon><Switch /></el-icon> 双图卷帘对比图（可选）</span>
            <span v-else><el-icon><Picture /></el-icon> 视频封面图（可选）</span>
            <el-button
              v-if="(!isVideoSelected && compareFile) || (isVideoSelected && coverFile)"
              link
              type="danger"
              size="small"
              @click="clearSecondaryFile"
            >
              移除
            </el-button>
          </div>

          <el-upload
            v-if="!isVideoSelected"
            drag
            :auto-upload="false"
            :show-file-list="false"
            accept="image/*"
            :on-change="onCompareFileChange"
            class="uploader-box secondary"
          >
            <div v-if="comparePreviewUrl" class="preview-box small">
              <img :src="comparePreviewUrl" class="preview-img" alt="对比图预览" />
              <div class="preview-bar">
                <span class="file-name">{{ compareFile?.name }}</span>
                <span class="reselect">替换对比图</span>
              </div>
            </div>
            <div v-else class="upload-placeholder compact">
              <el-icon class="up-ico small"><PictureRounded /></el-icon>
              <div class="up-title">上传同构图对比图（如 D-Log 灰片原图 / 日景图）</div>
              <div class="up-sub">上传后详情页将自动开启「双图卷帘滑动对比」</div>
            </div>
          </el-upload>

          <el-upload
            v-else
            drag
            :auto-upload="false"
            :show-file-list="false"
            accept="image/*"
            :on-change="onCoverFileChange"
            class="uploader-box secondary"
          >
            <div v-if="coverPreviewUrl" class="preview-box small">
              <img :src="coverPreviewUrl" class="preview-img" alt="封面预览" />
              <div class="preview-bar">
                <span class="file-name">{{ coverFile?.name }}</span>
                <span class="reselect">替换封面</span>
              </div>
            </div>
            <div v-else class="upload-placeholder compact">
              <el-icon class="up-ico small"><PictureRounded /></el-icon>
              <div class="up-title">点击或拖拽上传航拍视频封面图</div>
              <div class="up-sub">用于在航拍广场展示精美缩略图</div>
            </div>
          </el-upload>
        </el-card>
      </el-col>

      <!-- 右侧：作品元数据与水印样式可视化配置 -->
      <el-col :xs="24" :lg="14">
        <el-card shadow="never">
          <template #header>
            <div class="card-title">
              <span><el-icon><EditPen /></el-icon> 作品信息与版权水印策略</span>
            </div>
          </template>

          <el-form :model="form" label-position="top">
            <el-form-item label="作品标题" required>
              <el-input v-model="form.title" size="large" placeholder="例如：西湖湖滨日落高空全景（含 D-Log 调色对比）" />
            </el-form-item>

            <el-row :gutter="14">
              <el-col :xs="24" :sm="12">
                <el-form-item label="影像分类">
                  <el-select v-model="form.categoryId" placeholder="请选择分类" clearable style="width: 100%">
                    <el-option v-for="c in categories" :key="c.id" :label="c.name" :value="c.id" />
                  </el-select>
                </el-form-item>
              </el-col>
              <el-col :xs="24" :sm="12">
                <el-form-item label="归档至个人专辑">
                  <el-select v-model="form.albumId" placeholder="可选：选择航拍专辑" clearable style="width: 100%">
                    <el-option v-for="a in albums" :key="a.id" :label="a.name" :value="a.id" />
                  </el-select>
                </el-form-item>
              </el-col>
            </el-row>

            <el-row :gutter="14">
              <el-col :xs="24" :sm="12">
                <el-form-item label="关联航拍机位">
                  <el-select v-model="form.spotId" placeholder="可选：关联已有航拍机位" clearable style="width: 100%">
                    <el-option v-for="s in spots" :key="s.id" :label="`${s.city} · ${s.name}`" :value="s.id" />
                  </el-select>
                </el-form-item>
              </el-col>
              <el-col :xs="24" :sm="12">
                <el-form-item label="无人机型号（EXIF 未识别时补充）">
                  <el-input v-model="form.droneModel" prefix-icon="Camera" placeholder="照片含 EXIF 时会自动填充" />
                </el-form-item>
              </el-col>
            </el-row>

            <el-form-item v-if="!isVideoSelected && compareFile" label="双图对比标签（用 / 分隔左右名称）">
              <el-input v-model="form.compareLabel" placeholder="例如：D-Log 灰片原图 / 调色成片" />
            </el-form-item>

            <el-form-item label="作品描述">
              <el-input v-model="form.description" type="textarea" :rows="3" placeholder="分享本次起飞的机位、光线条件与后期调色思路..." />
            </el-form-item>

            <!-- 版权水印可视化选择区 -->
            <template v-if="!isVideoSelected">
              <div class="wm-header">
                <span class="wm-label"><el-icon><Stamp /></el-icon> 自动版权水印保护</span>
                <el-switch
                  v-model="form.enableWatermark"
                  :active-value="1"
                  :inactive-value="0"
                  active-text="开启保护"
                  inactive-text="关闭水印"
                />
              </div>

              <div v-if="form.enableWatermark === 1" class="wm-grid">
                <div
                  v-for="opt in watermarkStyles"
                  :key="opt.value"
                  class="wm-option"
                  :class="{ active: form.watermarkStyle === opt.value }"
                  @click="form.watermarkStyle = opt.value"
                >
                  <div class="wm-demo" :class="opt.cls">
                    <div class="wm-demo-sky"></div>
                    <div v-if="opt.value === 'EXIF_FRAME'" class="wm-demo-bar">
                      <span>DJI Mini 4</span>
                      <span>f/1.7 1/640s</span>
                    </div>
                    <span v-else-if="opt.value === 'CORNER'" class="wm-demo-corner">© 瞰迹</span>
                    <span v-else class="wm-demo-tiled">© 瞰迹 · KANJI</span>
                  </div>
                  <div class="wm-opt-name">{{ opt.label }}</div>
                  <div class="wm-opt-desc">{{ opt.desc }}</div>
                </div>
              </div>
            </template>

            <el-row :gutter="14" style="margin-top: 16px">
              <el-col :xs="24" :sm="12">
                <el-form-item label="访客下载权限">
                  <el-select v-model="form.allowDownload" style="width: 100%">
                    <el-option v-if="!isVideoSelected" label="仅允许下载版权水印版" value="WATERMARK" />
                    <el-option label="禁止访客下载" value="NONE" />
                    <el-option label="允许下载原始无水印文件" value="ORIGINAL" />
                  </el-select>
                </el-form-item>
              </el-col>
              <el-col :xs="24" :sm="12">
                <el-form-item label="作品可见权限">
                  <el-segmented
                    v-model="form.visibility"
                    block
                    :options="[
                      { label: '公开共享', value: 'PUBLIC' },
                      { label: '仅自己可见', value: 'PRIVATE' }
                    ]"
                  />
                </el-form-item>
              </el-col>
            </el-row>

            <div class="submit-row">
              <el-button type="primary" size="large" round :loading="submitting" class="submit-btn" @click="handleSubmit">
                <el-icon style="margin-right: 6px"><Promotion /></el-icon>
                立即上传并自动解析处理
              </el-button>
            </div>
          </el-form>
        </el-card>
      </el-col>
    </el-row>
  </div>
</template>

<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import request from '@/api/request'
import { useUserStore } from '@/stores/user'

const router = useRouter()
const userStore = useUserStore()

const mainFile = ref(null)
const mainPreviewUrl = ref('')
const compareFile = ref(null)
const comparePreviewUrl = ref('')
const coverFile = ref(null)
const coverPreviewUrl = ref('')
const submitting = ref(false)

const categories = ref([])
const spots = ref([])
const albums = ref([])

const watermarkStyles = [
  { value: 'EXIF_FRAME', label: '底部 EXIF 相框', desc: '白底印制机型与曝光参数', cls: 'demo-frame' },
  { value: 'CORNER', label: '右下角版权角标', desc: '简洁不遮挡主体构图', cls: 'demo-corner' },
  { value: 'TILED', label: '居中斜纹防盗', desc: '全图平铺强防盗图保护', cls: 'demo-tiled' }
]

const form = reactive({
  title: '',
  description: '',
  categoryId: null,
  spotId: null,
  albumId: null,
  droneModel: '',
  compareLabel: 'D-Log 灰片原图 / 调色成片',
  enableWatermark: 1,
  watermarkStyle: 'EXIF_FRAME',
  allowDownload: 'WATERMARK',
  visibility: 'PUBLIC'
})

const isVideoSelected = computed(() => {
  if (!mainFile.value) return false
  return mainFile.value.type.startsWith('video/') || /\.(mp4|webm|mov|m4v)$/i.test(mainFile.value.name)
})

function formatSize(bytes) {
  if (!bytes) return '0 KB'
  if (bytes > 1024 * 1024) return `${(bytes / 1024 / 1024).toFixed(2)} MB`
  return `${Math.round(bytes / 1024)} KB`
}

function onMainFileChange(uploadFile) {
  const raw = uploadFile.raw
  if (!raw) return
  mainFile.value = raw
  if (mainPreviewUrl.value) URL.revokeObjectURL(mainPreviewUrl.value)
  mainPreviewUrl.value = raw.type.startsWith('image/') ? URL.createObjectURL(raw) : ''
  if (!form.title) {
    form.title = raw.name.replace(/\.[^.]+$/, '')
  }
  if (isVideoSelected.value && form.allowDownload === 'WATERMARK') {
    form.allowDownload = 'ORIGINAL'
  }
}

function onCompareFileChange(uploadFile) {
  const raw = uploadFile.raw
  if (!raw) return
  compareFile.value = raw
  if (comparePreviewUrl.value) URL.revokeObjectURL(comparePreviewUrl.value)
  comparePreviewUrl.value = URL.createObjectURL(raw)
}

function onCoverFileChange(uploadFile) {
  const raw = uploadFile.raw
  if (!raw) return
  coverFile.value = raw
  if (coverPreviewUrl.value) URL.revokeObjectURL(coverPreviewUrl.value)
  coverPreviewUrl.value = URL.createObjectURL(raw)
}

function clearSecondaryFile() {
  compareFile.value = null
  comparePreviewUrl.value = ''
  coverFile.value = null
  coverPreviewUrl.value = ''
}

async function handleSubmit() {
  if (!userStore.token) {
    ElMessage.warning('请先登录后再上传')
    router.push('/login')
    return
  }
  if (!mainFile.value) {
    ElMessage.warning('请先选择航拍图片或短视频')
    return
  }
  if (!form.title.trim()) {
    ElMessage.warning('请填写作品标题')
    return
  }
  const fd = new FormData()
  fd.append('file', mainFile.value)
  if (!isVideoSelected.value && compareFile.value) {
    fd.append('compareFile', compareFile.value)
    fd.append('compareLabel', form.compareLabel)
  }
  if (isVideoSelected.value && coverFile.value) {
    fd.append('coverFile', coverFile.value)
  }
  fd.append('title', form.title)
  fd.append('description', form.description)
  if (form.categoryId) fd.append('categoryId', form.categoryId)
  if (form.spotId) fd.append('spotId', form.spotId)
  if (form.albumId) fd.append('albumId', form.albumId)
  if (form.droneModel.trim()) fd.append('droneModel', form.droneModel.trim())
  fd.append('enableWatermark', form.enableWatermark)
  fd.append('watermarkStyle', form.watermarkStyle)
  fd.append('allowDownload', form.allowDownload)
  fd.append('visibility', form.visibility)

  submitting.value = true
  try {
    const res = await request.post('/media/upload', fd, {
      headers: { 'Content-Type': 'multipart/form-data' }
    })
    ElMessage.success(
      res.data.mediaType === 'VIDEO'
        ? '航拍短视频上传成功！'
        : `上传成功！识别机型：${res.data.droneModel || '无EXIF信息'}`
    )
    router.push(`/media/${res.data.id}`)
  } finally {
    submitting.value = false
  }
}

onMounted(async () => {
  try {
    const [cRes, sRes] = await Promise.all([
      request.get('/categories'),
      request.get('/spots/public/list')
    ])
    categories.value = cRes.data || []
    spots.value = sRes.data || []
    if (userStore.token) {
      const aRes = await request.get('/albums/my')
      albums.value = aRes.data || []
    }
  } catch {
    // ignore
  }
})
</script>

<style scoped>
.page-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 12px;
  margin-bottom: 18px;
}
.page-head h1 {
  margin: 0 0 6px;
  font-size: 24px;
  font-weight: 800;
}
.page-head p {
  margin: 0;
  font-size: 13px;
  color: #64748b;
}
.card-title {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-weight: 700;
  font-size: 14px;
}
.card-title span {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}
.uploader-box :deep(.el-upload-dragger) {
  padding: 0;
  border-radius: 14px;
  border: 2px dashed #cbd5e1;
  background: #f8fafc;
  overflow: hidden;
  transition: border-color 0.2s, background 0.2s;
}
.uploader-box :deep(.el-upload-dragger:hover) {
  border-color: #0284c7;
  background: #f0f9ff;
}
.upload-placeholder {
  padding: 46px 20px;
  text-align: center;
}
.upload-placeholder.compact {
  padding: 26px 16px;
}
.up-ico {
  font-size: 46px;
  color: #0284c7;
  margin-bottom: 10px;
}
.up-ico.small {
  font-size: 32px;
}
.up-title {
  font-size: 14px;
  font-weight: 600;
  color: #1e293b;
  margin-bottom: 6px;
}
.up-title em {
  color: #0284c7;
  font-style: normal;
}
.up-sub {
  font-size: 12px;
  color: #64748b;
}
.preview-box {
  position: relative;
  width: 100%;
  aspect-ratio: 16 / 10;
  background: #0f172a;
}
.preview-box.small {
  aspect-ratio: 16 / 8;
}
.preview-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}
.preview-bar {
  position: absolute;
  inset: auto 0 0 0;
  padding: 10px 14px;
  background: linear-gradient(to top, rgba(2, 6, 23, 0.85), transparent);
  color: #fff;
  display: flex;
  justify-content: space-between;
  font-size: 12px;
}
.file-name {
  max-width: 65%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.reselect {
  color: #7dd3fc;
  font-weight: 600;
}
.preview-video-box {
  padding: 40px 20px;
  background: linear-gradient(135deg, #0f172a, #1e293b);
  color: #fff;
}
.video-ico {
  font-size: 42px;
  color: #38bdf8;
  margin-bottom: 8px;
}
.video-name {
  font-weight: 700;
  margin-bottom: 4px;
}
.video-sub {
  font-size: 12px;
  color: #94a3b8;
}

/* 水印样式可视化卡片 */
.wm-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;
}
.wm-label {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 14px;
  font-weight: 700;
  color: #0f172a;
}
.wm-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 12px;
}
.wm-option {
  border: 2px solid #e2e8f0;
  border-radius: 12px;
  padding: 10px;
  cursor: pointer;
  transition: all 0.2s;
  background: #ffffff;
}
.wm-option:hover {
  border-color: #7dd3fc;
}
.wm-option.active {
  border-color: #0284c7;
  background: #f0f9ff;
  box-shadow: 0 4px 14px rgba(2, 132, 199, 0.14);
}
.wm-demo {
  position: relative;
  height: 62px;
  border-radius: 8px;
  overflow: hidden;
  margin-bottom: 8px;
  display: flex;
  flex-direction: column;
}
.wm-demo-sky {
  flex: 1;
  background: linear-gradient(135deg, #0f172a 0%, #0369a1 60%, #fb923c 100%);
}
.wm-demo-bar {
  height: 18px;
  background: #ffffff;
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 0 6px;
  font-size: 8px;
  font-weight: 700;
  color: #1e293b;
}
.wm-demo-corner {
  position: absolute;
  right: 6px;
  bottom: 4px;
  font-size: 9px;
  font-weight: 700;
  color: rgba(255, 255, 255, 0.9);
}
.wm-demo-tiled {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  transform: rotate(-18deg);
  font-size: 10px;
  font-weight: 700;
  color: rgba(255, 255, 255, 0.45);
}
.wm-opt-name {
  font-size: 13px;
  font-weight: 700;
  color: #0f172a;
}
.wm-opt-desc {
  font-size: 11px;
  color: #64748b;
  margin-top: 2px;
}
.submit-row {
  margin-top: 8px;
}
.submit-btn {
  width: 100%;
  height: 46px;
  font-size: 15px;
  font-weight: 700;
  background: linear-gradient(135deg, #0284c7, #0ea5e9);
  border: none;
}
@media (max-width: 640px) {
  .wm-grid {
    grid-template-columns: 1fr;
  }
}
</style>
