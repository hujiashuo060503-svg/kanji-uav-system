import { Router } from 'express'
import multer from 'multer'
import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import { pool, sanitizeUser, toCamelRow, toCamelRows } from '../db.js'
import { config } from '../config.js'
import { ok, fail } from '../utils/response.js'
import { requireAdmin } from '../middleware/auth.js'

const router = Router()
router.use(requireAdmin)

const bannerDir = path.join(config.storage.baseDir, 'banner')
fs.mkdirSync(bannerDir, { recursive: true })

const bannerUpload = multer({
  storage: multer.diskStorage({
    destination: (req, file, cb) => cb(null, bannerDir),
    filename: (req, file, cb) => {
      const ext = path.extname(file.originalname || '.jpg').toLowerCase() || '.jpg'
      cb(null, `${crypto.randomUUID().replace(/-/g, '')}${ext}`)
    }
  }),
  limits: { fileSize: 20 * 1024 * 1024 }
})

// 数据统计看板（KPI + ECharts 图表数据）
router.get('/stats', async (req, res, next) => {
  try {
    const [[{ userCount }]] = await pool.query('SELECT COUNT(*) AS userCount FROM sys_user')
    const [[{ mediaCount }]] = await pool.query('SELECT COUNT(*) AS mediaCount FROM media_item')
    const [[{ pendingMediaCount }]] = await pool.query("SELECT COUNT(*) AS pendingMediaCount FROM media_item WHERE audit_status = 'PENDING'")
    const [[{ spotCount }]] = await pool.query('SELECT COUNT(*) AS spotCount FROM flight_spot')
    const [[{ pendingSpotCount }]] = await pool.query("SELECT COUNT(*) AS pendingSpotCount FROM flight_spot WHERE audit_status = 'PENDING'")
    const [[{ pendingReportCount }]] = await pool.query("SELECT COUNT(*) AS pendingReportCount FROM report_record WHERE status = 'PENDING'")

    const [allMedia] = await pool.query('SELECT drone_model, create_time FROM media_item')
    const [allSpots] = await pool.query('SELECT city FROM flight_spot')

    const trendMap = new Map()
    const now = new Date()
    for (let i = 6; i >= 0; i--) {
      const d = new Date(now)
      d.setDate(now.getDate() - i)
      const label = `${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
      trendMap.set(label, 0)
    }
    for (const m of allMedia) {
      if (m.create_time) {
        const label = String(m.create_time).slice(5, 10)
        if (trendMap.has(label)) trendMap.set(label, trendMap.get(label) + 1)
      }
    }

    const droneCount = new Map()
    for (const m of allMedia) {
      const key = m.drone_model?.trim() || '未识别机型'
      droneCount.set(key, (droneCount.get(key) || 0) + 1)
    }
    const droneDistribution = [...droneCount.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8)
      .map(([name, value]) => ({ name, value }))

    const cityCount = new Map()
    for (const s of allSpots) {
      const key = s.city?.trim() || '其他'
      cityCount.set(key, (cityCount.get(key) || 0) + 1)
    }
    const cityDistribution = [...cityCount.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8)
      .map(([city, count]) => ({ city, count }))

    return ok(res, {
      userCount,
      mediaCount,
      pendingMediaCount,
      spotCount,
      pendingSpotCount,
      pendingReportCount,
      uploadTrendDates: [...trendMap.keys()],
      uploadTrendCounts: [...trendMap.values()],
      droneDistribution,
      cityDistribution
    })
  } catch (err) {
    next(err)
  }
})

// 影像审核
router.get('/media', async (req, res, next) => {
  try {
    const { auditStatus } = req.query
    const sql = auditStatus
      ? 'SELECT * FROM media_item WHERE audit_status = ? ORDER BY create_time DESC'
      : 'SELECT * FROM media_item ORDER BY create_time DESC'
    const [rows] = await pool.query(sql, auditStatus ? [auditStatus] : [])
    return ok(res, toCamelRows(rows))
  } catch (err) {
    next(err)
  }
})

router.put('/media/:id/audit', async (req, res, next) => {
  try {
    const { auditStatus, auditRemark } = req.body || {}
    await pool.query('UPDATE media_item SET audit_status = ?, audit_remark = ? WHERE id = ?', [
      auditStatus,
      auditRemark || null,
      Number(req.params.id)
    ])
    return ok(res)
  } catch (err) {
    next(err)
  }
})

// 机位审核
router.get('/spots', async (req, res, next) => {
  try {
    const { auditStatus } = req.query
    const sql = auditStatus
      ? 'SELECT * FROM flight_spot WHERE audit_status = ? ORDER BY create_time DESC'
      : 'SELECT * FROM flight_spot ORDER BY create_time DESC'
    const [rows] = await pool.query(sql, auditStatus ? [auditStatus] : [])
    return ok(res, toCamelRows(rows))
  } catch (err) {
    next(err)
  }
})

router.put('/spots/:id/audit', async (req, res, next) => {
  try {
    const { auditStatus, auditRemark } = req.body || {}
    await pool.query('UPDATE flight_spot SET audit_status = ?, audit_remark = ? WHERE id = ?', [
      auditStatus,
      auditRemark || null,
      Number(req.params.id)
    ])
    return ok(res)
  } catch (err) {
    next(err)
  }
})

// 用户管理
router.get('/users', async (req, res, next) => {
  try {
    const [rows] = await pool.query('SELECT * FROM sys_user ORDER BY create_time DESC')
    return ok(res, rows.map(sanitizeUser))
  } catch (err) {
    next(err)
  }
})

router.put('/users/:id/status', async (req, res, next) => {
  try {
    const id = Number(req.params.id)
    const [rows] = await pool.query('SELECT role FROM sys_user WHERE id = ?', [id])
    if (!rows[0]) return fail(res, '用户不存在', 404)
    if (rows[0].role === 'ADMIN') return fail(res, '不能禁用管理员账号')
    await pool.query('UPDATE sys_user SET status = ? WHERE id = ?', [req.body?.status ?? 1, id])
    return ok(res)
  } catch (err) {
    next(err)
  }
})

// 分类管理
router.post('/categories', async (req, res, next) => {
  try {
    const { name, description, sortOrder = 10 } = req.body || {}
    if (!name?.trim()) return fail(res, '分类名称不能为空')
    const [result] = await pool.query(
      'INSERT INTO media_category (name, description, sort_order) VALUES (?, ?, ?)',
      [name.trim(), description || null, Number(sortOrder) || 10]
    )
    const [rows] = await pool.query('SELECT * FROM media_category WHERE id = ?', [result.insertId])
    return ok(res, toCamelRow(rows[0]))
  } catch (err) {
    next(err)
  }
})

router.delete('/categories/:id', async (req, res, next) => {
  try {
    await pool.query('DELETE FROM media_category WHERE id = ?', [Number(req.params.id)])
    return ok(res)
  } catch (err) {
    next(err)
  }
})

// 首页轮播推荐管理
router.get('/banners', async (req, res, next) => {
  try {
    const [rows] = await pool.query('SELECT * FROM home_banner ORDER BY sort_order ASC, id DESC')
    return ok(res, toCamelRows(rows))
  } catch (err) {
    next(err)
  }
})

router.post('/banners', bannerUpload.single('file'), async (req, res, next) => {
  try {
    const { title, subtitle = null, linkUrl = '/', sortOrder = 10, imageUrl: rawImageUrl } = req.body || {}
    if (!title?.trim()) return fail(res, '轮播标题不能为空')
    const finalImageUrl = req.file ? `/uploads/banner/${req.file.filename}` : rawImageUrl?.trim()
    if (!finalImageUrl) return fail(res, '请上传轮播图或填写图片路径')

    const [result] = await pool.query(
      'INSERT INTO home_banner (title, subtitle, image_url, link_url, sort_order, status) VALUES (?, ?, ?, ?, ?, 1)',
      [title.trim(), subtitle, finalImageUrl, linkUrl || '/', Number(sortOrder) || 10]
    )
    const [rows] = await pool.query('SELECT * FROM home_banner WHERE id = ?', [result.insertId])
    return ok(res, toCamelRow(rows[0]))
  } catch (err) {
    next(err)
  }
})

router.put('/banners/:id/status', async (req, res, next) => {
  try {
    await pool.query('UPDATE home_banner SET status = ? WHERE id = ?', [
      req.body?.status ?? 1,
      Number(req.params.id)
    ])
    return ok(res)
  } catch (err) {
    next(err)
  }
})

router.delete('/banners/:id', async (req, res, next) => {
  try {
    await pool.query('DELETE FROM home_banner WHERE id = ?', [Number(req.params.id)])
    return ok(res)
  } catch (err) {
    next(err)
  }
})

// 举报工单处理
router.get('/reports', async (req, res, next) => {
  try {
    const [rows] = await pool.query('SELECT * FROM report_record ORDER BY create_time DESC')
    return ok(res, toCamelRows(rows))
  } catch (err) {
    next(err)
  }
})

router.put('/reports/:id/handle', async (req, res, next) => {
  try {
    const id = Number(req.params.id)
    const { status, handleResult, takedown } = req.body || {}
    const [rows] = await pool.query('SELECT * FROM report_record WHERE id = ?', [id])
    const report = rows[0]
    if (!report) return fail(res, '举报工单不存在', 404)

    await pool.query(
      'UPDATE report_record SET status = ?, handle_result = ?, handler_id = ? WHERE id = ?',
      [status, handleResult || null, req.user.userId, id]
    )

    if (takedown) {
      if (report.target_type === 'MEDIA') {
        await pool.query("UPDATE media_item SET audit_status = 'REJECTED', audit_remark = ? WHERE id = ?", [
          `因举报下架：${handleResult || ''}`,
          report.target_id
        ])
      } else if (report.target_type === 'SPOT') {
        await pool.query("UPDATE flight_spot SET audit_status = 'REJECTED', audit_remark = ? WHERE id = ?", [
          `因举报下架：${handleResult || ''}`,
          report.target_id
        ])
      }
    }
    return ok(res)
  } catch (err) {
    next(err)
  }
})

export default router
