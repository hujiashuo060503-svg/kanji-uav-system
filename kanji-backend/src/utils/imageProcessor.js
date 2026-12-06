import sharp from 'sharp'
import fs from 'node:fs'
import path from 'node:path'

function escapeXml(str = '') {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')
}

/**
 * 生成压缩缩略图（最大边 800px）
 */
export async function generateThumbnail(sourcePath, targetPath) {
  fs.mkdirSync(path.dirname(targetPath), { recursive: true })
  await sharp(sourcePath)
    .rotate()
    .resize({ width: 800, height: 800, fit: 'inside', withoutEnlargement: true })
    .jpeg({ quality: 82 })
    .toFile(targetPath)
}

/**
 * 生成版权水印副本（保留无水印原图不变）
 * 支持: CORNER（右下角角标）/ TILED（居中斜纹防盗）/ EXIF_FRAME（底部 EXIF 参数相框）
 */
export async function generateWatermark(sourcePath, targetPath, { style = 'EXIF_FRAME', authorName = '瞰迹飞手', droneModel = 'UAV Aerial', exifSummary = '' }) {
  fs.mkdirSync(path.dirname(targetPath), { recursive: true })
  const base = sharp(sourcePath).rotate()
  const meta = await base.metadata()
  const w = meta.width || 1200
  const h = meta.height || 800

  const safeAuthor = escapeXml(authorName || '瞰迹飞手')
  const safeDrone = escapeXml(droneModel || 'UAV Aerial')
  const safeExif = escapeXml(exifSummary || 'AERIAL PHOTOGRAPHY')
  const copyrightText = `© 瞰迹 KANJI · @${safeAuthor}`

  if (style === 'EXIF_FRAME') {
    const barH = Math.max(76, Math.round(h / 11))
    const padX = Math.max(24, Math.round(w / 35))
    const mainSize = Math.max(18, Math.round(barH / 3))
    const subSize = Math.max(13, Math.round(barH / 5))

    const barSvg = Buffer.from(`
      <svg width="${w}" height="${barH}" xmlns="http://www.w3.org/2000/svg">
        <rect width="100%" height="100%" fill="#ffffff"/>
        <text x="${padX}" y="${Math.round(barH * 0.46)}" font-family="Microsoft YaHei, sans-serif" font-size="${mainSize}" font-weight="700" fill="#18181b">${safeDrone}</text>
        <text x="${padX}" y="${Math.round(barH * 0.78)}" font-family="Microsoft YaHei, sans-serif" font-size="${subSize}" fill="#71717a">${copyrightText}</text>
        <text x="${w - padX}" y="${Math.round(barH * 0.60)}" text-anchor="end" font-family="Microsoft YaHei, sans-serif" font-size="${subSize}" fill="#3f3f46">${safeExif}</text>
      </svg>
    `)

    await base
      .extend({ bottom: barH, background: { r: 255, g: 255, b: 255, alpha: 1 } })
      .composite([{ input: barSvg, top: h, left: 0 }])
      .jpeg({ quality: 92 })
      .toFile(targetPath)
    return
  }

  if (style === 'TILED') {
    const fontSize = Math.max(20, Math.round(Math.min(w, h) / 28))
    const svg = Buffer.from(`
      <svg width="${w}" height="${h}" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <pattern id="wm" width="${fontSize * 16}" height="${fontSize * 8}" patternUnits="userSpaceOnUse" patternTransform="rotate(-28)">
            <text x="20" y="${fontSize * 3}" font-family="Microsoft YaHei, sans-serif" font-size="${fontSize}" font-weight="700" fill="rgba(255,255,255,0.24)">${copyrightText}</text>
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#wm)"/>
      </svg>
    `)
    await base.composite([{ input: svg, top: 0, left: 0 }]).jpeg({ quality: 92 }).toFile(targetPath)
    return
  }

  // 默认 CORNER 右下角角标水印
  const fontSize = Math.max(18, Math.round(Math.min(w, h) / 36))
  const pad = Math.max(20, fontSize)
  const label = `${copyrightText} · ${safeDrone}`
  const svg = Buffer.from(`
    <svg width="${w}" height="${h}" xmlns="http://www.w3.org/2000/svg">
      <text x="${w - pad + 2}" y="${h - pad + 2}" text-anchor="end" font-family="Microsoft YaHei, sans-serif" font-size="${fontSize}" font-weight="700" fill="rgba(0,0,0,0.48)">${label}</text>
      <text x="${w - pad}" y="${h - pad}" text-anchor="end" font-family="Microsoft YaHei, sans-serif" font-size="${fontSize}" font-weight="700" fill="rgba(255,255,255,0.82)">${label}</text>
    </svg>
  `)
  await base.composite([{ input: svg, top: 0, left: 0 }]).jpeg({ quality: 92 }).toFile(targetPath)
}
