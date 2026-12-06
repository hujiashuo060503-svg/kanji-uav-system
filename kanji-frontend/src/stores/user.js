import { defineStore } from 'pinia'
import { ref } from 'vue'
import request from '@/api/request'

export const useUserStore = defineStore('user', () => {
  const token = ref(localStorage.getItem('kanji_token') || '')
  const userInfo = ref(JSON.parse(localStorage.getItem('kanji_user') || 'null'))

  async function login(form) {
    const res = await request.post('/auth/login', form)
    token.value = res.data.token
    userInfo.value = res.data.user
    localStorage.setItem('kanji_token', token.value)
    localStorage.setItem('kanji_user', JSON.stringify(userInfo.value))
    return res.data
  }

  function logout() {
    token.value = ''
    userInfo.value = null
    localStorage.removeItem('kanji_token')
    localStorage.removeItem('kanji_user')
  }

  return { token, userInfo, login, logout }
})
