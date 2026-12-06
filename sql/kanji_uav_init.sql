-- =========================================================================
-- 「瞰迹」无人机航拍影像管理与共享系统 - MySQL 数据库初始化脚本
-- 兼容 MySQL 8.0+ / 9.x
-- =========================================================================

CREATE DATABASE IF NOT EXISTS `kanji_uav`
  DEFAULT CHARACTER SET utf8mb4
  DEFAULT COLLATE utf8mb4_0900_ai_ci;

USE `kanji_uav`;

SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

-- -------------------------------------------------------------------------
-- 1. 用户表 (sys_user)
-- -------------------------------------------------------------------------
DROP TABLE IF EXISTS `sys_user`;
CREATE TABLE `sys_user` (
  `id` BIGINT NOT NULL AUTO_INCREMENT COMMENT '用户ID',
  `username` VARCHAR(50) NOT NULL COMMENT '登录账号',
  `password` VARCHAR(100) NOT NULL COMMENT 'BCrypt加密密码',
  `nickname` VARCHAR(60) NOT NULL COMMENT '昵称',
  `avatar` VARCHAR(255) DEFAULT NULL COMMENT '头像URL',
  `email` VARCHAR(100) DEFAULT NULL COMMENT '邮箱',
  `role` VARCHAR(20) NOT NULL DEFAULT 'USER' COMMENT '角色: USER/ADMIN',
  `status` TINYINT NOT NULL DEFAULT 1 COMMENT '状态: 1正常 0禁用',
  `drone_gear` VARCHAR(120) DEFAULT NULL COMMENT '常用无人机型号',
  `bio` VARCHAR(300) DEFAULT NULL COMMENT '个人简介',
  `create_time` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  `update_time` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_username` (`username`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='系统用户表';

-- -------------------------------------------------------------------------
-- 2. 影像分类表 (media_category)
-- -------------------------------------------------------------------------
DROP TABLE IF EXISTS `media_category`;
CREATE TABLE `media_category` (
  `id` BIGINT NOT NULL AUTO_INCREMENT COMMENT '分类ID',
  `name` VARCHAR(50) NOT NULL COMMENT '分类名称',
  `description` VARCHAR(200) DEFAULT NULL COMMENT '分类说明',
  `sort_order` INT NOT NULL DEFAULT 0 COMMENT '排序号',
  `create_time` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_category_name` (`name`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='航拍影像分类表';

-- -------------------------------------------------------------------------
-- 3. 航拍专辑表 (media_album)
-- -------------------------------------------------------------------------
DROP TABLE IF EXISTS `media_album`;
CREATE TABLE `media_album` (
  `id` BIGINT NOT NULL AUTO_INCREMENT COMMENT '专辑ID',
  `user_id` BIGINT NOT NULL COMMENT '所属用户ID',
  `name` VARCHAR(100) NOT NULL COMMENT '专辑名称',
  `cover_url` VARCHAR(255) DEFAULT NULL COMMENT '封面图URL',
  `description` VARCHAR(500) DEFAULT NULL COMMENT '专辑简介',
  `is_public` TINYINT NOT NULL DEFAULT 1 COMMENT '是否公开: 1公开 0私密',
  `share_code` VARCHAR(32) DEFAULT NULL COMMENT '分享短码',
  `create_time` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  `update_time` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
  PRIMARY KEY (`id`),
  KEY `idx_album_user` (`user_id`),
  UNIQUE KEY `uk_share_code` (`share_code`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='航拍专辑表';

-- -------------------------------------------------------------------------
-- 4. 航拍机位表 (flight_spot)
-- -------------------------------------------------------------------------
DROP TABLE IF EXISTS `flight_spot`;
CREATE TABLE `flight_spot` (
  `id` BIGINT NOT NULL AUTO_INCREMENT COMMENT '机位ID',
  `user_id` BIGINT NOT NULL COMMENT '发布者ID',
  `name` VARCHAR(100) NOT NULL COMMENT '机位名称',
  `city` VARCHAR(60) NOT NULL COMMENT '所在城市',
  `address` VARCHAR(255) DEFAULT NULL COMMENT '详细地址/起飞点说明',
  `longitude` DECIMAL(10, 6) NOT NULL COMMENT '经度',
  `latitude` DECIMAL(10, 6) NOT NULL COMMENT '纬度',
  `best_time` VARCHAR(100) DEFAULT NULL COMMENT '推荐拍摄时段(如日出/蓝调时刻)',
  `flight_tips` TEXT COMMENT '适飞注意事项与周边环境说明',
  `cover_url` VARCHAR(255) DEFAULT NULL COMMENT '机位封面样片URL',
  `audit_status` VARCHAR(20) NOT NULL DEFAULT 'PENDING' COMMENT '审核状态: PENDING/APPROVED/REJECTED',
  `audit_remark` VARCHAR(255) DEFAULT NULL COMMENT '审核备注',
  `collect_count` INT NOT NULL DEFAULT 0 COMMENT '收藏数',
  `checkin_count` INT NOT NULL DEFAULT 0 COMMENT '打卡数',
  `create_time` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  `update_time` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
  PRIMARY KEY (`id`),
  KEY `idx_spot_city` (`city`),
  KEY `idx_spot_audit` (`audit_status`),
  KEY `idx_spot_coord` (`longitude`, `latitude`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='航拍机位共享表';

-- -------------------------------------------------------------------------
-- 5. 航拍影像表 (media_item)
-- -------------------------------------------------------------------------
DROP TABLE IF EXISTS `media_item`;
CREATE TABLE `media_item` (
  `id` BIGINT NOT NULL AUTO_INCREMENT COMMENT '影像ID',
  `user_id` BIGINT NOT NULL COMMENT '作者ID',
  `album_id` BIGINT DEFAULT NULL COMMENT '所属专辑ID',
  `spot_id` BIGINT DEFAULT NULL COMMENT '关联航拍机位ID',
  `category_id` BIGINT DEFAULT NULL COMMENT '分类ID',
  `title` VARCHAR(120) NOT NULL COMMENT '作品标题',
  `description` VARCHAR(500) DEFAULT NULL COMMENT '作品描述',
  `media_type` VARCHAR(20) NOT NULL DEFAULT 'IMAGE' COMMENT '类型: IMAGE/VIDEO',
  `file_url` VARCHAR(255) NOT NULL COMMENT '无水印原图/原视频路径',
  `watermark_url` VARCHAR(255) DEFAULT NULL COMMENT '版权水印版路径',
  `thumb_url` VARCHAR(255) DEFAULT NULL COMMENT '压缩缩略图路径',
  `compare_url` VARCHAR(255) DEFAULT NULL COMMENT '双图卷帘对比图路径(如原片/夜景图)',
  `compare_label` VARCHAR(60) DEFAULT NULL COMMENT '对比标签(如 原片 / 调色成片)',
  `file_size` BIGINT DEFAULT 0 COMMENT '文件大小(字节)',
  `drone_model` VARCHAR(80) DEFAULT NULL COMMENT '无人机型号(EXIF自动解析)',
  `shoot_time` DATETIME DEFAULT NULL COMMENT '拍摄时间(EXIF自动解析)',
  `longitude` DECIMAL(10, 6) DEFAULT NULL COMMENT '经度(GPS自动解析)',
  `latitude` DECIMAL(10, 6) DEFAULT NULL COMMENT '纬度(GPS自动解析)',
  `altitude` DECIMAL(8, 2) DEFAULT NULL COMMENT '拍摄海拔/高度(米)',
  `exif_json` JSON DEFAULT NULL COMMENT '完整EXIF参数JSON(光圈/快门/ISO/焦距等)',
  `enable_watermark` TINYINT NOT NULL DEFAULT 1 COMMENT '是否开启版权水印: 1开启 0关闭',
  `watermark_style` VARCHAR(20) NOT NULL DEFAULT 'EXIF_FRAME' COMMENT '水印样式: CORNER/TILED/EXIF_FRAME',
  `allow_download` VARCHAR(20) NOT NULL DEFAULT 'WATERMARK' COMMENT '下载权限: NONE/WATERMARK/ORIGINAL',
  `visibility` VARCHAR(20) NOT NULL DEFAULT 'PUBLIC' COMMENT '可见性: PUBLIC/PRIVATE',
  `audit_status` VARCHAR(20) NOT NULL DEFAULT 'PENDING' COMMENT '审核状态: PENDING/APPROVED/REJECTED',
  `audit_remark` VARCHAR(255) DEFAULT NULL COMMENT '审核备注',
  `view_count` INT NOT NULL DEFAULT 0 COMMENT '浏览量',
  `like_count` INT NOT NULL DEFAULT 0 COMMENT '点赞数',
  `collect_count` INT NOT NULL DEFAULT 0 COMMENT '收藏数',
  `create_time` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  `update_time` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
  PRIMARY KEY (`id`),
  KEY `idx_media_user` (`user_id`),
  KEY `idx_media_album` (`album_id`),
  KEY `idx_media_spot` (`spot_id`),
  KEY `idx_media_category` (`category_id`),
  KEY `idx_media_audit_vis` (`audit_status`, `visibility`),
  KEY `idx_media_coord` (`longitude`, `latitude`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='航拍影像作品表';

-- -------------------------------------------------------------------------
-- 6. 标签表 (media_tag) 与 影像标签关联表 (media_item_tag)
-- -------------------------------------------------------------------------
DROP TABLE IF EXISTS `media_tag`;
CREATE TABLE `media_tag` (
  `id` BIGINT NOT NULL AUTO_INCREMENT COMMENT '标签ID',
  `name` VARCHAR(40) NOT NULL COMMENT '标签名',
  `use_count` INT NOT NULL DEFAULT 0 COMMENT '使用次数',
  `create_time` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_tag_name` (`name`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='影像标签表';

DROP TABLE IF EXISTS `media_item_tag`;
CREATE TABLE `media_item_tag` (
  `id` BIGINT NOT NULL AUTO_INCREMENT COMMENT '主键',
  `media_id` BIGINT NOT NULL COMMENT '影像ID',
  `tag_id` BIGINT NOT NULL COMMENT '标签ID',
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_media_tag` (`media_id`, `tag_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='影像与标签关联表';

-- -------------------------------------------------------------------------
-- 7. 用户互动记录表 (user_interaction) - 点赞/收藏/打卡
-- -------------------------------------------------------------------------
DROP TABLE IF EXISTS `user_interaction`;
CREATE TABLE `user_interaction` (
  `id` BIGINT NOT NULL AUTO_INCREMENT COMMENT '记录ID',
  `user_id` BIGINT NOT NULL COMMENT '用户ID',
  `target_type` VARCHAR(20) NOT NULL COMMENT '目标类型: MEDIA/SPOT',
  `target_id` BIGINT NOT NULL COMMENT '目标ID',
  `action_type` VARCHAR(20) NOT NULL COMMENT '动作类型: LIKE/COLLECT/CHECKIN',
  `create_time` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_user_target_action` (`user_id`, `target_type`, `target_id`, `action_type`),
  KEY `idx_target` (`target_type`, `target_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='用户点赞收藏打卡记录表';

-- -------------------------------------------------------------------------
-- 8. 评论表 (media_comment)
-- -------------------------------------------------------------------------
DROP TABLE IF EXISTS `media_comment`;
CREATE TABLE `media_comment` (
  `id` BIGINT NOT NULL AUTO_INCREMENT COMMENT '评论ID',
  `user_id` BIGINT NOT NULL COMMENT '评论者ID',
  `target_type` VARCHAR(20) NOT NULL COMMENT '目标类型: MEDIA/SPOT',
  `target_id` BIGINT NOT NULL COMMENT '目标ID',
  `parent_id` BIGINT DEFAULT 0 COMMENT '父评论ID(0为顶级评论)',
  `content` VARCHAR(500) NOT NULL COMMENT '评论内容',
  `create_time` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  PRIMARY KEY (`id`),
  KEY `idx_comment_target` (`target_type`, `target_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='评论回复表';

-- -------------------------------------------------------------------------
-- 9. 违规举报工单表 (report_record)
-- -------------------------------------------------------------------------
DROP TABLE IF EXISTS `report_record`;
CREATE TABLE `report_record` (
  `id` BIGINT NOT NULL AUTO_INCREMENT COMMENT '工单ID',
  `reporter_id` BIGINT NOT NULL COMMENT '举报人ID',
  `target_type` VARCHAR(20) NOT NULL COMMENT '目标类型: MEDIA/SPOT/COMMENT',
  `target_id` BIGINT NOT NULL COMMENT '目标ID',
  `reason` VARCHAR(300) NOT NULL COMMENT '举报原因',
  `status` VARCHAR(20) NOT NULL DEFAULT 'PENDING' COMMENT '状态: PENDING/HANDLED/REJECTED',
  `handle_result` VARCHAR(300) DEFAULT NULL COMMENT '处理结果说明',
  `handler_id` BIGINT DEFAULT NULL COMMENT '处理管理员ID',
  `create_time` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  `update_time` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
  PRIMARY KEY (`id`),
  KEY `idx_report_status` (`status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='违规举报工单表';

-- -------------------------------------------------------------------------
-- 10. 首页轮播图推荐表 (home_banner)
-- -------------------------------------------------------------------------
DROP TABLE IF EXISTS `home_banner`;
CREATE TABLE `home_banner` (
  `id` BIGINT NOT NULL AUTO_INCREMENT COMMENT '轮播ID',
  `title` VARCHAR(100) NOT NULL COMMENT '标题',
  `subtitle` VARCHAR(200) DEFAULT NULL COMMENT '副标题',
  `image_url` VARCHAR(255) NOT NULL COMMENT '展示图URL',
  `link_url` VARCHAR(255) DEFAULT NULL COMMENT '跳转路径',
  `sort_order` INT NOT NULL DEFAULT 0 COMMENT '排序号',
  `status` TINYINT NOT NULL DEFAULT 1 COMMENT '状态: 1启用 0停用',
  `create_time` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='首页轮播推荐表';

-- =========================================================================
-- 初始化基础演示数据
-- 默认账号密码均为: 123456 (BCrypt 密文)
-- =========================================================================
INSERT INTO `sys_user` (`username`, `password`, `nickname`, `email`, `role`, `status`, `drone_gear`, `bio`) VALUES
('admin', '$2a$10$cTOFeQsgzIkvMFrasX1qoux/orO8o8waJ/dwJr.7sBZ.bP2ay6zhC', '瞰迹管理员', 'admin@kanji.uav', 'ADMIN', 1, 'DJI Mavic 3 Pro', '瞰迹平台系统管理员'),
('pilot01', '$2a$10$cTOFeQsgzIkvMFrasX1qoux/orO8o8waJ/dwJr.7sBZ.bP2ay6zhC', '云端飞手阿泽', 'pilot01@kanji.uav', 'USER', 1, 'DJI Mini 4 Pro', '专注城市天际线与山川日出航拍');

INSERT INTO `media_category` (`name`, `description`, `sort_order`) VALUES
('城市风光', '都市建筑、立交桥、天际线与城市夜景航拍', 1),
('自然山川', '雪山、峡谷、湖泊、森林与日出云海', 2),
('海岸岛屿', '海岸线、礁石、海岛与日落海景', 3),
('人文古建', '古镇村落、寺庙园林与历史地标', 4),
('公路桥梁', '盘山公路、跨海大桥与交通动脉', 5);

INSERT INTO `media_tag` (`name`, `use_count`) VALUES
('日出云海', 12), ('城市夜景', 18), ('上帝视角', 25), ('蓝调时刻', 9), ('秋色', 7), ('DJI Mini 4 Pro', 14);

INSERT INTO `flight_spot` (`user_id`, `name`, `city`, `address`, `longitude`, `latitude`, `best_time`, `flight_tips`, `audit_status`, `collect_count`, `checkin_count`) VALUES
(2, '杭州西湖宝石山俯瞰机位', '杭州', '西湖区北山街宝石山入口附近空旷平台', 120.145820, 30.262340, '日出后1小时 / 傍晚蓝调时刻', '请提前在UOM报备，避开人群密集区域，注意西湖周边限高120米。', 'APPROVED', 26, 14),
(2, '重庆千厮门大桥江畔起飞点', '重庆', '江北区江北嘴大剧院江滩步道', 106.581240, 29.566480, '19:30-21:30 夜景亮灯时段', '江面横风较大，起降注意周边高压线与建筑遮挡，建议保持视距内飞行。', 'APPROVED', 41, 19),
(2, '川西鱼子西360度雪山观景台', '甘孜', '康定市新都桥镇鱼子西村山顶', 101.519460, 30.088720, '17:30-19:00 日照金山', '高海拔地区空气稀薄，电池续航会下降约25%，起飞前请充分预热电池。', 'APPROVED', 33, 11);

SET FOREIGN_KEY_CHECKS = 1;
