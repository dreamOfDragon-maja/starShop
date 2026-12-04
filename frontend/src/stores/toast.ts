import { defineStore } from 'pinia'
import { ref } from 'vue'

export type ToastType = 'success' | 'error' | 'info'

export interface ToastItem {
  id: number
  message: string
  type: ToastType
}

let seed = 0
const timers = new Map<number, number>()

export const useToastStore = defineStore('toast', () => {
  const items = ref<ToastItem[]>([])

  function dismiss(id: number) {
    const timer = timers.get(id)
    if (timer) {
      window.clearTimeout(timer)
      timers.delete(id)
    }
    items.value = items.value.filter((item) => item.id !== id)
  }

  function push(message: string, type: ToastType = 'info', duration = 3200) {
    const id = ++seed
    items.value.push({ id, message, type })
    if (items.value.length > 4) {
      const first = items.value[0]
      if (first) dismiss(first.id)
    }
    const timer = window.setTimeout(() => dismiss(id), duration)
    timers.set(id, timer)
    return id
  }

  const success = (message: string, duration?: number) => push(message, 'success', duration)
  const error = (message: string, duration?: number) => push(message, 'error', duration)
  const info = (message: string, duration?: number) => push(message, 'info', duration)

  return { items, push, success, error, info, dismiss }
})
