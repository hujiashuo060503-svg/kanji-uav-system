import { Router } from 'express'
import { pool, toCamelRow, toCamelRows } from '../db.js'
import { ok, fail } from '../utils/response.js'
import { requireAuth } from '../middleware/auth.js'

const router = Router()

router.post('/interactions/toggle', requireAuth, async (req, res, next) => {
  try {
    const { targetType, targetId, actionType } = req.body || {}
    if (!targetType || !targetId || !actionType) {
      return fail(res, '互动参数不完整')
    }
    const uid = req.user.userId
    const [existing] = await pool.query(
      'SELECT id FROM user_interaction WHERE user_id = ? AND target_type = ? AND target_id = ? AND action_type = ?',
      [uid, targetType, targetId, actionType]
    )

    let active
    let delta
    if (existing.length > 0) {
      await pool.query('DELETE FROM user_interaction WHERE id = ?', [existing[0].id])
      active = false
      delta = -1
    } else {
      await pool.query(
        'INSERT INTO user_interaction (user_id, target_type, target_id, action_type) VALUES (?, ?, ?, ?)',
        [uid, targetType, targetId, actionType]
      )
      active = true
      delta = 1
    }

    if (targetType === 'MEDIA') {
      if (actionType === 'LIKE') {
        await pool.query('UPDATE media_item SET like_count = GREATEST(0, COALESCE(like_count, 0) + ?) WHERE id = ?', [delta, targetId])
      } else if (actionType === 'COLLECT') {
        await pool.query('UPDATE media_item SET collect_count = GREATEST(0, COALESCE(collect_count, 0) + ?) WHERE id = ?', [delta, targetId])
      }
    } else if (targetType === 'SPOT') {
      if (actionType === 'COLLECT') {
        await pool.query('UPDATE flight_spot SET collect_count = GREATEST(0, COALESCE(collect_count, 0) + ?) WHERE id = ?', [delta, targetId])
      } else if (actionType === 'CHECKIN') {
        await pool.query('UPDATE flight_spot SET checkin_count = GREATEST(0, COALESCE(checkin_count, 0) + ?) WHERE id = ?', [delta, targetId])
      }
    }

    return ok(res, { active })
  } catch (err) {
    next(err)
  }
})

router.get('/comments/public/list', async (req, res, next) => {
  try {
    const { targetType, targetId } = req.query
    const [rows] = await pool.query(
      `SELECT c.id, c.user_id, c.content, c.parent_id, c.create_time,
              COALESCE(u.nickname, '瞰迹飞手') AS nickname
       FROM media_comment c
       LEFT JOIN sys_user u ON c.user_id = u.id
       WHERE c.target_type = ? AND c.target_id = ?
       ORDER BY c.create_time DESC`,
      [targetType, Number(targetId)]
    )
    return ok(res, toCamelRows(rows))
  } catch (err) {
    next(err)
  }
})

router.post('/comments', requireAuth, async (req, res, next) => {
  try {
    const { targetType, targetId, parentId = 0, content } = req.body || {}
    if (!targetType || !targetId || !content?.trim()) {
      return fail(res, '评论内容不能为空')
    }
    const [result] = await pool.query(
      'INSERT INTO media_comment (user_id, target_type, target_id, parent_id, content) VALUES (?, ?, ?, ?, ?)',
      [req.user.userId, targetType, Number(targetId), Number(parentId) || 0, content.trim()]
    )
    const [rows] = await pool.query('SELECT * FROM media_comment WHERE id = ?', [result.insertId])
    return ok(res, toCamelRow(rows[0]))
  } catch (err) {
    next(err)
  }
})

router.post('/reports', requireAuth, async (req, res, next) => {
  try {
    const { targetType, targetId, reason } = req.body || {}
    if (!targetType || !targetId || !reason?.trim()) {
      return fail(res, '请填写完整的举报信息')
    }
    const [result] = await pool.query(
      "INSERT INTO report_record (reporter_id, target_type, target_id, reason, status) VALUES (?, ?, ?, ?, 'PENDING')",
      [req.user.userId, targetType, Number(targetId), reason.trim()]
    )
    const [rows] = await pool.query('SELECT * FROM report_record WHERE id = ?', [result.insertId])
    return ok(res, toCamelRow(rows[0]))
  } catch (err) {
    next(err)
  }
})

export default router
