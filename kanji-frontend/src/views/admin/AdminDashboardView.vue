<template>
  <el-card shadow="never">
    <template #header>
      <div class="admin-header">
        <div class="admin-title">
          <el-icon style="color: #0284c7; font-size: 20px"><DataAnalysis /></el-icon>
          <span>瞰迹 · 后台审核与运营管理中心</span>
        </div>
        <el-button round size="small" @click="loadAll">
          <el-icon style="margin-right: 4px"><Refresh /></el-icon>刷新数据
        </el-button>
      </div>
    </template>

    <el-tabs v-model="activeTab" @tab-change="onTabChange">
      <!-- 1. 数据统计看板 -->
      <el-tab-pane label="数据统计看板" name="stats">
        <el-row :gutter="16">
          <el-col :xs="12" :md="6">
            <div class="stat-tile tile-blue">
              <el-statistic title="注册飞手总数" :value="stats.userCount || 0" />
              <el-icon class="tile-bg-ico"><UserFilled /></el-icon>
            </div>
          </el-col>
          <el-col :xs="12" :md="6">
            <div class="stat-tile tile-cyan">
              <el-statistic :title="`航拍影像总数 (待审 ${stats.pendingMediaCount || 0})`" :value="stats.mediaCount || 0" />
              <el-icon class="tile-bg-ico"><PictureFilled /></el-icon>
            </div>
          </el-col>
          <el-col :xs="12" :md="6">
            <div class="stat-tile tile-emerald">
              <el-statistic :title="`航拍机位总数 (待审 ${stats.pendingSpotCount || 0})`" :value="stats.spotCount || 0" />
              <el-icon class="tile-bg-ico"><LocationFilled /></el-icon>
            </div>
          </el-col>
          <el-col :xs="12" :md="6">
            <div class="stat-tile tile-rose">
              <el-statistic title="待处理举报工单" :value="stats.pendingReportCount || 0" />
              <el-icon class="tile-bg-ico"><WarningFilled /></el-icon>
            </div>
          </el-col>
        </el-row>

        <el-row :gutter="18" style="margin-top: 18px">
          <el-col :xs="24" :lg="12">
            <el-card shadow="never">
              <template #header><b>近 7 日影像上传趋势</b></template>
              <div ref="trendChartRef" class="chart-box"></div>
            </el-card>
          </el-col>
          <el-col :xs="24" :lg="12">
            <el-card shadow="never">
              <template #header><b>热门无人机型号分布</b></template>
              <div ref="droneChartRef" class="chart-box"></div>
            </el-card>
          </el-col>
        </el-row>

        <el-card shadow="never" style="margin-top: 18px">
          <template #header><b>热门航拍城市机位分布</b></template>
          <div ref="cityChartRef" class="chart-box"></div>
        </el-card>
      </el-tab-pane>

      <!-- 2. 影像内容审核 -->
      <el-tab-pane name="media">
        <template #label>
          <el-badge :value="stats.pendingMediaCount || 0" :hidden="!stats.pendingMediaCount" type="warning">
            <span>影像内容审核</span>
          </el-badge>
        </template>
        <el-table :data="mediaList" stripe>
          <el-table-column label="预览（点击放大）" width="140">
            <template #default="{ row }">
              <el-image
                v-if="row.thumbUrl || row.mediaType !== 'VIDEO'"
                :src="row.thumbUrl || row.watermarkUrl"
                :preview-src-list="[row.watermarkUrl || row.fileUrl]"
                preview-teleported
                fit="cover"
                style="width: 96px; height: 56px; border-radius: 6px"
              />
              <el-tag v-else size="small" type="danger">航拍视频</el-tag>
            </template>
          </el-table-column>
          <el-table-column prop="title" label="作品标题" min-width="180" />
          <el-table-column prop="droneModel" label="机型" width="150" />
          <el-table-column label="审核状态" width="110">
            <template #default="{ row }">
              <el-tag :type="statusType(row.auditStatus)" effect="light" round>{{ row.auditStatus }}</el-tag>
            </template>
          </el-table-column>
          <el-table-column prop="auditRemark" label="审核备注" />
          <el-table-column label="操作" width="160">
            <template #default="{ row }">
              <el-button size="small" type="success" link @click="auditMedia(row.id, 'APPROVED')">通过</el-button>
              <el-button size="small" type="danger" link @click="rejectMedia(row.id)">驳回</el-button>
            </template>
          </el-table-column>
        </el-table>
      </el-tab-pane>

      <!-- 3. 机位信息审核 -->
      <el-tab-pane name="spots">
        <template #label>
          <el-badge :value="stats.pendingSpotCount || 0" :hidden="!stats.pendingSpotCount" type="warning">
            <span>机位信息审核</span>
          </el-badge>
        </template>
        <el-table :data="spotList" stripe>
          <el-table-column prop="name" label="机位名称" />
          <el-table-column prop="city" label="城市" width="100" />
          <el-table-column label="坐标" width="180">
            <template #default="{ row }">{{ row.longitude }}, {{ row.latitude }}</template>
          </el-table-column>
          <el-table-column label="状态" width="110">
            <template #default="{ row }">
              <el-tag :type="statusType(row.auditStatus)" effect="light" round>{{ row.auditStatus }}</el-tag>
            </template>
          </el-table-column>
          <el-table-column label="操作" width="160">
            <template #default="{ row }">
              <el-button size="small" type="success" link @click="auditSpot(row.id, 'APPROVED')">通过</el-button>
              <el-button size="small" type="danger" link @click="rejectSpot(row.id)">驳回</el-button>
            </template>
          </el-table-column>
        </el-table>
      </el-tab-pane>

      <!-- 4. 轮播推荐管理 -->
      <el-tab-pane label="轮播推荐管理" name="banners">
        <div style="margin-bottom: 14px">
          <el-button type="primary" round size="small" @click="bannerDialog = true">
            <el-icon style="margin-right: 4px"><Plus /></el-icon>新增首页轮播图
          </el-button>
        </div>
        <el-table :data="bannerList" stripe>
          <el-table-column label="预览图" width="150">
            <template #default="{ row }">
              <el-image
                :src="row.imageUrl"
                :preview-src-list="[row.imageUrl]"
                preview-teleported
                fit="cover"
                style="width: 118px; height: 62px; border-radius: 8px"
              />
            </template>
          </el-table-column>
          <el-table-column prop="title" label="主标题" />
          <el-table-column prop="subtitle" label="副标题" />
          <el-table-column prop="linkUrl" label="跳转路径" width="130" />
          <el-table-column prop="sortOrder" label="排序" width="70" />
          <el-table-column label="状态" width="100">
            <template #default="{ row }">
              <el-tag :type="row.status === 1 ? 'success' : 'info'" effect="light" round>
                {{ row.status === 1 ? '已启用' : '已停用' }}
              </el-tag>
            </template>
          </el-table-column>
          <el-table-column label="操作" width="160">
            <template #default="{ row }">
              <el-button size="small" link type="primary" @click="toggleBannerStatus(row)">
                {{ row.status === 1 ? '停用' : '启用' }}
              </el-button>
              <el-popconfirm title="确定删除该轮播图吗？" @confirm="deleteBanner(row.id)">
                <template #reference>
                  <el-button size="small" link type="danger">删除</el-button>
                </template>
              </el-popconfirm>
            </template>
          </el-table-column>
        </el-table>
      </el-tab-pane>

      <!-- 5. 用户管理 -->
      <el-tab-pane label="用户管理" name="users">
        <el-table :data="userList" stripe>
          <el-table-column prop="id" label="ID" width="70" />
          <el-table-column prop="username" label="账号" width="130" />
          <el-table-column prop="nickname" label="昵称" width="150" />
          <el-table-column prop="role" label="角色" width="100" />
          <el-table-column prop="droneGear" label="常用无人机" />
          <el-table-column label="状态" width="100">
            <template #default="{ row }">
              <el-tag :type="row.status === 1 ? 'success' : 'danger'" effect="light" round>
                {{ row.status === 1 ? '正常' : '已禁用' }}
              </el-tag>
            </template>
          </el-table-column>
          <el-table-column label="操作" width="120">
            <template #default="{ row }">
              <el-button
                v-if="row.role !== 'ADMIN'"
                size="small"
                :type="row.status === 1 ? 'danger' : 'success'"
                link
                @click="toggleUserStatus(row)"
              >
                {{ row.status === 1 ? '禁用' : '启用' }}
              </el-button>
            </template>
          </el-table-column>
        </el-table>
      </el-tab-pane>

      <!-- 6. 分类管理 -->
      <el-tab-pane label="分类管理" name="categories">
        <div style="display: flex; gap: 10px; margin-bottom: 14px; flex-wrap: wrap">
          <el-input v-model="newCatName" placeholder="新分类名称" style="width: 200px" />
          <el-input v-model="newCatDesc" placeholder="分类说明（可选）" style="width: 280px" />
          <el-button type="primary" round @click="addCategory">新增分类</el-button>
        </div>
        <el-table :data="categories" stripe>
          <el-table-column prop="id" label="ID" width="80" />
          <el-table-column prop="name" label="分类名称" width="180" />
          <el-table-column prop="description" label="说明" />
          <el-table-column label="操作" width="100">
            <template #default="{ row }">
              <el-popconfirm title="确定删除该分类吗？" @confirm="deleteCategory(row.id)">
                <template #reference>
                  <el-button size="small" type="danger" link>删除</el-button>
                </template>
              </el-popconfirm>
            </template>
          </el-table-column>
        </el-table>
      </el-tab-pane>

      <!-- 7. 举报工单处理 -->
      <el-tab-pane name="reports">
        <template #label>
          <el-badge :value="stats.pendingReportCount || 0" :hidden="!stats.pendingReportCount" type="danger">
            <span>举报工单处理</span>
          </el-badge>
        </template>
        <el-table :data="reportList" stripe>
          <el-table-column prop="id" label="工单ID" width="80" />
          <el-table-column prop="targetType" label="目标类型" width="100" />
          <el-table-column prop="targetId" label="目标ID" width="90" />
          <el-table-column prop="reason" label="举报原因" />
          <el-table-column label="状态" width="110">
            <template #default="{ row }">
              <el-tag :type="row.status === 'PENDING' ? 'warning' : 'success'" effect="light" round>{{ row.status }}</el-tag>
            </template>
          </el-table-column>
          <el-table-column prop="handleResult" label="处理结果" />
          <el-table-column label="操作" width="210">
            <template #default="{ row }">
              <template v-if="row.status === 'PENDING'">
                <el-button size="small" type="danger" link @click="handleReport(row.id, 'HANDLED', true)">下架并结单</el-button>
                <el-button size="small" type="info" link @click="handleReport(row.id, 'REJECTED', false)">驳回举报</el-button>
              </template>
            </template>
          </el-table-column>
        </el-table>
      </el-tab-pane>
    </el-tabs>

    <el-dialog v-model="bannerDialog" title="新增首页轮播推荐" width="500px">
      <el-form :model="bannerForm" label-width="90px">
        <el-form-item label="主标题" required>
          <el-input v-model="bannerForm.title" placeholder="例如：川西雪山日照金山精选" />
        </el-form-item>
        <el-form-item label="副标题">
          <el-input v-model="bannerForm.subtitle" placeholder="简短亮点描述" />
        </el-form-item>
        <el-form-item label="轮播图片" required>
          <el-upload
            drag
            :auto-upload="false"
            :show-file-list="false"
            accept="image/*"
            :on-change="(f) => (bannerFile = f.raw || null)"
            style="width: 100%"
          >
            <div style="padding: 16px">
              <el-icon style="font-size: 28px; color: #0284c7"><UploadFilled /></el-icon>
              <div style="font-size: 13px; margin-top: 6px">
                {{ bannerFile ? `已选择：${bannerFile.name}` : '拖拽轮播图到此，或点击选取' }}
              </div>
            </div>
          </el-upload>
        </el-form-item>
        <el-form-item label="跳转路径">
          <el-input v-model="bannerForm.linkUrl" placeholder="例如：/map 或 /media/1 或 /spots/2" />
        </el-form-item>
        <el-form-item label="排序号">
          <el-input-number v-model="bannerForm.sortOrder" :min="1" :max="99" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button round @click="bannerDialog = false">取消</el-button>
        <el-button type="primary" round @click="createBanner">确认新增</el-button>
      </template>
    </el-dialog>
  </el-card>
</template>

<script setup>
import { nextTick, onMounted, reactive, ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import * as echarts from 'echarts'
import request from '@/api/request'

const activeTab = ref('stats')
const stats = ref({})
const mediaList = ref([])
const spotList = ref([])
const bannerList = ref([])
const userList = ref([])
const categories = ref([])
const reportList = ref([])
const newCatName = ref('')
const newCatDesc = ref('')

const bannerDialog = ref(false)
const bannerFile = ref(null)
const bannerForm = reactive({ title: '', subtitle: '', linkUrl: '/', sortOrder: 10 })

const trendChartRef = ref(null)
const droneChartRef = ref(null)
const cityChartRef = ref(null)

function statusType(s) {
  if (s === 'APPROVED') return 'success'
  if (s === 'REJECTED') return 'danger'
  return 'warning'
}

function getOrInitChart(el) {
  return echarts.getInstanceByDom(el) || echarts.init(el)
}

function renderCharts() {
  if (trendChartRef.value) {
    const c1 = getOrInitChart(trendChartRef.value)
    c1.setOption({
      color: ['#0284c7'],
      tooltip: { trigger: 'axis' },
      grid: { left: 36, right: 20, top: 20, bottom: 28 },
      xAxis: { type: 'category', data: stats.value.uploadTrendDates || [] },
      yAxis: { type: 'value', minInterval: 1 },
      series: [
        {
          type: 'line',
          smooth: true,
          data: stats.value.uploadTrendCounts || [],
          areaStyle: { color: 'rgba(2, 132, 199, 0.16)' }
        }
      ]
    })
  }
  if (droneChartRef.value) {
    const c2 = getOrInitChart(droneChartRef.value)
    c2.setOption({
      color: ['#0284c7', '#0ea5e9', '#10b981', '#f59e0b', '#6366f1', '#ec4899'],
      tooltip: { trigger: 'item' },
      series: [{ type: 'pie', radius: ['42%', '72%'], itemStyle: { borderRadius: 6, borderColor: '#fff', borderWidth: 2 }, data: stats.value.droneDistribution || [] }]
    })
  }
  if (cityChartRef.value) {
    const c3 = getOrInitChart(cityChartRef.value)
    const cities = stats.value.cityDistribution || []
    c3.setOption({
      color: ['#0284c7'],
      tooltip: { trigger: 'axis' },
      grid: { left: 40, right: 24, top: 20, bottom: 28 },
      xAxis: { type: 'category', data: cities.map((i) => i.city) },
      yAxis: { type: 'value', minInterval: 1 },
      series: [{ type: 'bar', barWidth: 38, itemStyle: { borderRadius: [8, 8, 0, 0] }, data: cities.map((i) => i.count) }]
    })
  }
}

async function loadAll() {
  const [stRes, mRes, sRes, bRes, uRes, cRes, rRes] = await Promise.all([
    request.get('/admin/stats'),
    request.get('/admin/media'),
    request.get('/admin/spots'),
    request.get('/admin/banners'),
    request.get('/admin/users'),
    request.get('/categories'),
    request.get('/admin/reports')
  ])
  stats.value = stRes.data || {}
  mediaList.value = mRes.data || []
  spotList.value = sRes.data || []
  bannerList.value = bRes.data || []
  userList.value = uRes.data || []
  categories.value = cRes.data || []
  reportList.value = rRes.data || []
  await nextTick()
  if (activeTab.value === 'stats') {
    renderCharts()
  }
}

function onTabChange(name) {
  if (name === 'stats') {
    nextTick(() => renderCharts())
  }
}

async function auditMedia(id, status, remark = '审核通过') {
  await request.put(`/admin/media/${id}/audit`, { auditStatus: status, auditRemark: remark })
  ElMessage.success('操作成功')
  loadAll()
}

async function rejectMedia(id) {
  const { value } = await ElMessageBox.prompt('请输入驳回原因', '驳回影像', { confirmButtonText: '确定', cancelButtonText: '取消' })
  await auditMedia(id, 'REJECTED', value || '不符合平台规范')
}

async function auditSpot(id, status, remark = '审核通过') {
  await request.put(`/admin/spots/${id}/audit`, { auditStatus: status, auditRemark: remark })
  ElMessage.success('操作成功')
  loadAll()
}

async function rejectSpot(id) {
  const { value } = await ElMessageBox.prompt('请输入驳回原因', '驳回机位', { confirmButtonText: '确定', cancelButtonText: '取消' })
  await auditSpot(id, 'REJECTED', value || '信息不完整或存在禁飞风险')
}

async function createBanner() {
  if (!bannerForm.title.trim() || !bannerFile.value) {
    ElMessage.warning('请填写主标题并选择轮播图片')
    return
  }
  const fd = new FormData()
  fd.append('title', bannerForm.title)
  fd.append('subtitle', bannerForm.subtitle)
  fd.append('linkUrl', bannerForm.linkUrl)
  fd.append('sortOrder', bannerForm.sortOrder)
  fd.append('file', bannerFile.value)
  await request.post('/admin/banners', fd, { headers: { 'Content-Type': 'multipart/form-data' } })
  ElMessage.success('轮播图已新增')
  bannerDialog.value = false
  bannerForm.title = ''
  bannerForm.subtitle = ''
  bannerFile.value = null
  loadAll()
}

async function toggleBannerStatus(row) {
  await request.put(`/admin/banners/${row.id}/status`, { status: row.status === 1 ? 0 : 1 })
  ElMessage.success('轮播状态已更新')
  loadAll()
}

async function deleteBanner(id) {
  await request.delete(`/admin/banners/${id}`)
  ElMessage.success('轮播图已删除')
  loadAll()
}

async function toggleUserStatus(user) {
  const nextStatus = user.status === 1 ? 0 : 1
  await request.put(`/admin/users/${user.id}/status`, { status: nextStatus })
  ElMessage.success('用户状态已更新')
  loadAll()
}

async function addCategory() {
  if (!newCatName.value.trim()) return
  await request.post('/admin/categories', { name: newCatName.value.trim(), description: newCatDesc.value.trim() })
  newCatName.value = ''
  newCatDesc.value = ''
  ElMessage.success('分类已新增')
  loadAll()
}

async function deleteCategory(id) {
  await request.delete(`/admin/categories/${id}`)
  ElMessage.success('分类已删除')
  loadAll()
}

async function handleReport(id, status, takedown) {
  await request.put(`/admin/reports/${id}/handle`, {
    status,
    takedown,
    handleResult: takedown ? '核实违规，已下架目标内容' : '经核查未发现违规，驳回举报'
  })
  ElMessage.success('工单已处理')
  loadAll()
}

onMounted(loadAll)
</script>

<style scoped>
.admin-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-weight: 700;
}
.admin-title {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-size: 16px;
}
.stat-tile {
  position: relative;
  overflow: hidden;
  border-radius: 14px;
  padding: 18px 20px;
  margin-bottom: 12px;
  border: 1px solid #e2e8f0;
  background: #ffffff;
}
.tile-blue {
  background: linear-gradient(135deg, #eff6ff, #ffffff);
  border-color: #bfdbfe;
}
.tile-cyan {
  background: linear-gradient(135deg, #f0f9ff, #ffffff);
  border-color: #bae6fd;
}
.tile-emerald {
  background: linear-gradient(135deg, #ecfdf5, #ffffff);
  border-color: #a7f3d0;
}
.tile-rose {
  background: linear-gradient(135deg, #fff1f2, #ffffff);
  border-color: #fecdd3;
}
.tile-bg-ico {
  position: absolute;
  right: 16px;
  bottom: 12px;
  font-size: 40px;
  opacity: 0.14;
  color: #0f172a;
}
.chart-box {
  width: 100%;
  height: 280px;
}
</style>
