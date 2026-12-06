import exifr from 'exifr'

function formatDateTime(d) {
  if (!d) return null
  const dt = d instanceof Date ? d : new Date(d)
  if (Number.isNaN(dt.getTime())) return null
  const pad = (n) => String(n).padStart(2, '0')
  return `${dt.getFullYear()}-${pad(dt.getMonth() + 1)}-${pad(dt.getDate())} ${pad(dt.getHours())}:${pad(dt.getMinutes())}:${pad(dt.getSeconds())}`
}

/**
 * 自动解析航拍原图 EXIF / GPS 元数据
 */
export async function parseExif(filePath) {
  const info = {
    droneModel: null,
    shootTime: null,
    longitude: null,
    latitude: null,
    altitude: null,
    details: {}
  }

  try {
    const data = await exifr.parse(filePath, {
      gps: true,
      tiff: true,
      exif: true
    })
    if (!data) return info

    const make = data.Make ? String(data.Make).trim() : ''
    const model = data.Model ? String(data.Model).trim() : ''
    const combined = [make, model].filter(Boolean).join(' ').trim()
    if (combined) {
      info.droneModel = combined
      info.details.model = combined
    }

    if (data.DateTimeOriginal || data.CreateDate) {
      info.shootTime = formatDateTime(data.DateTimeOriginal || data.CreateDate)
    }

    if (typeof data.latitude === 'number' && typeof data.longitude === 'number') {
      info.latitude = Number(data.latitude.toFixed(6))
      info.longitude = Number(data.longitude.toFixed(6))
    }

    if (typeof data.GPSAltitude === 'number') {
      info.altitude = Number(data.GPSAltitude.toFixed(2))
    }

    if (data.FNumber) info.details.aperture = `f/${data.FNumber}`
    if (data.ExposureTime) {
      info.details.shutter = data.ExposureTime < 1
        ? `1/${Math.round(1 / data.ExposureTime)}s`
        : `${data.ExposureTime}s`
    }
    if (data.ISO) info.details.iso = `ISO ${data.ISO}`
    if (data.FocalLength) info.details.focalLength = `${Math.round(data.FocalLength)}mm`
  } catch (err) {
    console.warn('EXIF 解析跳过（可能是无元数据图片）:', err.message)
  }

  return info
}
