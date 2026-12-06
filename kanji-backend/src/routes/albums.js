import { Router } from 'express'
import crypto from 'node:crypto'
import { pool, toCamelRow, toCamelRows } from '../db.js'
import { ok, fail } from '../utils/response.js'
import { optionalAuth, requireAuth } from '../middleware/auth.js'

const router = Router()

router.get('/public/list', async (req, res, next) => {
  try {
    const [rows] = await pool.query(
      `SELECT a.*,
              COALESCE(u.nickname, '瞰迹飞手') AS author_nickname,
              (SELECT COUNT(*) FROM media_item m
               WHERE m.album_id = a.id AND m.visibility = 'PUBLIC' AND m.audit_status = 'APPROVED') AS media_count,
              COALESCE(
                a.cover_url,
                (SELECT m.thumb_url FROM media_item m
                 WHERE m.album_id = a.id AND m.visibility = 'PUBLIC' AND m.audit_status = 'APPROVED' AND m.thumb_url IS NOT NULL
                 ORDER BY m.create_time DESC LIMIT 1)
              ) AS resolved_cover_url
       FROM media_album a
       LEFT JOIN sys_user u ON a.user_id = u.id
       WHERE a.is_public = 1
       ORDER BY a.create_time DESC`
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

router.get('/public/:id', optionalAuth, async (req, res, next) => {
  try {
    const id = Number(req.params.id)
    const [aRows] = await pool.query(
      `SELECT a.*, COALESCE(u.nickname, '瞰迹飞手') AS author_nickname
       FROM media_album a
       LEFT JOIN sys_user u ON a.user_id = u.id
       WHERE a.id = ?`,
      [id]
    )
    const album = toCamelRow(aRows[0])
    if (!album) return fail(res, '航拍专辑不存在', 404)

    const isOwner = Boolean(req.user?.userId && req.user.userId === album.userId)
    if (album.isPublic !== 1 && !isOwner) {
      return fail(res, '该专辑为私密专辑', 403)
    }

    const sql = isOwner
      ? `SELECT m.*, COALESCE(u.nickname, '瞰迹飞手') AS author_nickname
         FROM media_item m LEFT JOIN sys_user u ON m.user_id = u.id
         WHERE m.album_id = ? ORDER BY m.create_time DESC`
      : `SELECT m.*, COALESCE(u.nickname, '瞰迹飞手') AS author_nickname
         FROM media_item m LEFT JOIN sys_user u ON m.user_id = u.id
         WHERE m.album_id = ? AND m.visibility = 'PUBLIC' AND m.audit_status = 'APPROVED'
         ORDER BY m.create_time DESC`
    const [mRows] = await pool.query(sql, [id])
    return ok(res, { album, mediaList: toCamelRows(mRows) })
  } catch (err) {
    next(err)
  }
})

router.get('/my', requireAuth, async (req, res, next) => {
  try {
    const [rows] = await pool.query('SELECT * FROM media_album WHERE user_id = ? ORDER BY create_time DESC', [req.user.userId])
    return ok(res, toCamelRows(rows))
  } catch (err) {
    next(err)
  }
})

router.post('/', requireAuth, async (req, res, next) => {
  try {
    const { name, description, coverUrl, isPublic = 1 } = req.body || {}
    if (!name?.trim()) return fail(res, '专辑名称不能为空')
    const shareCode = crypto.randomUUID().replace(/-/g, '').slice(0, 10)
    const [result] = await pool.query(
      'INSERT INTO media_album (user_id, name, cover_url, description, is_public, share_code) VALUES (?, ?, ?, ?, ?, ?)',
      [req.user.userId, name.trim(), coverUrl || null, description || null, Number(isPublic) ? 1 : 0, shareCode]
    )
    const [rows] = await pool.query('SELECT * FROM media_album WHERE id = ?', [result.insertId])
    return ok(res, toCamelRow(rows[0]))
  } catch (err) {
    next(err)
  }
})

router.delete('/:id', requireAuth, async (req, res, next) => {
  try {
    const id = Number(req.params.id)
    const [rows] = await pool.query('SELECT user_id FROM media_album WHERE id = ?', [id])
    if (!rows[0]) return fail(res, '专辑不存在', 404)
    if (rows[0].user_id !== req.user.userId && req.user.role !== 'ADMIN') {
      return fail(res, '无权删除他人专辑', 403)
    }
    await pool.query('DELETE FROM media_album WHERE id = ?', [id])
    return ok(res)
  } catch (err) {
    next(err)
  }
})

export default router
