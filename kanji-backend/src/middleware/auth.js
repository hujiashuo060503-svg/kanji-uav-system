import jwt from 'jsonwebtoken'
import { config } from '../config.js'
import { fail } from '../utils/response.js'

function extractToken(req) {
  const header = req.headers.authorization || ''
  if (header.startsWith('Bearer ')) {
    return header.slice(7)
  }
  if (req.query?.token) {
    return String(req.query.token)
  }
  return null
}

export function optionalAuth(req, res, next) {
  const token = extractToken(req)
  if (token) {
    try {
      req.user = jwt.verify(token, config.jwt.secret)
    } catch {
      req.user = null
    }
  }
  next()
}

export function requireAuth(req, res, next) {
  const token = extractToken(req)
  if (!token) {
    return fail(res, '未登录或登录已过期，请先登录', 401)
  }
  try {
    req.user = jwt.verify(token, config.jwt.secret)
    next()
  } catch {
    return fail(res, '登录令牌无效或已过期', 401)
  }
}

export function requireAdmin(req, res, next) {
  requireAuth(req, res, () => {
    if (req.user?.role !== 'ADMIN') {
      return fail(res, '仅管理员可访问该接口', 403)
    }
    next()
  })
}
