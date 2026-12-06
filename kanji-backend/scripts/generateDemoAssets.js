import fs from 'node:fs'
import path from 'node:path'
import sharp from 'sharp'
import piexif from 'piexifjs'
import { pool } from '../src/db.js'
import { config } from '../src/config.js'
import { parseExif } from '../src/utils/exifParser.js'
import { generateThumbnail, generateWatermark } from '../src/utils/imageProcessor.js'

const DEMO_DIR = 'D:/kanji-uav-system/demo-assets'
const REAL_SRC_DIR = path.join(DEMO_DIR, 'source_real')
fs.mkdirSync(DEMO_DIR, { recursive: true })

function degToDmsRational(deg) {
  const abs = Math.abs(deg)
  const d = Math.floor(abs)
  const mFloat = (abs - d) * 60
  const m = Math.floor(mFloat)
  const s = Math.round((mFloat - m) * 60 * 100)
  return [[d, 1], [m, 1], [s, 100]]
}

/**
 * 将真实高清摄影图裁切为统一 1600x900 宽屏比例，可选生成 D-Log 灰片原图效果，并写入标准 DJI EXIF + GPS 头部
 */
async function buildRealExifJpeg(srcFile, outPath, exifMeta, { rawDlog = false, vivid = false } = {}) {
  let pipeline = sharp(srcFile)
    .rotate()
    .resize(1600, 900, { fit: 'cover', position: 'centre' })

  if (rawDlog) {
    // 模拟 10-bit D-Log M 未调色灰片原图（像素级与调色成片 100% 对齐）
    pipeline = pipeline
      .modulate({ saturation: 0.25, brightness: 1.05 })
      .linear(0.72, 36)
  } else if (vivid) {
    pipeline = pipeline
      .modulate({ saturation: 1.18, brightness: 1.02 })
      .linear(1.06, -6)
  }

  const jpgBuf = await pipeline.jpeg({ quality: 92 }).toBuffer()
  const binaryStr = jpgBuf.toString('binary')

  const zeroth = {}
  zeroth[piexif.ImageIFD.Make] = exifMeta.make
  zeroth[piexif.ImageIFD.Model] = exifMeta.model
  zeroth[piexif.ImageIFD.Software] = 'Kanji UAV Real Aerial Assets'

  const exifIfd = {}
  exifIfd[piexif.ExifIFD.DateTimeOriginal] = exifMeta.shootTime
  exifIfd[piexif.ExifIFD.FNumber] = exifMeta.fNumber
  exifIfd[piexif.ExifIFD.ExposureTime] = exifMeta.exposureTime
  exifIfd[piexif.ExifIFD.ISOSpeedRatings] = exifMeta.iso
  exifIfd[piexif.ExifIFD.FocalLength] = exifMeta.focalLength

  const gps = {}
  gps[piexif.GPSIFD.GPSLatitudeRef] = exifMeta.lat >= 0 ? 'N' : 'S'
  gps[piexif.GPSIFD.GPSLatitude] = degToDmsRational(exifMeta.lat)
  gps[piexif.GPSIFD.GPSLongitudeRef] = exifMeta.lng >= 0 ? 'E' : 'W'
  gps[piexif.GPSIFD.GPSLongitude] = degToDmsRational(exifMeta.lng)
  gps[piexif.GPSIFD.GPSAltitudeRef] = 0
  gps[piexif.GPSIFD.GPSAltitude] = [Math.round(exifMeta.alt * 100), 100]

  const exifBytes = piexif.dump({ '0th': zeroth, Exif: exifIfd, GPS: gps })
  const withExifBinary = piexif.insert(exifBytes, binaryStr)
  fs.writeFileSync(outPath, Buffer.from(withExifBinary, 'binary'))
}

const ASSETS = [
  {
    fileName: '01_hangzhou_westlake_sunrise.jpg',
    source: 'westlake_sunset.jpg',
    opts: { vivid: true },
    exif: {
      make: 'DJI', model: 'Mini 4 Pro', shootTime: '2026:11:18 17:18:15',
      fNumber: [17, 10], exposureTime: [1, 640], iso: 100, focalLength: [24, 1],
      lat: 30.26234, lng: 120.14582, alt: 118.5
    }
  },
  {
    fileName: '01_hangzhou_westlake_raw.jpg',
    source: 'westlake_sunset.jpg',
    opts: { rawDlog: true },
    exif: {
      make: 'DJI', model: 'Mini 4 Pro', shootTime: '2026:11:18 17:18:15',
      fNumber: [17, 10], exposureTime: [1, 640], iso: 100, focalLength: [24, 1],
      lat: 30.26234, lng: 120.14582, alt: 118.5
    }
  },
  {
    fileName: '05_hangzhou_westlake_day.jpg',
    source: 'westlake_day.jpg',
    opts: { vivid: true },
    exif: {
      make: 'DJI', model: 'Mini 4 Pro', shootTime: '2026:11:18 10:42:20',
      fNumber: [17, 10], exposureTime: [1, 1250], iso: 100, focalLength: [24, 1],
      lat: 30.24128, lng: 120.14492, alt: 120.0
    }
  },
  {
    fileName: '02_chongqing_bridge_night.jpg',
    source: 'chongqing_night.jpg',
    opts: { vivid: true },
    exif: {
      make: 'DJI', model: 'Mavic 3 Pro', shootTime: '2026:11:22 20:18:40',
      fNumber: [28, 10], exposureTime: [1, 15], iso: 800, focalLength: [24, 1],
      lat: 29.56648, lng: 106.58124, alt: 146.0
    }
  },
  {
    fileName: '02_chongqing_bridge_day.jpg',
    source: 'chongqing_day.jpg',
    opts: {},
    exif: {
      make: 'DJI', model: 'Mavic 3 Pro', shootTime: '2026:11:22 14:35:10',
      fNumber: [28, 10], exposureTime: [1, 1000], iso: 100, focalLength: [24, 1],
      lat: 29.56648, lng: 106.58124, alt: 142.0
    }
  },
  {
    fileName: '03_sichuan_yuzixi_snowpeak.jpg',
    source: 'gongga_snow.jpg',
    opts: { vivid: true },
    exif: {
      make: 'DJI', model: 'Air 3', shootTime: '2026:11:26 18:12:05',
      fNumber: [17, 10], exposureTime: [1, 1000], iso: 100, focalLength: [70, 1],
      lat: 30.08872, lng: 101.51946, alt: 4260.5
    }
  },
  {
    fileName: '03_sichuan_yuzixi_raw.jpg',
    source: 'gongga_snow.jpg',
    opts: { rawDlog: true },
    exif: {
      make: 'DJI', model: 'Air 3', shootTime: '2026:11:26 18:12:05',
      fNumber: [17, 10], exposureTime: [1, 1000], iso: 100, focalLength: [70, 1],
      lat: 30.08872, lng: 101.51946, alt: 4260.5
    }
  },
  {
    fileName: '04_qingdao_coast_sunset.jpg',
    source: 'qingdao_drone.jpg',
    opts: { vivid: true },
    exif: {
      make: 'DJI', model: 'Mavic 3 Classic', shootTime: '2026:11:29 15:06:30',
      fNumber: [28, 10], exposureTime: [1, 500], iso: 100, focalLength: [24, 1],
      lat: 36.06711, lng: 120.38261, alt: 95.2
    }
  }
]

async function run() {
  console.log('1) 基于真实高清航拍图生成带标准 DJI EXIF/GPS 的演示素材...')
  for (const asset of ASSETS) {
    const srcPath = path.join(REAL_SRC_DIR, asset.source)
    const outPath = path.join(DEMO_DIR, asset.fileName)
    await buildRealExifJpeg(srcPath, outPath, asset.exif, asset.opts)
    const parsed = await parseExif(outPath)
    console.log(`   ✔ ${asset.fileName} => model=${parsed.droneModel}, GPS=(${parsed.longitude}, ${parsed.latitude}), alt=${parsed.altitude}m`)
  }

  // 2) 确保 2 个演示航拍专辑存在
  const albumSeeds = [
    { userId: 1, name: '2026 华东山海晨曦航拍集', desc: '收录杭州西湖湖滨日落、三潭印月与青岛红瓦天际线真实航拍作品，含 D-Log 原片/调色对比。', code: 'hd2026demo' },
    { userId: 2, name: '山城与川西极境巡礼', desc: '从重庆千厮门大桥与洪崖洞日夜对比，到川西海拔4260米贡嘎雪山日照金山。', code: 'xc2026demo' }
  ]
  const albumIds = []
  for (const a of albumSeeds) {
    const [ex] = await pool.query('SELECT id FROM media_album WHERE share_code = ?', [a.code])
    if (ex.length > 0) {
      await pool.query('UPDATE media_album SET description = ? WHERE id = ?', [a.desc, ex[0].id])
      albumIds.push(ex[0].id)
    } else {
      const [r] = await pool.query(
        'INSERT INTO media_album (user_id, name, description, is_public, share_code) VALUES (?, ?, ?, 1, ?)',
        [a.userId, a.name, a.desc, a.code]
      )
      albumIds.push(r.insertId)
    }
  }

  // 3) 刷新预置航拍作品的原图、对比图、缩略图、水印图
  const origDir = path.join(config.storage.baseDir, 'original')
  const thumbDir = path.join(config.storage.baseDir, 'thumb')
  const wmDir = path.join(config.storage.baseDir, 'watermark')
  const cmpDir = path.join(config.storage.baseDir, 'compare')
  ;[origDir, thumbDir, wmDir, cmpDir].forEach((d) => fs.mkdirSync(d, { recursive: true }))

  const mediaSeeds = [
    {
      title: '西湖湖滨日落高空全景（含 D-Log 调色对比）',
      oldTitle: '西湖宝石山日出云海（含 D-Log 调色对比）',
      desc: '高空俯瞰杭州西湖日落金光与湖滨天际线，支持左右拖动卷帘对比 10-bit D-Log 灰片原图与后期调色成片。',
      file: '01_hangzhou_westlake_sunrise.jpg',
      compareFile: '01_hangzhou_westlake_raw.jpg',
      compareLabel: 'D-Log 灰片原图 / 调色成片',
      userId: 1, authorName: '瞰迹管理员', categoryId: 2, spotId: 1, albumId: albumIds[0],
      watermarkStyle: 'EXIF_FRAME', allowDownload: 'WATERMARK', likes: 38, views: 215, collects: 19
    },
    {
      title: '重庆千厮门大桥赛博夜景',
      oldTitle: '重庆千厮门大桥赛博夜景',
      desc: '夜幕下的重庆千厮门嘉陵江大桥与洪崖洞灯火璀璨，支持直接拖动卷帘对比同一地标的真实日景与夜景。',
      file: '02_chongqing_bridge_night.jpg',
      compareFile: '02_chongqing_bridge_day.jpg',
      compareLabel: '千厮门日景 / 千厮门夜景',
      userId: 2, authorName: '云端飞手阿泽', categoryId: 1, spotId: 2, albumId: albumIds[1],
      watermarkStyle: 'EXIF_FRAME', allowDownload: 'ORIGINAL', likes: 56, views: 342, collects: 28
    },
    {
      title: '重庆千厮门大桥晴空日景',
      oldTitle: '重庆千厮门大桥晴空日景',
      desc: '白昼视角下的千厮门大桥与江北嘴大剧院，已关联千厮门机位，可在机位详情页与夜景版进行同机位卷帘对比。',
      file: '02_chongqing_bridge_day.jpg',
      compareFile: null, compareLabel: null,
      userId: 2, authorName: '云端飞手阿泽', categoryId: 1, spotId: 2, albumId: albumIds[1],
      watermarkStyle: 'CORNER', allowDownload: 'WATERMARK', likes: 24, views: 164, collects: 11
    },
    {
      title: '川西鱼子西 4260 米贡嘎日照金山（含调色对比）',
      oldTitle: '川西鱼子西 4260 米日照金山',
      desc: '使用 DJI Air 3 70mm 中长焦定格蜀山之王贡嘎雪山日照金山，支持左右拖动卷帘查看灰片与日照金山成片对比。',
      file: '03_sichuan_yuzixi_snowpeak.jpg',
      compareFile: '03_sichuan_yuzixi_raw.jpg',
      compareLabel: 'D-Log 灰片原图 / 日照金山成片',
      userId: 1, authorName: '瞰迹管理员', categoryId: 2, spotId: 3, albumId: albumIds[1],
      watermarkStyle: 'EXIF_FRAME', allowDownload: 'WATERMARK', likes: 71, views: 410, collects: 45
    },
    {
      title: '青岛老城红瓦绿树高空航拍',
      oldTitle: '青岛海岸线橘子海落日俯瞰',
      desc: '无人机视角俯瞰青岛老城区红瓦建筑群与远处现代高楼天际线，开启居中斜纹防盗水印保护。',
      file: '04_qingdao_coast_sunset.jpg',
      compareFile: null, compareLabel: null,
      userId: 2, authorName: '云端飞手阿泽', categoryId: 3, spotId: null, albumId: albumIds[0],
      watermarkStyle: 'TILED', allowDownload: 'NONE', likes: 31, views: 189, collects: 15
    },
    {
      title: '西湖三潭印月高空上帝视角',
      oldTitle: null,
      desc: '晴日高空俯瞰西湖湖心小瀛洲“湖中有岛、岛中有湖”奇观，已关联西湖机位，可与西湖日落进行同机位对比。',
      file: '05_hangzhou_westlake_day.jpg',
      compareFile: null, compareLabel: null,
      userId: 1, authorName: '瞰迹管理员', categoryId: 2, spotId: 1, albumId: albumIds[0],
      watermarkStyle: 'CORNER', allowDownload: 'WATERMARK', likes: 44, views: 276, collects: 22
    }
  ]

  const seededMediaIds = []
  for (const item of mediaSeeds) {
    const srcPath = path.join(DEMO_DIR, item.file)
    const base = path.parse(item.file).name
    const origTarget = path.join(origDir, `demo_${item.file}`)
    const thumbTarget = path.join(thumbDir, `demo_${base}_thumb.jpg`)
    const wmTarget = path.join(wmDir, `demo_${base}_wm.jpg`)

    fs.copyFileSync(srcPath, origTarget)
    const exif = await parseExif(origTarget)
    await generateThumbnail(origTarget, thumbTarget)
    await generateWatermark(origTarget, wmTarget, {
      style: item.watermarkStyle,
      authorName: item.authorName,
      droneModel: exif.droneModel || 'UAV Aerial',
      exifSummary: Object.values(exif.details).filter(Boolean).join('  ')
    })

    let compareUrl = null
    if (item.compareFile) {
      const cmpTarget = path.join(cmpDir, `demo_${item.compareFile}`)
      fs.copyFileSync(path.join(DEMO_DIR, item.compareFile), cmpTarget)
      compareUrl = `/uploads/compare/demo_${item.compareFile}`
    }

    const stat = fs.statSync(origTarget)
    const [ex] = await pool.query(
      'SELECT id FROM media_item WHERE title = ? OR title = ?',
      [item.title, item.oldTitle || '__NONE__']
    )

    if (ex.length > 0) {
      const id = ex[0].id
      await pool.query(
        `UPDATE media_item SET
          title = ?, description = ?, file_url = ?, watermark_url = ?, thumb_url = ?,
          compare_url = ?, compare_label = ?, file_size = ?, drone_model = ?,
          shoot_time = ?, longitude = ?, latitude = ?, altitude = ?, exif_json = ?,
          watermark_style = ?, allow_download = ?, spot_id = ?, album_id = ?
         WHERE id = ?`,
        [
          item.title, item.desc,
          `/uploads/original/demo_${item.file}`,
          `/uploads/watermark/demo_${base}_wm.jpg`,
          `/uploads/thumb/demo_${base}_thumb.jpg`,
          compareUrl, item.compareLabel, stat.size,
          exif.droneModel, exif.shootTime, exif.longitude, exif.latitude, exif.altitude,
          JSON.stringify(exif.details),
          item.watermarkStyle, item.allowDownload, item.spotId, item.albumId,
          id
        ]
      )
      seededMediaIds.push(id)
    } else {
      const [res] = await pool.query(
        `INSERT INTO media_item (
          user_id, album_id, spot_id, category_id, title, description, media_type,
          file_url, watermark_url, thumb_url, compare_url, compare_label, file_size,
          drone_model, shoot_time, longitude, latitude, altitude, exif_json,
          enable_watermark, watermark_style, allow_download, visibility, audit_status,
          view_count, like_count, collect_count
        ) VALUES (?, ?, ?, ?, ?, ?, 'IMAGE', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?, 'PUBLIC', 'APPROVED', ?, ?, ?)`,
        [
          item.userId, item.albumId, item.spotId, item.categoryId, item.title, item.desc,
          `/uploads/original/demo_${item.file}`,
          `/uploads/watermark/demo_${base}_wm.jpg`,
          `/uploads/thumb/demo_${base}_thumb.jpg`,
          compareUrl, item.compareLabel, stat.size,
          exif.droneModel, exif.shootTime, exif.longitude, exif.latitude, exif.altitude,
          JSON.stringify(exif.details),
          item.watermarkStyle, item.allowDownload,
          item.views, item.likes, item.collects
        ]
      )
      seededMediaIds.push(res.insertId)
    }
  }

  // 4) 刷新首页 3 张真实摄影轮播图
  const bannerDir = path.join(config.storage.baseDir, 'banner')
  fs.mkdirSync(bannerDir, { recursive: true })
  const bannerSeeds = [
    {
      title: '瞰迹 · 杭州西湖湖滨日落高空全景',
      subtitle: '真实航拍原片 · 自动解析 EXIF/GPS · 支持 D-Log 调色卷帘对比',
      srcFile: '01_hangzhou_westlake_sunrise.jpg',
      linkUrl: `/media/${seededMediaIds[0]}`,
      sortOrder: 1
    },
    {
      title: '重庆千厮门大桥 · 真实日夜流光卷帘对比',
      subtitle: '洪崖洞与嘉陵江畔经典机位，一键查看起飞坐标、推荐时段与适飞注意事项',
      srcFile: '02_chongqing_bridge_night.jpg',
      linkUrl: `/media/${seededMediaIds[1]}`,
      sortOrder: 2
    },
    {
      title: '川西鱼子西 · 海拔 4260 米贡嘎日照金山',
      subtitle: '在航迹地图上点亮你的每一次云端飞行足迹',
      srcFile: '03_sichuan_yuzixi_snowpeak.jpg',
      linkUrl: `/media/${seededMediaIds[3]}`,
      sortOrder: 3
    }
  ]

  await pool.query("DELETE FROM home_banner WHERE image_url LIKE '/uploads/banner/demo_banner_%'")
  for (const b of bannerSeeds) {
    const destName = `demo_banner_${b.srcFile}`
    fs.copyFileSync(path.join(DEMO_DIR, b.srcFile), path.join(bannerDir, destName))
    await pool.query(
      'INSERT INTO home_banner (title, subtitle, image_url, link_url, sort_order, status) VALUES (?, ?, ?, ?, ?, 1)',
      [b.title, b.subtitle, `/uploads/banner/${destName}`, b.linkUrl, b.sortOrder]
    )
  }

  console.log('✔ 全部 6 件真实高清航拍作品、3 组真实对比图、水印成图与首页轮播已全部刷新完成！')
  await pool.end()
}

run().catch((err) => {
  console.error(err)
  process.exit(1)
})
