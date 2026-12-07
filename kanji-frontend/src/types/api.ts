/** 后端统一响应包装类型（泛型 T 代表 data 字段的实际业务类型） */
export interface ApiResponse<T = unknown> {
  code: number
  message: string
  data: T
}

export type UserRole = 'USER' | 'ADMIN'
export type MediaType = 'IMAGE' | 'VIDEO'
export type Visibility = 'PUBLIC' | 'PRIVATE'
export type AuditStatus = 'PENDING' | 'APPROVED' | 'REJECTED'

export interface UserProfile {
  id: number
  username: string
  nickname: string
  email?: string | null
  avatarUrl?: string | null
  droneGear?: string | null
  bio?: string | null
  role: UserRole
  status: number
  createTime?: string
}

export interface LoginPayload {
  username: string
  password: string
}

export interface LoginResult {
  token: string
  user: UserProfile
}

export interface MediaItem {
  id: number
  userId: number
  categoryId?: number | null
  albumId?: number | null
  spotId?: number | null
  title: string
  description?: string | null
  mediaType: MediaType
  fileUrl: string
  thumbUrl?: string | null
  watermarkUrl?: string | null
  compareUrl?: string | null
  droneModel?: string | null
  shootTime?: string | null
  longitude?: number | null
  latitude?: number | null
  altitude?: number | null
  exifJson?: string | null
  visibility: Visibility
  auditStatus: AuditStatus
  auditRemark?: string | null
  viewCount: number
  likeCount: number
  collectCount?: number
  authorNickname?: string
  createTime?: string
}

export interface FlightSpot {
  id: number
  userId?: number
  name: string
  city: string
  address?: string | null
  longitude: number
  latitude: number
  bestTime?: string | null
  flightTips?: string | null
  noFlyWarning?: string | null
  coverUrl?: string | null
  auditStatus?: AuditStatus
  createTime?: string
}
