<template>
  <div class="home-page">
    <!-- 沉浸式电影感轮播横幅 -->
    <div v-if="banners.length > 0" class="banner-wrap">
      <el-carousel height="420px" :interval="5500" arrow="hover" trigger="click">
        <el-carousel-item v-for="b in banners" :key="b.id">
          <div class="banner-slide" :style="{ backgroundImage: `url(${b.imageUrl})` }" @click="goBanner(b.linkUrl)">
            <div class="banner-mask">
              <div class="banner-content">
                <span class="banner-pill">
                  <el-icon><StarFilled /></el-icon>
                  瞰迹精选航拍
                </span>
                <h1>{{ b.title }}</h1>
                <p>{{ b.subtitle }}</p>
                <div class="hero-btns" @click.stop>
                  <el-button type="primary" size="large" round @click="goBanner(b.linkUrl)">
                    立即探索 <el-icon style="margin-left: 4px"><Right /></el-icon>
                  </el-button>
                  <el-button size="large" round class="glass-btn" @click="router.push('/map')">
                    <el-icon style="margin-right: 4px"><MapLocation /></el-icon> 航迹地图
                  </el-button>
                  <el-button size="large" round class="glass-btn" @click="router.push('/upload')">
                    <el-icon style="margin-right: 4px"><UploadFilled /></el-icon> 发布航拍
                  </el-button>
                </div>
              </div>
            </div>
          </div>
        </el-carousel-item>
      </el-carousel>
    </div>

    <div v-else class="hero-fallback">
      <h1>瞰迹 · 俯瞰视界，记录每一次航拍足迹</h1>
      <p>EXIF/GPS 元数据自动解析 · 航迹地图聚合 · 自动版权水印保护 · 同机位双图卷帘对比</p>
      <div class="hero-btns">
        <el-button type="primary" size="large" round @click="router.push('/upload')">上传航拍影像</el-button>
        <el-button size="large" round class="glass-btn" @click="router.push('/map')">探索航迹地图</el-button>
      </div>
    </div>

    <!-- 悬浮毛玻璃多维检索胶囊条 -->
    <div class="floating-filter">
      <div class="filter-bar">
        <el-input
          v-model="query.keyword"
          placeholder="搜索作品标题、地点或关键词..."
          clearable
          prefix-icon="Search"
          style="width: 240px"
          @keyup.enter="loadMedia"
          @clear="loadMedia"
        />
        <el-select v-model="query.categoryId" placeholder="全部分类" clearable style="width: 145px" @change="loadMedia">
          <el-option v-for="c in categories" :key="c.id" :label="c.name" :value="c.id" />
        </el-select>
        <el-select v-model="query.mediaType" placeholder="作品类型" clearable style="width: 130px" @change="loadMedia">
          <el-option label="航拍照片" value="IMAGE" />
          <el-option label="航拍短视频" value="VIDEO" />
        </el-select>
        <el-input
          v-model="query.droneModel"
          placeholder="筛选机型（如 Mini 4）"
          clearable
          prefix-icon="Camera"
          style="width: 185px"
          @keyup.enter="loadMedia"
          @clear="loadMedia"
        />
        <el-segmented
          v-model="query.sort"
          :options="[
            { label: '最新发布', value: 'latest' },
            { label: '热门优选', value: 'hot' }
          ]"
          @change="loadMedia"
        />
        <el-button type="primary" round @click="loadMedia">
          <el-icon style="margin-right: 4px"><Search /></el-icon>筛选
        </el-button>
      </div>
    </div>

    <!-- 作品画廊头部 -->
    <div class="gallery-header">
      <div class="gallery-title-group">
        <h2>航拍作品广场</h2>
        <span class="gallery-count tabular-nums">共 {{ mediaList.length }} 件已审核公开作品</span>
      </div>
      <div class="quick-cats">
        <el-check-tag :checked="!query.categoryId" @change="selectCategory(null)">全部</el-check-tag>
        <el-check-tag
          v-for="c in categories"
          :key="c.id"
          :checked="query.categoryId === c.id"
          @change="selectCategory(c.id)"
        >
          {{ c.name }}
        </el-check-tag>
      </div>
    </div>

    <!-- 骨架屏加载态 -->
    <el-row v-if="loading" :gutter="20">
      <el-col v-for="n in 6" :key="n" :xs="24" :sm="12" :md="8">
        <el-skeleton animated style="margin-bottom: 20px">
          <template #template>
            <el-skeleton-item variant="image" style="width: 100%; height: 220px; border-radius: 14px" />
            <div style="padding: 12px 4px">
              <el-skeleton-item variant="h3" style="width: 65%" />
              <el-skeleton-item variant="text" style="width: 45%; margin-top: 8px" />
            </div>
          </template>
        </el-skeleton>
      </el-col>
    </el-row>

    <el-empty v-else-if="mediaList.length === 0" description="暂无符合条件的公开航拍影像">
      <el-button type="primary" round @click="router.push('/upload')">上传第一件作品</el-button>
    </el-empty>

    <!-- 摄影画廊网格 -->
    <el-row v-else :gutter="22">
      <el-col v-for="item in mediaList" :key="item.id" :xs="24" :sm="12" :md="8">
        <article class="gallery-card" @click="router.push(`/media/${item.id}`)">
          <div class="thumb-wrap">
            <img
              v-if="item.thumbUrl || item.mediaType !== 'VIDEO'"
              :src="item.thumbUrl || item.watermarkUrl"
              class="media-thumb"
              :alt="item.title"
              loading="lazy"
            />
            <div v-else class="video-placeholder">
              <div class="play-icon"><el-icon><VideoPlay /></el-icon></div>
              <span>航拍短视频</span>
            </div>

            <div class="thumb-badges">
              <span v-if="item.mediaType === 'VIDEO'" class="pill pill-video">
                <el-icon><Film /></el-icon> 航拍视频
              </span>
              <span v-else-if="item.compareUrl" class="pill pill-compare">
                ⇄ 双图卷帘对比
              </span>
              <span v-if="item.altitude" class="pill pill-alt tabular-nums">
                ⛰ {{ item.altitude }}m
              </span>
            </div>

            <div class="thumb-overlay">
              <span class="overlay-model">
                <el-icon><Camera /></el-icon>
                {{ item.droneModel || '未识别机型' }}
              </span>
              <span class="overlay-cta">查看详情 →</span>
            </div>
          </div>

          <div class="card-body">
            <h3 class="media-title" :title="item.title">{{ item.title }}</h3>
            <div class="card-footer">
              <div class="author-info">
                <el-avatar :size="24" class="mini-avatar">
                  {{ (item.authorNickname || '飞').slice(0, 1) }}
                </el-avatar>
                <span>{{ item.authorNickname }}</span>
              </div>
              <div class="media-stats tabular-nums">
                <span title="浏览量"><el-icon><View /></el-icon> {{ item.viewCount || 0 }}</span>
                <span title="点赞数"><el-icon><Pointer /></el-icon> {{ item.likeCount || 0 }}</span>
                <span title="收藏数"><el-icon><Star /></el-icon> {{ item.collectCount || 0 }}</span>
              </div>
            </div>
          </div>
        </article>
      </el-col>
    </el-row>
  </div>
</template>

<script setup>
import { onMounted, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import request from '@/api/request'

const router = useRouter()
const banners = ref([])
const mediaList = ref([])
const categories = ref([])
const loading = ref(true)

const query = reactive({
  keyword: '',
  categoryId: null,
  mediaType: '',
  droneModel: '',
  sort: 'latest'
})

function goBanner(linkUrl) {
  if (!linkUrl) return
  if (linkUrl.startsWith('http')) window.open(linkUrl, '_blank')
  else router.push(linkUrl)
}

function selectCategory(id) {
  query.categoryId = id
  loadMedia()
}

async function loadMedia() {
  loading.value = true
  try {
    const res = await request.get('/media/public/list', { params: query })
    mediaList.value = res.data || []
  } catch {
    // ignore
  } finally {
    loading.value = false
  }
}

onMounted(async () => {
  try {
    const [bRes, cRes] = await Promise.all([
      request.get('/banners/public'),
      request.get('/categories')
    ])
    banners.value = bRes.data || []
    categories.value = cRes.data || []
  } catch {
    // ignore
  }
  loadMedia()
})
</script>

<style scoped>
.banner-wrap {
  border-radius: 20px;
  overflow: hidden;
  box-shadow: 0 20px 44px rgba(15, 23, 42, 0.16);
}
.banner-slide {
  width: 100%;
  height: 100%;
  background-size: cover;
  background-position: center;
  cursor: pointer;
}
.banner-mask {
  width: 100%;
  height: 100%;
  background: linear-gradient(
    95deg,
    rgba(2, 6, 23, 0.84) 0%,
    rgba(15, 23, 42, 0.45) 52%,
    rgba(15, 23, 42, 0.12) 100%
  );
  display: flex;
  align-items: center;
  padding: 0 56px 26px;
}
.banner-content {
  max-width: 640px;
  color: #ffffff;
}
.banner-pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 5px 14px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 600;
  background: rgba(14, 165, 233, 0.25);
  border: 1px solid rgba(56, 189, 248, 0.55);
  color: #e0f2fe;
  backdrop-filter: blur(6px);
  margin-bottom: 14px;
}
.banner-content h1 {
  margin: 0 0 12px;
  font-size: 34px;
  font-weight: 800;
  letter-spacing: 0.5px;
  line-height: 1.25;
  text-shadow: 0 4px 16px rgba(0, 0, 0, 0.35);
}
.banner-content p {
  margin: 0 0 26px;
  font-size: 15px;
  color: #e2e8f0;
  line-height: 1.65;
}
.hero-fallback {
  padding: 54px 48px;
  border-radius: 20px;
  background: linear-gradient(135deg, #0f172a 0%, #0369a1 100%);
  color: #fff;
}
.hero-btns {
  display: flex;
  gap: 12px;
  flex-wrap: wrap;
}
.glass-btn {
  background: rgba(255, 255, 255, 0.16) !important;
  border: 1px solid rgba(255, 255, 255, 0.36) !important;
  color: #ffffff !important;
  backdrop-filter: blur(8px);
}
.glass-btn:hover {
  background: rgba(255, 255, 255, 0.28) !important;
}

/* 悬浮毛玻璃搜索胶囊条 */
.floating-filter {
  position: relative;
  z-index: 10;
  margin: -28px 24px 26px;
  padding: 14px 18px;
  border-radius: 16px;
  background: rgba(255, 255, 255, 0.92);
  backdrop-filter: blur(16px);
  border: 1px solid rgba(226, 232, 240, 0.9);
  box-shadow: 0 12px 32px rgba(15, 23, 42, 0.08);
}
.filter-bar {
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
}

.gallery-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 12px;
  margin-bottom: 18px;
}
.gallery-title-group {
  display: flex;
  align-items: baseline;
  gap: 12px;
}
.gallery-title-group h2 {
  margin: 0;
  font-size: 22px;
  font-weight: 800;
  color: #0f172a;
}
.gallery-count {
  font-size: 13px;
  color: #64748b;
}
.quick-cats {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

/* 摄影画廊卡片 */
.gallery-card {
  background: #ffffff;
  border-radius: 16px;
  overflow: hidden;
  margin-bottom: 22px;
  cursor: pointer;
  border: 1px solid rgba(226, 232, 240, 0.85);
  box-shadow: 0 4px 16px rgba(15, 23, 42, 0.05);
  transition: transform 0.25s ease, box-shadow 0.25s ease;
}
.gallery-card:hover {
  transform: translateY(-6px);
  box-shadow: 0 18px 36px rgba(15, 23, 42, 0.12);
}
.thumb-wrap {
  position: relative;
  overflow: hidden;
  aspect-ratio: 16 / 10;
  background: #0f172a;
}
.media-thumb {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
  transition: transform 0.45s cubic-bezier(0.22, 1, 0.36, 1);
}
.gallery-card:hover .media-thumb {
  transform: scale(1.06);
}
.video-placeholder {
  width: 100%;
  height: 100%;
  background: linear-gradient(135deg, #0f172a, #1e293b);
  color: #e2e8f0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 8px;
}
.play-icon {
  width: 52px;
  height: 52px;
  border-radius: 50%;
  background: rgba(14, 165, 233, 0.9);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 24px;
}
.thumb-badges {
  position: absolute;
  top: 12px;
  left: 12px;
  right: 12px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
  pointer-events: none;
}
.pill {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 4px 10px;
  border-radius: 999px;
  font-size: 11px;
  font-weight: 600;
  backdrop-filter: blur(8px);
  color: #ffffff;
}
.pill-compare {
  background: rgba(245, 158, 11, 0.9);
}
.pill-video {
  background: rgba(239, 68, 68, 0.9);
}
.pill-alt {
  margin-left: auto;
  background: rgba(15, 23, 42, 0.62);
}
.thumb-overlay {
  position: absolute;
  inset: auto 0 0 0;
  padding: 28px 14px 10px;
  background: linear-gradient(to top, rgba(2, 6, 23, 0.78), transparent);
  color: #e2e8f0;
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 12px;
}
.overlay-model {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-weight: 500;
}
.overlay-cta {
  opacity: 0;
  transform: translateX(-6px);
  transition: all 0.25s ease;
  color: #7dd3fc;
  font-weight: 600;
}
.gallery-card:hover .overlay-cta {
  opacity: 1;
  transform: translateX(0);
}
.card-body {
  padding: 14px 16px 15px;
}
.media-title {
  margin: 0 0 12px;
  font-size: 15px;
  font-weight: 700;
  color: #0f172a;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.card-footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 10px;
}
.author-info {
  display: flex;
  align-items: center;
  gap: 7px;
  font-size: 12px;
  color: #475569;
  font-weight: 500;
}
.mini-avatar {
  background: linear-gradient(135deg, #0284c7, #38bdf8);
  color: #fff;
  font-size: 11px;
  font-weight: 700;
}
.media-stats {
  display: flex;
  gap: 12px;
  font-size: 12px;
  color: #64748b;
}
.media-stats span {
  display: inline-flex;
  align-items: center;
  gap: 3px;
}
</style>
