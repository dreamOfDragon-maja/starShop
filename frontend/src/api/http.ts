import axios, { type AxiosRequestConfig } from 'axios'
import type { ApiResult } from './types'

export class ApiError extends Error {
  code?: number
  status?: number

  constructor(message: string, code?: number, status?: number) {
    super(message)
    this.name = 'ApiError'
    this.code = code
    this.status = status
  }
}

function friendlyMessage(message: string): string {
  if (message.includes('用户不存在')) return '用户不存在，请检查用户名'
  if (message.includes('密码错误')) return '密码错误，请重新输入'
  if (message.includes('账号不存在')) return '账号不存在，请检查用户名'
  return message
}

export const TOKEN_KEY = 'starshop_token'
export const REFRESH_KEY = 'starshop_refresh_token'
export const USER_ID_KEY = 'starshop_user_id'

function withBearer(token: string): string {
  return token.startsWith('Bearer ') ? token : `Bearer ${token}`
}

let refreshPromise: Promise<string | null> | null = null

async function refreshAccessToken(): Promise<string | null> {
  const refreshToken = localStorage.getItem(REFRESH_KEY)
  if (!refreshToken) return null

  if (!refreshPromise) {
    refreshPromise = (async () => {
      try {
        const baseURL = import.meta.env.VITE_API_BASE || '/api'
        const response = await axios.post(`${baseURL}/user/refresh/token`, null, {
          params: { refreshToken },
        })
        const body = response.data as ApiResult<{ accessToken?: string; refreshToken?: string }>
        if (body?.success && body.data?.accessToken) {
          localStorage.setItem(TOKEN_KEY, body.data.accessToken)
          if (body.data.refreshToken) {
            localStorage.setItem(REFRESH_KEY, body.data.refreshToken)
          }
          return body.data.accessToken
        }
        return null
      } catch {
        return null
      } finally {
        refreshPromise = null
      }
    })()
  }

  return refreshPromise
}

export const http = axios.create({
  baseURL: import.meta.env.VITE_API_BASE || '/api',
  timeout: 15000,
})

http.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY)
  if (token) {
    config.headers.Authorization = withBearer(token)
  }
  const userId = localStorage.getItem(USER_ID_KEY)
  if (userId) {
    config.headers['X-User-Id'] = userId
  }
  return config
})

http.interceptors.response.use(
  (response) => {
    const body = response.data as ApiResult
    if (body && typeof body === 'object' && 'success' in body) {
      if (!body.success) {
        throw new ApiError(
          friendlyMessage(body.msg || '请求失败，请稍后重试'),
          body.code,
          response.status,
        )
      }
      return body.data as never
    }
    return response.data
  },
  async (error) => {
    const status = error.response?.status as number | undefined
    const body = error.response?.data as ApiResult | undefined
    const original = error.config as (AxiosRequestConfig & { _retry?: boolean }) | undefined
    let message = body?.msg || '网络异常，请稍后重试'

    if (
      status === 401 &&
      original &&
      !original._retry &&
      !String(original.url || '').includes('/user/refresh/token')
    ) {
      original._retry = true
      const nextToken = await refreshAccessToken()
      if (nextToken) {
        original.headers = original.headers || {}
        original.headers.Authorization = withBearer(nextToken)
        return http(original) as never
      }
    }

    if (status === 401) {
      message = body?.msg || '登录已过期，请重新登录'
      window.dispatchEvent(new CustomEvent('starshop:unauthorized'))
    } else if (status === 403) {
      message = body?.msg || '没有权限执行此操作'
    } else if (status === 404) {
      message = '请求的资源不存在'
    } else if (status && status >= 500) {
      message = body?.msg || '服务器开小差了，请稍后重试'
    } else if (error.code === 'ECONNABORTED') {
      message = '请求超时，请检查网络'
    }

    return Promise.reject(new ApiError(friendlyMessage(message), body?.code, status))
  },
)

export function get<T>(url: string, params?: Record<string, unknown>, config?: AxiosRequestConfig): Promise<T> {
  return http.get(url, { params, ...config }) as unknown as Promise<T>
}

export function post<T>(url: string, data?: unknown, params?: Record<string, unknown>): Promise<T> {
  return http.post(url, data, { params }) as unknown as Promise<T>
}

export function put<T>(url: string, data?: unknown, params?: Record<string, unknown>): Promise<T> {
  return http.put(url, data, { params }) as unknown as Promise<T>
}

export function del<T>(url: string, params?: Record<string, unknown>): Promise<T> {
  return http.delete(url, { params }) as unknown as Promise<T>
}
