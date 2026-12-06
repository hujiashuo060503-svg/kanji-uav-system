import express from 'express'
import cors from 'cors'
import fs from 'node:fs'
import { config } from './config.js'
import { ok, fail } from './utils/response.js'
import authRoutes from './routes/auth.js'
import mediaRoutes from './routes/media.js'
import spotRoutes from './routes/spots.js'
import albumRoutes from './routes/albums.js'
import interactionRoutes from './routes/interactions.js'
import adminRoutes from './routes/admin.js'

const app = express()

fs.mkdirSync(config.storage.baseDir, { recursive: true })

app.use(cors())
app.use(express.json({ limit: '10mb' }))
app.use('/uploads', express.static(config.storage.baseDir))

app.get('/api/health', (req, res) => {
  return ok(res, {
    service: 'kanji-backend-nodejs',
    status: 'UP',
    time: new Date().toISOString()
  })
})

app.use('/api/auth', authRoutes)
app.use('/api/media', mediaRoutes)
app.use('/api', spotRoutes)
app.use('/api/albums', albumRoutes)
app.use('/api', interactionRoutes)
app.use('/api/admin', adminRoutes)

app.use((err, req, res, _next) => {
  console.error('服务器内部错误:', err)
  return fail(res, `服务器内部错误: ${err.message}`, 500)
})

app.listen(config.port, () => {
  console.log(`瞰迹 Node.js 后端已启动: http://localhost:${config.port}`)
})
