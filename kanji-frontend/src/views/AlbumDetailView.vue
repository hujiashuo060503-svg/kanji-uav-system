<template>
  <div v-if="detail">
    <el-breadcrumb separator="/" style="margin-bottom: 16px">
      <el-breadcrumb-item :to="{ path: '/albums' }">航拍专辑</el-breadcrumb-item>
      <el-breadcrumb-item>{{ album.name }}</el-breadcrumb-item>
    </el-breadcrumb>

    <el-card shadow="never">
      <div class="album-header">
        <div>
          <h1 style="margin: 0 0 8px; font-size: 24px">{{ album.name }}</h1>
          <p class="desc">{{ album.description || '暂无专辑简介' }}</p>
          <div class="meta">
            <span>创作者：<b>@{{ album.authorNickname }}</b></span>
            <span> · 共 {{ mediaList.length }} 件作品</span>
            <span> · 分享码：<el-tag size="small" effect="plain">{{ album.shareCode }}</el-tag></span>
          </div>
        </div>
        <div class="actions">
          <el-button type="primary" round @click="copyShareLink">
            <el-icon style="margin-right: 4px"><Share /></el-icon>复制分享链接
          </el-button>
          <el-button round @click="router.push('/albums')">返回专辑广场</el-button>
        </div>
      </div>
    </el-card>

    <el-empty v-if="mediaList.length === 0" description="该专辑下暂无公开作品" style="margin-top: 24px" />
    <el-row v-else :gutter="20" style="margin-top: 20px">
      <el-col v-for="m in mediaList" :key="m.id" :xs="24" :sm="12" :md="8">
        <article class="item-card" @click="router.push(`/media/${m.id}`)">
          <div class="img-box">
            <img v-if="m.thumbUrl || m.mediaType !== 'VIDEO'" :src="m.thumbUrl || m.watermarkUrl" class="item-img" />
            <div v-else class="video-box">▶ 航拍视频</div>
          </div>
          <div class="item-info">
            <div class="item-title">{{ m.title }}</div>
            <div class="item-sub tabular-nums">{{ m.droneModel || '未识别机型' }} · 👁 {{ m.viewCount || 0 }} · ❤ {{ m.likeCount || 0 }}</div>
          </div>
        </article>
      </el-col>
    </el-row>
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import request from '@/api/request'

const route = useRoute()
const router = useRouter()
const detail = ref(null)

const album = computed(() => detail.value?.album || {})
const mediaList = computed(() => detail.value?.mediaList || [])

async function copyShareLink() {
  try {
    await navigator.clipboard.writeText(window.location.href)
    ElMessage.success('专辑分享链接已复制到剪贴板')
  } catch {
    ElMessage.info(`分享链接：${window.location.href}`)
  }
}

onMounted(async () => {
  const res = await request.get(`/albums/public/${route.params.id}`)
  detail.value = res.data
})
</script>

<style scoped>
.album-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  flex-wrap: wrap;
  gap: 14px;
}
.desc {
  margin: 0 0 8px;
  color: #475569;
  font-size: 14px;
}
.meta {
  font-size: 13px;
  color: #64748b;
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
}
.actions {
  display: flex;
  gap: 10px;
}
.item-card {
  background: #ffffff;
  border-radius: 14px;
  overflow: hidden;
  border: 1px solid #e2e8f0;
  margin-bottom: 20px;
  cursor: pointer;
  transition: transform 0.2s, box-shadow 0.2s;
}
.item-card:hover {
  transform: translateY(-4px);
  box-shadow: 0 12px 26px rgba(15, 23, 42, 0.1);
}
.img-box {
  aspect-ratio: 16 / 10;
  overflow: hidden;
  background: #0f172a;
}
.item-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}
.video-box {
  width: 100%;
  height: 100%;
  color: #e2e8f0;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 18px;
}
.item-info {
  padding: 12px 14px;
}
.item-title {
  font-weight: 700;
  font-size: 14px;
  margin-bottom: 4px;
}
.item-sub {
  font-size: 12px;
  color: #64748b;
}
</style>
