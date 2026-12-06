import { Router } from 'express'
import multer from 'multer'
import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import { pool, toCamelRow, toCamelRows } from '../db.js'
import { config } from '../config.js'
import { ok, fail } from '../utils/response.js'
import { optionalAuth, requireAuth } from '../middleware/auth.js'
import { parseExif } from '../utils/exifParser.js'
import { generateThumbnail, generateWatermark } from '../utils/imageProcessor.js'

const router = Router()

const origDir = path.join(config.storage.baseDir, 'original')
const thumbDir = path.join(config.storage.baseDir, 'thumb')
const wmDir = path.join(config.storage.baseDir, 'watermark')
const cmpDir = path.join(config.storage.baseDir, 'compare')
const videoDir = path.join(config.storage.baseDir, 'video')
;[origDir, thumbDir, wmDir, cmpDir, videoDir].forEach((d) => fs.mkdirSync(d, { recursive: true }))

const VIDEO_EXTS = new Set(['.mp4', '.webm', '.mov', '.m4v'])

function isVideoFile(file) {
  const ext = path.extname(file.originalname || '').toLowerCase()
  return VIDEO_EXTS.has(ext) || (file.mimetype && file.mimetype.startsWith('video/'))
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    if (file.fieldname === 'compareFile') {
      cb(null, cmpDir)
    } else if (file.fieldname === 'coverFile') {
      cb(null, thumbDir)
    } else if (isVideoFile(file)) {
      cb(null, videoDir)
    } else {
      cb(null, origDir)
    }
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname || '.jpg').toLowerCase() || '.jpg'
    const uuid = crypto.randomUUID().replace(/-/g, '')
    cb(null, `${uuid}${ext}`)
  }
})

const upload = multer({ storage, limits: { fileSize: 200 * 1024 * 1024 } })

// 广场公开航拍影像列表
router.get('/public/list', async (req, res, next) => {
  try {
    const { categoryId, keyword, droneModel, mediaType, sort } = req.query
    const where = ["m.visibility = 'PUBLIC'", "m.audit_status = 'APPROVED'"]
    const params = []

    if (categoryId) {
      where.push('m.category_id = ?')
      params.push(Number(categoryId))
    }
    if (mediaType && (mediaType === 'IMAGE' || mediaType === 'VIDEO')) {
      where.push('m.media_type = ?')
      params.push(mediaType)
    }
    if (keyword) {
      where.push('m.title LIKE ?')
      params.push(`%${keyword}%`)
    }
    if (droneModel) {
      where.push('m.drone_model LIKE ?')
      params.push(`%${droneModel}%`)
    }
    const orderBy = sort === 'hot' ? 'm.like_count DESC, m.view_count DESC' : 'm.create_time DESC'
    const [rows] = await pool.query(
      `SELECT m.*, u.nickname AS author_nickname
       FROM media_item m
       LEFT JOIN sys_user u ON m.user_id = u.id
       WHERE ${where.join(' AND ')}
       ORDER BY ${orderBy}`,
      params
    )
    return ok(res, toCamelRows(rows))
  } catch (err) {
    next(err)
  }
})

// 航迹地图页：带经纬度的公开影像
router.get('/public/map-points', async (req, res, next) => {
  try {
    const [rows] = await pool.query(
      `SELECT m.*, u.nickname AS author_nickname
       FROM media_item m
       LEFT JOIN sys_user u ON m.user_id = u.id
       WHERE m.visibility = 'PUBLIC' AND m.audit_status = 'APPROVED'
         AND m.longitude IS NOT NULL AND m.latitude IS NOT NULL
       ORDER BY m.create_time DESC`
    )
    return ok(res, toCamelRows(rows))
  } catch (err) {
    next(err)
  }
})

// 影像详情
router.get('/public/:id', optionalAuth, async (req, res, next) => {
  try {
    const id = Number(req.params.id)
    const [rows] = await pool.query('SELECT * FROM media_item WHERE id = ?', [id])
    const item = toCamelRow(rows[0])
    if (!item) return fail(res, '影像作品不存在', 404)

    const uid = req.user?.userId
    const isOwner = Boolean(uid && (uid === item.userId || req.user?.role === 'ADMIN'))
    if ((item.visibility !== 'PUBLIC' || item.auditStatus !== 'APPROVED') && !isOwner) {
      return fail(res, '该影像尚未公开或未通过审核', 403)
    }

    await pool.query('UPDATE media_item SET view_count = COALESCE(view_count, 0) + 1 WHERE id = ?', [id])
    item.viewCount = (item.viewCount || 0) + 1

    const [uRows] = await pool.query('SELECT nickname, drone_gear FROM sys_user WHERE id = ?', [item.userId])
    let categoryName = null
    if (item.categoryId) {
      const [cRows] = await pool.query('SELECT name FROM media_category WHERE id = ?', [item.categoryId])
      categoryName = cRows[0]?.name || null
    }
    let spot = null
    if (item.spotId) {
      const [sRows] = await pool.query('SELECT * FROM flight_spot WHERE id = ?', [item.spotId])
      spot = toCamelRow(sRows[0])
    }

    let liked = false
    let collected = false
    if (uid) {
      const [iRows] = await pool.query(
        "SELECT action_type FROM user_interaction WHERE user_id = ? AND target_type = 'MEDIA' AND target_id = ?",
        [uid, id]
      )
      liked = iRows.some((r) => r.action_type === 'LIKE')
      collected = iRows.some((r) => r.action_type === 'COLLECT')
    }

    if (item.exifJson && typeof item.exifJson !== 'string') {
      item.exifJson = JSON.stringify(item.exifJson)
    }

    return ok(res, {
      media: item,
      authorNickname: uRows[0]?.nickname || '瞰迹飞手',
      authorDroneGear: uRows[0]?.drone_gear || null,
      categoryName,
      spot,
      liked,
      collected,
      isOwner
    })
  } catch (err) {
    next(err)
  }
})

// 我的航拍影像
router.get('/my', requireAuth, async (req, res, next) => {
  try {
    const [rows] = await pool.query(
      'SELECT * FROM media_item WHERE user_id = ? ORDER BY create_time DESC',
      [req.user.userId]
    )
    return ok(res, toCamelRows(rows))
  } catch (err) {
    next(err)
  }
})

// 上传航拍影像（支持航拍图片 + 航拍短视频）
router.post(
  '/upload',
  requireAuth,
  upload.fields([
    { name: 'file', maxCount: 1 },
    { name: 'compareFile', maxCount: 1 },
    { name: 'coverFile', maxCount: 1 }
  ]),
  async (req, res, next) => {
    try {
      const mainFile = req.files?.file?.[0]
      if (!mainFile) return fail(res, '上传文件不能为空')

      const compareFile = req.files?.compareFile?.[0] || null
      const coverFile = req.files?.coverFile?.[0] || null
      const isVideo = isVideoFile(mainFile)

      const {
        title,
        description = null,
        categoryId = null,
        albumId = null,
        spotId = null,
        compareLabel = null,
        droneModel: manualDroneModel = null,
        longitude: manualLng = null,
        latitude: manualLat = null,
        altitude: manualAlt = null,
        enableWatermark = '1',
        watermarkStyle = 'EXIF_FRAME',
        allowDownload = 'WATERMARK',
        visibility = 'PUBLIC'
      } = req.body

      if (!title?.trim()) return fail(res, '作品标题不能为空')

      const baseName = path.parse(mainFile.filename).name
      const auditStatus = req.user.role === 'ADMIN' ? 'APPROVED' : 'PENDING'

      if (isVideo) {
        let thumbUrl = null
        if (coverFile) {
          const thumbName = `${baseName}_cover.jpg`
          await generateThumbnail(coverFile.path, path.join(thumbDir, thumbName))
          thumbUrl = `/uploads/thumb/${thumbName}`
        }

        const videoUrl = `/uploads/video/${mainFile.filename}`
        const [result] = await pool.query(
          `INSERT INTO media_item (
            user_id, album_id, spot_id, category_id, title, description, media_type,
            file_url, watermark_url, thumb_url, file_size,
            drone_model, longitude, latitude, altitude, exif_json,
            enable_watermark, watermark_style, allow_download, visibility, audit_status
          ) VALUES (?, ?, ?, ?, ?, ?, 'VIDEO', ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 'NONE', ?, ?, ?)`,
          [
            req.user.userId,
            albumId ? Number(albumId) : null,
            spotId ? Number(spotId) : null,
            categoryId ? Number(categoryId) : null,
            title.trim(),
            description,
            videoUrl,
            videoUrl,
            thumbUrl,
            mainFile.size,
            manualDroneModel?.trim() || null,
            manualLng ? Number(manualLng) : null,
            manualLat ? Number(manualLat) : null,
            manualAlt ? Number(manualAlt) : null,
            JSON.stringify({ format: path.extname(mainFile.originalname || '.mp4').replace('.', '').toUpperCase() }),
            allowDownload === 'WATERMARK' ? 'ORIGINAL' : allowDownload,
            visibility,
            auditStatus
          ]
        )
        const [inserted] = await pool.query('SELECT * FROM media_item WHERE id = ?', [result.insertId])
        return ok(res, toCamelRow(inserted[0]))
      }

      // 图片分支：EXIF/GPS 自动解析 + 缩略图 + 3 种版权水印
      const exif = await parseExif(mainFile.path)
      const finalDroneModel = exif.droneModel || manualDroneModel?.trim() || null
      const finalLng = exif.longitude ?? (manualLng ? Number(manualLng) : null)
      const finalLat = exif.latitude ?? (manualLat ? Number(manualLat) : null)
      const finalAlt = exif.altitude ?? (manualAlt ? Number(manualAlt) : null)

      const thumbName = `${baseName}_thumb.jpg`
      await generateThumbnail(mainFile.path, path.join(thumbDir, thumbName))

      let watermarkUrl = `/uploads/original/${mainFile.filename}`
      const wmEnabled = Number(enableWatermark) === 1 ? 1 : 0
      if (wmEnabled === 1) {
        const [uRows] = await pool.query('SELECT nickname FROM sys_user WHERE id = ?', [req.user.userId])
        const authorName = uRows[0]?.nickname || '瞰迹飞手'
        const exifSummary = Object.values(exif.details).filter(Boolean).join('  ')
        const wmName = `${baseName}_wm.jpg`
        await generateWatermark(mainFile.path, path.join(wmDir, wmName), {
          style: watermarkStyle,
          authorName,
          droneModel: finalDroneModel || 'UAV Aerial',
          exifSummary
        })
        watermarkUrl = `/uploads/watermark/${wmName}`
      }

      const compareUrl = compareFile ? `/uploads/compare/${compareFile.filename}` : null
      const finalCompareLabel = compareUrl ? (compareLabel?.trim() || '对比图 / 主图') : null

      const [result] = await pool.query(
        `INSERT INTO media_item (
          user_id, album_id, spot_id, category_id, title, description, media_type,
          file_url, watermark_url, thumb_url, compare_url, compare_label, file_size,
          drone_model, shoot_time, longitude, latitude, altitude, exif_json,
          enable_watermark, watermark_style, allow_download, visibility, audit_status
        ) VALUES (?, ?, ?, ?, ?, ?, 'IMAGE', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          req.user.userId,
          albumId ? Number(albumId) : null,
          spotId ? Number(spotId) : null,
          categoryId ? Number(categoryId) : null,
          title.trim(),
          description,
          `/uploads/original/${mainFile.filename}`,
          watermarkUrl,
          `/uploads/thumb/${thumbName}`,
          compareUrl,
          finalCompareLabel,
          mainFile.size,
          finalDroneModel,
          exif.shootTime,
          finalLng,
          finalLat,
          finalAlt,
          JSON.stringify(exif.details),
          wmEnabled,
          watermarkStyle,
          allowDownload,
          visibility,
          auditStatus
        ]
      )

      const [inserted] = await pool.query('SELECT * FROM media_item WHERE id = ?', [result.insertId])
      return ok(res, toCamelRow(inserted[0]))
    } catch (err) {
      next(err)
    }
  }
)

// 受控下载（图片支持水印版/原图，视频支持原视频）
router.get('/download/:id', optionalAuth, async (req, res, next) => {
  try {
    const id = Number(req.params.id)
    const type = String(req.query.type || 'WATERMARK').toUpperCase()
    const [rows] = await pool.query('SELECT * FROM media_item WHERE id = ?', [id])
    const item = toCamelRow(rows[0])
    if (!item) return fail(res, '影像不存在', 404)

    const uid = req.user?.userId
    const isOwner = Boolean(uid && (uid === item.userId || req.user?.role === 'ADMIN'))

    let targetUrl
    if (item.mediaType === 'VIDEO') {
      if (!isOwner && item.allowDownload === 'NONE') {
        return fail(res, '作者已禁止访客下载该视频', 403)
      }
      targetUrl = item.fileUrl
    } else if (type === 'ORIGINAL') {
      if (!isOwner && item.allowDownload !== 'ORIGINAL') {
        return fail(res, '作者未开放无水印原图下载权限', 403)
      }
      targetUrl = item.fileUrl
    } else {
      if (!isOwner && item.allowDownload === 'NONE') {
        return fail(res, '作者已禁止访客下载该作品', 403)
      }
      targetUrl = item.watermarkUrl || item.fileUrl
    }

    const rel = targetUrl.replace(/^\/uploads\//, '')
    const absPath = path.join(config.storage.baseDir, rel)
    if (!fs.existsSync(absPath)) {
      return fail(res, '文件在磁盘上不存在', 404)
    }
    const ext = path.extname(absPath) || (item.mediaType === 'VIDEO' ? '.mp4' : '.jpg')
    return res.download(absPath, `${item.title}_${type.toLowerCase()}${ext}`)
  } catch (err) {
    next(err)
  }
})

// 删除影像
router.delete('/:id', requireAuth, async (req, res, next) => {
  try {
    const id = Number(req.params.id)
    const [rows] = await pool.query('SELECT user_id FROM media_item WHERE id = ?', [id])
    if (!rows[0]) return fail(res, '影像不存在', 404)
    if (rows[0].user_id !== req.user.userId && req.user.role !== 'ADMIN') {
      return fail(res, '无权删除他人影像', 403)
    }
    await pool.query('DELETE FROM media_item WHERE id = ?', [id])
    return ok(res)
  } catch (err) {
    next(err)
  }
})

export default router
