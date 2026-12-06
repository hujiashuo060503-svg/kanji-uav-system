<template>
  <div class="spot-page">
    <div class="page-head">
      <div>
        <h1>优质航拍机位共享</h1>
        <p>汇集飞手实测起飞点、推荐光影时段、地理坐标与适飞注意事项，支持同机位多时段作品对比。</p>
      </div>
      <el-button type="primary" size="large" round @click="openCreateDialog">
        <el-icon style="margin-right: 4px"><LocationInformation /></el-icon>发布新机位
      </el-button>
    </div>

    <el-card shadow="never" class="search-card">
      <div class="search-bar">
        <el-input v-model="city" placeholder="按城市筛选（如杭州、重庆）" clearable prefix-icon="Location" style="width: 220px" @keyup.enter="loadSpots" @clear="loadSpots" />
        <el-input v-model="keyword" placeholder="搜索机位名称..." clearable prefix-icon="Search" style="width: 240px" @keyup.enter="loadSpots" @clear="loadSpots" />
        <el-button type="primary" round @click="loadSpots">筛选机位</el-button>
        <span class="result-count tabular-nums">共 {{ spots.length }} 个精选机位</span>
      </div>
    </el-card>

    <el-row v-if="loading" :gutter="20" style="margin-top: 20px">
      <el-col v-for="n in 3" :key="n" :xs="24" :md="8">
        <el-skeleton animated>
          <template #template>
            <el-skeleton-item variant="image" style="width: 100%; height: 190px; border-radius: 14px" />
            <div style="padding: 12px 0">
              <el-skeleton-item variant="h3" style="width: 60%" />
              <el-skeleton-item variant="text" style="width: 85%; margin-top: 8px" />
            </div>
          </template>
        </el-skeleton>
      </el-col>
    </el-row>

    <el-empty v-else-if="spots.length === 0" description="暂无符合条件的公开机位" style="margin-top: 24px" />

    <el-row v-else :gutter="22" style="margin-top: 20px">
      <el-col v-for="spot in spots" :key="spot.id" :xs="24" :md="8">
        <article class="spot-card" @click="router.push(`/spots/${spot.id}`)">
          <div class="spot-cover">
            <img v-if="spot.coverUrl" :src="spot.coverUrl" class="cover-img" :alt="spot.name" loading="lazy" />
            <div v-else class="cover-fallback">
              <el-icon style="font-size: 30px"><MapLocation /></el-icon>
              <span>{{ spot.city }} · 航拍起飞点</span>
            </div>
            <div class="cover-badges">
              <span class="city-pill"><el-icon><Location /></el-icon> {{ spot.city }}</span>
              <span v-if="spot.mediaCount > 0" class="count-pill">{{ spot.mediaCount }} 张样片</span>
            </div>
          </div>

          <div class="spot-body">
            <h3 class="spot-title">{{ spot.name }}</h3>
            <p class="spot-address"><el-icon><Place /></el-icon> {{ spot.address || '见地图精确坐标' }}</p>
            <div class="spot-info-box">
              <div class="info-line"><b>推荐时段：</b>{{ spot.bestTime || '全天适飞' }}</div>
              <div class="info-line tips"><b>适飞提示：</b>{{ spot.flightTips || '请遵守当地空域法规' }}</div>
            </div>
            <div class="spot-foot tabular-nums">
              <span class="coord">{{ spot.longitude }}, {{ spot.latitude }}</span>
              <span class="counts">
                <span><el-icon><Star /></el-icon> {{ spot.collectCount || 0 }}</span>
                <span><el-icon><LocationFilled /></el-icon> {{ spot.checkinCount || 0 }}</span>
              </span>
            </div>
          </div>
        </article>
      </el-col>
    </el-row>

    <el-dialog v-model="dialogVisible" title="发布新航拍机位（点击地图自动回填经纬度）" width="700px" @opened="initPickerMap">
      <div ref="pickerMapRef" class="picker-map"></div>
      <el-form :model="spotForm" label-width="100px" style="margin-top: 16px">
        <el-row :gutter="12">
          <el-col :span="12">
            <el-form-item label="机位名称" required>
              <el-input v-model="spotForm.name" placeholder="例如：西湖断桥东侧起飞点" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="所在城市" required>
              <el-input v-model="spotForm.city" placeholder="例如：杭州" />
            </el-form-item>
          </el-col>
        </el-row>
        <el-row :gutter="12">
          <el-col :span="12">
            <el-form-item label="经度" required>
              <el-input-number v-model="spotForm.longitude" :precision="6" :step="0.001" style="width: 100%" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="纬度" required>
              <el-input-number v-model="spotForm.latitude" :precision="6" :step="0.001" style="width: 100%" />
            </el-form-item>
          </el-col>
        </el-row>
        <el-form-item label="起飞点地址">
          <el-input v-model="spotForm.address" placeholder="详细地址或周边地标说明" />
        </el-form-item>
        <el-form-item label="推荐时段">
          <el-input v-model="spotForm.bestTime" placeholder="例如：日出后1小时 / 19:00-21:00" />
        </el-form-item>
        <el-form-item label="适飞提示">
          <el-input v-model="spotForm.flightTips" type="textarea" :rows="2" placeholder="限高、风力、高压线或报备注意事项" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button round @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" round :loading="saving" @click="submitSpot">提交机位</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { onMounted, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import L from 'leaflet'
import request from '@/api/request'
import { useUserStore } from '@/stores/user'

const router = useRouter()
const userStore = useUserStore()

const spots = ref([])
const loading = ref(true)
const city = ref('')
const keyword = ref('')
const dialogVisible = ref(false)
const saving = ref(false)
const pickerMapRef = ref(null)
let pickerMap = null
let pickerMarker = null

const spotForm = reactive({
  name: '',
  city: '',
  address: '',
  longitude: 120.1551,
  latitude: 30.2741,
  bestTime: '',
  flightTips: ''
})

async function loadSpots() {
  loading.value = true
  try {
    const res = await request.get('/spots/public/list', {
      params: { city: city.value, keyword: keyword.value }
    })
    spots.value = res.data || []
  } catch {
    // ignore
  } finally {
    loading.value = false
  }
}

function openCreateDialog() {
  if (!userStore.token) {
    ElMessage.warning('请先登录后再发布机位')
    router.push('/login')
    return
  }
  dialogVisible.value = true
}

function initPickerMap() {
  if (pickerMap) {
    pickerMap.invalidateSize()
    return
  }
  pickerMap = L.map(pickerMapRef.value).setView([spotForm.latitude, spotForm.longitude], 6)
  L.tileLayer('https://webrd0{s}.is.autonavi.com/appmaptile?lang=zh_cn&size=1&scale=1&style=8&x={x}&y={y}&z={z}', {
    subdomains: ['1', '2', '3', '4']
  }).addTo(pickerMap)

  pickerMarker = L.circleMarker([spotForm.latitude, spotForm.longitude], {
    radius: 8,
    color: '#ef4444',
    fillColor: '#f87171',
    fillOpacity: 0.9
  }).addTo(pickerMap)

  pickerMap.on('click', (e) => {
    spotForm.latitude = Number(e.latlng.lat.toFixed(6))
    spotForm.longitude = Number(e.latlng.lng.toFixed(6))
    pickerMarker.setLatLng(e.latlng)
  })
}

async function submitSpot() {
  if (!spotForm.name.trim() || !spotForm.city.trim()) {
    ElMessage.warning('请填写机位名称和所在城市')
    return
  }
  saving.value = true
  try {
    await request.post('/spots', spotForm)
    ElMessage.success(userStore.userInfo?.role === 'ADMIN' ? '机位已发布并上架' : '机位已提交，等待管理员审核')
    dialogVisible.value = false
    loadSpots()
  } finally {
    saving.value = false
  }
}

onMounted(loadSpots)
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
.search-bar {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}
.result-count {
  margin-left: auto;
  font-size: 13px;
  color: #64748b;
}
.spot-card {
  background: #ffffff;
  border-radius: 16px;
  overflow: hidden;
  border: 1px solid rgba(226, 232, 240, 0.85);
  box-shadow: 0 4px 16px rgba(15, 23, 42, 0.05);
  margin-bottom: 22px;
  cursor: pointer;
  transition: transform 0.25s ease, box-shadow 0.25s ease;
}
.spot-card:hover {
  transform: translateY(-5px);
  box-shadow: 0 16px 34px rgba(15, 23, 42, 0.11);
}
.spot-cover {
  position: relative;
  aspect-ratio: 16 / 9;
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
.spot-card:hover .cover-img {
  transform: scale(1.06);
}
.cover-fallback {
  width: 100%;
  height: 100%;
  background: linear-gradient(135deg, #0f172a, #0369a1);
  color: #e0f2fe;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 6px;
  font-size: 14px;
  font-weight: 600;
}
.cover-badges {
  position: absolute;
  top: 12px;
  left: 12px;
  right: 12px;
  display: flex;
  justify-content: space-between;
}
.city-pill,
.count-pill {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 4px 10px;
  border-radius: 999px;
  font-size: 11px;
  font-weight: 600;
  color: #fff;
  backdrop-filter: blur(8px);
}
.city-pill {
  background: rgba(2, 132, 199, 0.88);
}
.count-pill {
  background: rgba(15, 23, 42, 0.68);
}
.spot-body {
  padding: 15px 16px;
}
.spot-title {
  margin: 0 0 6px;
  font-size: 16px;
  font-weight: 700;
  color: #0f172a;
}
.spot-address {
  margin: 0 0 10px;
  font-size: 12px;
  color: #64748b;
  display: flex;
  align-items: center;
  gap: 4px;
}
.spot-info-box {
  background: #f8fafc;
  border-radius: 10px;
  padding: 10px 12px;
  margin-bottom: 12px;
}
.info-line {
  font-size: 12px;
  color: #334155;
  line-height: 1.55;
}
.info-line.tips {
  margin-top: 4px;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
.spot-foot {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 12px;
}
.coord {
  color: #0284c7;
  font-weight: 600;
}
.counts {
  display: flex;
  gap: 12px;
  color: #64748b;
}
.counts span {
  display: inline-flex;
  align-items: center;
  gap: 3px;
}
.picker-map {
  width: 100%;
  height: 250px;
  border-radius: 10px;
}
</style>
