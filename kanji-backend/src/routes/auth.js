import { Router } from 'express'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import { pool, sanitizeUser } from '../db.js'
import { config } from '../config.js'
import { ok, fail } from '../utils/response.js'
import { requireAuth } from '../middleware/auth.js'

const router = Router()

router.post('/register', async (req, res, next) => {
  try {
    const { username, password, nickname, email, droneGear } = req.body || {}
    if (!username?.trim() || !password?.trim()) {
      return fail(res, '账号和密码不能为空')
    }
    const [exists] = await pool.query('SELECT id FROM sys_user WHERE username = ?', [username.trim()])
    if (exists.length > 0) {
      return fail(res, '该账号已被注册')
    }
    const hash = await bcrypt.hash(password.trim(), 10)
    const [result] = await pool.query(
      'INSERT INTO sys_user (username, password, nickname, email, drone_gear, role, status) VALUES (?, ?, ?, ?, ?, ?, 1)',
      [username.trim(), hash, nickname?.trim() || username.trim(), email || null, droneGear || null, 'USER']
    )
    const [rows] = await pool.query('SELECT * FROM sys_user WHERE id = ?', [result.insertId])
    return ok(res, sanitizeUser(rows[0]))
  } catch (err) {
    next(err)
  }
})

router.post('/login', async (req, res, next) => {
  try {
    const { username, password } = req.body || {}
    if (!username?.trim() || !password?.trim()) {
      return fail(res, '账号和密码不能为空')
    }
    const [rows] = await pool.query('SELECT * FROM sys_user WHERE username = ?', [username.trim()])
    const userRow = rows[0]
    if (!userRow) {
      return fail(res, '账号或密码错误')
    }
    const matched = await bcrypt.compare(password, userRow.password)
    if (!matched) {
      return fail(res, '账号或密码错误')
    }
    if (userRow.status === 0) {
      return fail(res, '账号已被禁用，请联系管理员', 403)
    }
    const token = jwt.sign(
      { userId: userRow.id, username: userRow.username, role: userRow.role },
      config.jwt.secret,
      { expiresIn: config.jwt.expiresIn }
    )
    return ok(res, { token, user: sanitizeUser(userRow) })
  } catch (err) {
    next(err)
  }
})

router.get('/me', requireAuth, async (req, res, next) => {
  try {
    const [rows] = await pool.query('SELECT * FROM sys_user WHERE id = ?', [req.user.userId])
    return ok(res, sanitizeUser(rows[0]))
  } catch (err) {
    next(err)
  }
})

router.put('/profile', requireAuth, async (req, res, next) => {
  try {
    const { nickname, email, droneGear, bio } = req.body || {}
    await pool.query(
      'UPDATE sys_user SET nickname = COALESCE(NULLIF(?, ""), nickname), email = ?, drone_gear = ?, bio = ? WHERE id = ?',
      [nickname?.trim() || '', email || null, droneGear || null, bio || null, req.user.userId]
    )
    const [rows] = await pool.query('SELECT * FROM sys_user WHERE id = ?', [req.user.userId])
    return ok(res, sanitizeUser(rows[0]))
  } catch (err) {
    next(err)
  }
})

export default router
