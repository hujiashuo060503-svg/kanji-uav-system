<template>
  <div class="album-page">
    <div class="page-head">
      <div>
        <h1>公开航拍专辑</h1>
        <p>将同一次飞行任务或同一主题的航拍作品系统归档，支持一键生成分享链接。</p>
      </div>
      <el-button type="primary" size="large" round @click="router.push('/my')">
        <el-icon style="margin-right: 4px"><FolderAdd /></el-icon>管理 / 新建我的专辑
      </el-button>
    </div>

    <el-row v-if="loading" :gutter="20">
      <el-col v-for="n in 3" :key="n" :xs="24" :md="8">
        <el-skeleton animated>
          <template #template>
            <el-skeleton-item variant="image" style="width: 100%; height: 200px; border-radius: 14px" />
            <el-skeleton-item variant="h3" style="width: 60%; margin-top: 10px" />
          </template>
        </el-skeleton>
      </el-col>
    </el-row>

    <el-empty v-else-if="albums.length === 0" description="暂无公开航拍专辑" />

    <el-row v-else :gutter="22">
      <el-col v-for="a in albums" :key="a.id" :xs="24" :sm="12" :md="8">
        <article class="album-card" @click="router.push(`/albums/${a.id}`)">
          <div class="cover-box">
            <img v-if="a.coverUrl" :src="a.coverUrl" class="cover-img" :alt="a.name" loading="lazy" />
            <div v-else class="cover-fallback">瞰迹航拍专辑</div>
            <span class="count-badge tabular-nums">
              <el-icon><Picture /></el-icon> {{ a.mediaCount || 0 }} 件作品
            </span>
          </div>
          <div class="album-body">
            <h3 class="album-name">{{ a.name }}</h3>
            <p class="album-desc">{{ a.description || '精选同主题航拍影像归档合集' }}</p>
            <div class="album-foot">
              <div class="author">
                <el-avatar :size="22" class="a-avatar">{{ (a.authorNickname || '飞').slice(0, 1) }}</el-avatar>
                <span>{{ a.authorNickname }}</span>
              </div>
              <el-tag size="small" effect="plain" round>分享码 {{ a.shareCode }}</el-tag>
            </div>
          </div>
        </article>
      </el-col>
    </el-row>
  </div>
</template>

<script setup>
import { onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import request from '@/api/request'

const router = useRouter()
const albums = ref([])
const loading = ref(true)

onMounted(async () => {
  try {
    const res = await request.get('/albums/public/list')
    albums.value = res.data || []
  } finally {
    loading.value = false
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
  margin-bottom: 20px;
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
.album-card {
  background: #ffffff;
  border-radius: 16px;
  overflow: hidden;
  margin-bottom: 22px;
  border: 1px solid rgba(226, 232, 240, 0.85);
  box-shadow: 0 4px 16px rgba(15, 23, 42, 0.05);
  cursor: pointer;
  transition: transform 0.25s ease, box-shadow 0.25s ease;
}
.album-card:hover {
  transform: translateY(-5px);
  box-shadow: 0 16px 34px rgba(15, 23, 42, 0.11);
}
.cover-box {
  position: relative;
  aspect-ratio: 16 / 10;
  overflow: hidden;
  background: #0f172a;
}
.cover-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
  transition: transform 0.45s ease;
}
.album-card:hover .cover-img {
  transform: scale(1.06);
}
.cover-fallback {
  width: 100%;
  height: 100%;
  background: linear-gradient(135deg, #0f172a, #0284c7);
  color: #e0f2fe;
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: 700;
  font-size: 18px;
}
.count-badge {
  position: absolute;
  top: 12px;
  right: 12px;
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 4px 11px;
  border-radius: 999px;
  font-size: 11px;
  font-weight: 600;
  color: #fff;
  background: rgba(15, 23, 42, 0.72);
  backdrop-filter: blur(8px);
}
.album-body {
  padding: 15px 16px;
}
.album-name {
  margin: 0 0 6px;
  font-size: 16px;
  font-weight: 700;
}
.album-desc {
  font-size: 13px;
  color: #475569;
  margin: 0 0 12px;
  min-height: 38px;
  line-height: 1.55;
}
.album-foot {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 12px;
  color: #64748b;
}
.author {
  display: flex;
  align-items: center;
  gap: 6px;
}
.a-avatar {
  background: linear-gradient(135deg, #0284c7, #38bdf8);
  color: #fff;
  font-size: 10px;
  font-weight: 700;
}
</style>
