import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import type { OrderItem } from '@/api/types'

const STORAGE_KEY = 'starshop_checkout'

interface StoredCheckout {
  items: OrderItem[]
  source: 'cart' | 'direct'
}

function readStored(): StoredCheckout | null {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    const data = JSON.parse(raw) as StoredCheckout
    if (!Array.isArray(data.items) || data.items.length === 0) return null
    return data
  } catch {
    return null
  }
}

export const useCheckoutStore = defineStore('checkout', () => {
  const stored = readStored()
  const items = ref<OrderItem[]>(stored?.items || [])
  const source = ref<'cart' | 'direct'>(stored?.source || 'cart')

  const goodsTotal = computed(() =>
    items.value.reduce((sum, item) => sum + Number(item.price || 0) * item.quantity, 0),
  )
  const quantity = computed(() => items.value.reduce((sum, item) => sum + item.quantity, 0))
  const isEmpty = computed(() => items.value.length === 0)

  function persist() {
    if (items.value.length) {
      sessionStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ items: items.value, source: source.value }),
      )
    } else {
      sessionStorage.removeItem(STORAGE_KEY)
    }
  }

  function setItems(next: OrderItem[], nextSource: 'cart' | 'direct' = 'cart') {
    items.value = next
    source.value = nextSource
    persist()
  }

  function reset() {
    items.value = []
    source.value = 'cart'
    sessionStorage.removeItem(STORAGE_KEY)
  }

  return { items, source, goodsTotal, quantity, isEmpty, setItems, reset }
})
