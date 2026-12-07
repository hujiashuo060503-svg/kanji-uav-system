# 「瞰迹」无人机航拍影像管理与共享系统 (Kanji UAV)

面向无人机飞手的航拍影像管理、GIS 航迹可视化与优质机位共享全栈平台，采用 **Vue 3 + TypeScript + Node.js (Express) + MySQL** 前后端分离架构。

---

## 核心特性与技术亮点

- **航拍影像自动化处理流水线**
  - 基于 `Multer` 实现航拍图片与短视频分类存储（单文件最大支持 200MB）。
  - 集成 `exifr` 自动提取航拍原图 EXIF 元数据（无人机型号、光圈、快门、ISO、焦距、拍摄时间）与 GPS 经纬度/海拔。
  - 基于 `sharp` 自动生成最大边 `800px` 压缩缩略图及 **3 种动态 SVG 版权水印副本**（角标水印 `CORNER`、斜纹防盗水印 `TILED`、底部参数相框 `EXIF_FRAME`），保留无水印原图，兼顾列表加载效率与版权保护。
- **GIS 航迹地图与双图卷帘对比**
  - 基于 `Leaflet` 接入地图瓦片，实现「航拍机位」与「GPS 航拍影像」双图层动态切换与弹窗作品预览。
  - 基于 CSS `clip-path` 与原生滑块封装零依赖双图卷帘对比组件（`ImageCompareSlider.vue`），支持原片/成片及日夜景实时流畅拖动对比。
- **双角色鉴权与数据可视化运营后台**
  - 基于 `JWT + bcryptjs` 实现普通飞手与管理员双角色鉴权，支持公开页面可选鉴权（`optionalAuth`）与私有资源归属校验。
  - 集成 `ECharts` 搭建后台运营数据看板（近 7 日影像上传趋势、热门无人机型号分布、热门航拍城市机位分布），打通影像审核、机位审核与举报工单处理闭环。

---

## 技术栈

| 分层 | 核心技术 |
| --- | --- |
| **前端** | Vue 3 (Composition API)、TypeScript、Vite 6、Vue Router 4、Pinia、Element Plus、Leaflet、ECharts、Axios |
| **后端** | Node.js (ESM)、Express 4、MySQL (`mysql2`)、JWT、bcryptjs、Multer、Sharp、Exifr |
| **数据库** | MySQL 8.0（11 张核心业务表，含用户、影像、机位、专辑、互动、审核与举报等） |

---

## 目录结构

```text
kanji-uav-system/
├── kanji-frontend/         # Vue 3 + Vite 前端工程
│   └── src/
│       ├── api/            # Axios 请求封装
│       ├── components/     # 双图卷帘对比等通用组件
│       ├── router/         # 路由配置与权限守卫
│       ├── stores/         # Pinia 状态管理
│       └── views/          # 航拍广场、航迹地图、机位共享、个人空间、后台审核看板
├── kanji-backend/          # Node.js + Express 后端工程
│   ├── .env.example        # 环境变量模板
│   └── src/
│       ├── middleware/     # JWT 鉴权中间件（requireAuth / optionalAuth）
│       ├── routes/         # 认证、影像、机位、专辑、互动、后台管理路由
│       └── utils/          # EXIF 解析（exifParser）、缩略图与 SVG 水印合成（imageProcessor）
├── sql/
│   └── kanji_uav_init.sql  # MySQL 建表脚本与初始化演示数据（11 张表）
├── uploads/                # 静态媒体目录（原图/缩略图/水印/对比图）
└── demo-assets/            # 演示素材
```

---

## 快速启动

### 1. 初始化数据库
在 MySQL 中导入建表与演示数据脚本：
```bash
mysql -u root -p < sql/kanji_uav_init.sql
```

### 2. 配置并启动后端（默认端口 `8080`）
```bash
cd kanji-backend
cp .env.example .env        # 按需修改 .env 中的 MySQL 密码与 JWT_SECRET
npm install
npm run dev
```
访问 `http://localhost:8080/api/health` 返回 `UP` 即启动成功。

### 3. 启动前端（默认端口 `5173`）
```bash
cd kanji-frontend
npm install
npm run dev
```
浏览器打开 `http://localhost:5173` 即可访问。

---

## 演示测试账号

| 角色 | 账号 | 密码 | 说明 |
| --- | --- | --- | --- |
| 管理员 | `admin` | `123456` | 可进入「后台管理」体验内容审核与 ECharts 数据看板 |
| 普通飞手 | `pilot01` | `123456` | 可上传航拍影像、发布机位、管理专辑与点赞收藏 |
