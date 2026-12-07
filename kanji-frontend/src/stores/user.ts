import { defineStore } from 'pinia'
import { ref } from 'vue'
import request from '@/api/request'
import type { LoginPayload, LoginResult, UserProfile } from '@/types/api'

function loadStoredUser(): UserProfile | null {
  try {
    const raw = localStorage.getItem('kanji_user')
    return raw ? (JSON.parse(raw) as UserProfile) : null
  } catch {
    return null
  }
}

export const useUserStore = defineStore('user', () => {
  const token = ref<string>(localStorage.getItem('kanji_token') || '')
  const userInfo = ref<UserProfile | null>(loadStoredUser())

  async function login(form: LoginPayload): Promise<LoginResult> {
    const res = await request.post<LoginResult>('/auth/login', form)
    token.value = res.data.token
    userInfo.value = res.data.user
    localStorage.setItem('kanji_token', token.value)
    localStorage.setItem('kanji_user', JSON.stringify(userInfo.value))
    return res.data
  }

  function logout(): void {
    token.value = ''
    userInfo.value = null
    localStorage.removeItem('kanji_token')
    localStorage.removeItem('kanji_user')
  }

  return { token, userInfo, login, logout }
})
