<template>
  <div class="map-page">
    <div class="page-head">
      <div>
        <h1>航迹地图足迹</h1>
        <p>在地图上可视化浏览所有带 GPS 坐标的航拍影像与优质机位，点击圆点即可预览作品参数。</p>
      </div>
      <div class="layer-controls">
        <el-checkbox v-model="showSpots" border size="small" @change="refreshLayers">
          <span class="dot blue"></span> 航拍机位 ({{ spots.length }})
        </el-checkbox>
        <el-checkbox v-model="showMedia" border size="small" @change="refreshLayers">
          <span class="dot green"></span> GPS 航拍影像 ({{ mediaPoints.length }})
        </el-checkbox>
      </div>
    </div>

    <el-card shadow="never" :body-style="{ padding: '12px' }">
      <div ref="mapRef" class="map-box"></div>
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue'
import L from 'leaflet'
import request from '@/api/request'
import type { FlightSpot, MediaItem } from '@/types/api'

const mapRef = ref<HTMLDivElement | null>(null)
const spots = ref<FlightSpot[]>([])
const mediaPoints = ref<MediaItem[]>([])
const showSpots = ref<boolean>(true)
const showMedia = ref<boolean>(true)

let map: L.Map | null = null
let spotLayer: L.LayerGroup | null = null
let mediaLayer: L.LayerGroup | null = null

function refreshLayers(): void {
  if (!map) return
  if (spotLayer) {
    if (showSpots.value) spotLayer.addTo(map)
    else map.removeLayer(spotLayer)
  }
  if (mediaLayer) {
    if (showMedia.value) mediaLayer.addTo(map)
    else map.removeLayer(mediaLayer)
  }
}

onMounted(async () => {
  if (!mapRef.value) return
  map = L.map(mapRef.value).setView([31.2, 112.5], 5)
  L.tileLayer('https://webrd0{s}.is.autonavi.com/appmaptile?lang=zh_cn&size=1&scale=1&style=8&x={x}&y={y}&z={z}', {
    subdomains: ['1', '2', '3', '4'],
    attribution: '© 瞰迹航迹地图'
  }).addTo(map)

  spotLayer = L.layerGroup().addTo(map)
  mediaLayer = L.layerGroup().addTo(map)

  try {
    const [spotRes, mediaRes] = await Promise.all([
      request.get<FlightSpot[]>('/spots/public/list'),
      request.get<MediaItem[]>('/media/public/map-points')
    ])
    spots.value = spotRes.data || []
    mediaPoints.value = mediaRes.data || []

    spots.value.forEach((spot) => {
      if (spot.latitude && spot.longitude && spotLayer) {
        L.circleMarker([spot.latitude, spot.longitude], {
          radius: 10,
          color: '#0284c7',
          weight: 2,
          fillColor: '#38bdf8',
          fillOpacity: 0.85
        })
          .bindPopup(
            `<b>📍 ${spot.name}</b><br/>城市：${spot.city}<br/>推荐时段：${spot.bestTime || '全天'}<br/><a href="/spots/${spot.id}" style="color:#0284c7;font-weight:600">查看机位详情与同机位对比 →</a>`
          )
          .addTo(spotLayer)
      }
    })

    mediaPoints.value.forEach((m) => {
      if (m.latitude && m.longitude && mediaLayer) {
        const imgHtml = m.thumbUrl
          ? `<img src="${m.thumbUrl}" style="width:200px;height:115px;object-fit:cover;border-radius:8px;margin:6px 0;display:block" />`
          : ''
        L.circleMarker([m.latitude, m.longitude], {
          radius: 8,
          color: '#059669',
          weight: 2,
          fillColor: '#34d399',
          fillOpacity: 0.92
        })
          .bindPopup(
            `<b>📷 ${m.title}</b>${imgHtml}机型：${m.droneModel || '未识别'}${m.altitude ? ` · 海拔 ${m.altitude}m` : ''}<br/>作者：@${m.authorNickname}<br/><a href="/media/${m.id}" style="color:#059669;font-weight:600">查看高清作品与 EXIF →</a>`
          )
          .addTo(mediaLayer)
      }
    })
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
  margin-bottom: 16px;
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
.layer-controls {
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
}
.dot {
  display: inline-block;
  width: 9px;
  height: 9px;
  border-radius: 50%;
  margin-right: 4px;
}
.dot.blue {
  background: #0284c7;
}
.dot.green {
  background: #10b981;
}
.map-box {
  width: 100%;
  height: 600px;
  border-radius: 12px;
  overflow: hidden;
}
</style>
