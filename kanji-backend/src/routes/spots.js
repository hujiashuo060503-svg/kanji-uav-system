import { Router } from 'express'
import { pool, toCamelRow, toCamelRows } from '../db.js'
import { ok, fail } from '../utils/response.js'
import { optionalAuth, requireAuth } from '../middleware/auth.js'

const router = Router()

router.get('/spots/public/list', async (req, res, next) => {
  try {
    const { city, keyword } = req.query
    const where = ["audit_status = 'APPROVED'"]
    const params = []
    if (city) {
      where.push('city LIKE ?')
      params.push(`%${city}%`)
    }
    if (keyword) {
      where.push('name LIKE ?')
      params.push(`%${keyword}%`)
    }
    const [rows] = await pool.query(
      `SELECT s.*,
              (SELECT COUNT(*) FROM media_item m
               WHERE m.spot_id = s.id AND m.visibility = 'PUBLIC' AND m.audit_status = 'APPROVED') AS media_count,
              COALESCE(
                s.cover_url,
                (SELECT m.thumb_url FROM media_item m
                 WHERE m.spot_id = s.id AND m.visibility = 'PUBLIC' AND m.audit_status = 'APPROVED' AND m.thumb_url IS NOT NULL
                 ORDER BY m.like_count DESC, m.create_time DESC LIMIT 1)
              ) AS resolved_cover_url
       FROM flight_spot s
       WHERE ${where.join(' AND ')}
       ORDER BY s.collect_count DESC, s.create_time DESC`,
      params
    )
    const list = toCamelRows(rows).map((item) => ({
      ...item,
      coverUrl: item.resolvedCoverUrl || item.coverUrl
    }))
    return ok(res, list)
  } catch (err) {
    next(err)
  }
})

router.get('/spots/public/:id', optionalAuth, async (req, res, next) => {
  try {
    const id = Number(req.params.id)
    const [sRows] = await pool.query('SELECT * FROM flight_spot WHERE id = ?', [id])
    const spot = toCamelRow(sRows[0])
    if (!spot) return fail(res, '航拍机位不存在', 404)

    const [mRows] = await pool.query(
      "SELECT * FROM media_item WHERE spot_id = ? AND visibility = 'PUBLIC' AND audit_status = 'APPROVED' ORDER BY create_time DESC",
      [id]
    )

    let collected = false
    let checkedIn = false
    if (req.user?.userId) {
      const [iRows] = await pool.query(
        "SELECT action_type FROM user_interaction WHERE user_id = ? AND target_type = 'SPOT' AND target_id = ?",
        [req.user.userId, id]
      )
      collected = iRows.some((r) => r.action_type === 'COLLECT')
      checkedIn = iRows.some((r) => r.action_type === 'CHECKIN')
    }

    return ok(res, { spot, mediaList: toCamelRows(mRows), collected, checkedIn })
  } catch (err) {
    next(err)
  }
})

router.post('/spots', requireAuth, async (req, res, next) => {
  try {
    const { name, city, address, longitude, latitude, bestTime, flightTips, coverUrl } = req.body || {}
    if (!name?.trim() || !city?.trim() || longitude == null || latitude == null) {
      return fail(res, '请填写完整的机位名称、城市与经纬度')
    }
    const auditStatus = req.user.role === 'ADMIN' ? 'APPROVED' : 'PENDING'
    const [result] = await pool.query(
      `INSERT INTO flight_spot (user_id, name, city, address, longitude, latitude, best_time, flight_tips, cover_url, audit_status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [req.user.userId, name.trim(), city.trim(), address || null, longitude, latitude, bestTime || null, flightTips || null, coverUrl || null, auditStatus]
    )
    const [rows] = await pool.query('SELECT * FROM flight_spot WHERE id = ?', [result.insertId])
    return ok(res, toCamelRow(rows[0]))
  } catch (err) {
    next(err)
  }
})

router.get('/categories', async (req, res, next) => {
  try {
    const [rows] = await pool.query('SELECT * FROM media_category ORDER BY sort_order ASC, id ASC')
    return ok(res, toCamelRows(rows))
  } catch (err) {
    next(err)
  }
})

// 首页已启用轮播图列表
router.get('/banners/public', async (req, res, next) => {
  try {
    const [rows] = await pool.query(
      'SELECT * FROM home_banner WHERE status = 1 ORDER BY sort_order ASC, id DESC'
    )
    return ok(res, toCamelRows(rows))
  } catch (err) {
    next(err)
  }
})

export default router
