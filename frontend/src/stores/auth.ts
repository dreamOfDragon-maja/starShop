import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import { api } from '@/api'
import { REFRESH_KEY, TOKEN_KEY, USER_ID_KEY } from '@/api/http'
import type { LoginPayload, RegisterPayload, UserInfo } from '@/api/types'

const USER_KEY = 'starshop_user'
const USERNAME_KEY = 'starshop_username'

function readUser(): UserInfo | null {
  try {
    const raw = localStorage.getItem(USER_KEY)
    return raw ? (JSON.parse(raw) as UserInfo) : null
  } catch {
    return null
  }
}

export const useAuthStore = defineStore('auth', () => {
  const token = ref(localStorage.getItem(TOKEN_KEY) || '')
  const refreshToken = ref(localStorage.getItem(REFRESH_KEY) || '')
  const user = ref<UserInfo | null>(readUser())
  const username = ref(localStorage.getItem(USERNAME_KEY) || '')

  const isAuthed = computed(() => Boolean(token.value))
  const displayName = computed(() => user.value?.nickname || username.value || '访客')
  const avatar = computed(() => user.value?.avatar || '')
  const userId = computed(() => user.value?.id || '')

  function persist() {
    if (token.value) localStorage.setItem(TOKEN_KEY, token.value)
    else localStorage.removeItem(TOKEN_KEY)

    if (refreshToken.value) localStorage.setItem(REFRESH_KEY, refreshToken.value)
    else localStorage.removeItem(REFRESH_KEY)

    if (user.value) {
      localStorage.setItem(USER_KEY, JSON.stringify(user.value))
      if (user.value.id) localStorage.setItem(USER_ID_KEY, String(user.value.id))
    } else {
      localStorage.removeItem(USER_KEY)
      localStorage.removeItem(USER_ID_KEY)
    }

    if (username.value) localStorage.setItem(USERNAME_KEY, username.value)
    else localStorage.removeItem(USERNAME_KEY)
  }

  async function login(payload: LoginPayload) {
    const data = await api.auth.login(payload)
    token.value = data.accessToken
    refreshToken.value = data.refreshToken
    user.value = data.userInfo
    username.value = payload.username
    persist()
    return data
  }

  async function register(payload: RegisterPayload) {
    await api.auth.register(payload)
    return login({ username: payload.username, password: payload.password })
  }

  async function fetchProfile() {
    const data = await api.auth.me()
    if (data) {
      user.value = data
      persist()
    }
    return data
  }

  async function refresh() {
    if (!refreshToken.value) throw new Error('缺少刷新令牌')
    const data = await api.auth.refresh(refreshToken.value)
    token.value = data.accessToken
    refreshToken.value = data.refreshToken
    persist()
    return data
  }

  async function logout(remote = true) {
    if (remote && token.value) {
      try {
        await api.auth.logout()
      } catch {
        // 忽略退出接口异常，本地状态仍需清理
      }
    }
    clear()
  }

  function setUser(next: UserInfo | null) {
    user.value = next
    persist()
  }

  function clear() {
    token.value = ''
    refreshToken.value = ''
    user.value = null
    username.value = ''
    persist()
  }

  return {
    token,
    refreshToken,
    user,
    username,
    isAuthed,
    displayName,
    avatar,
    userId,
    login,
    register,
    fetchProfile,
    refresh,
    logout,
    setUser,
    clear,
  }
})
