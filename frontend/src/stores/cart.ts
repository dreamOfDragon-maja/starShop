import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import { api } from '@/api'
import type { CartItem, CartUpdateItem } from '@/api/types'
import { useAuthStore } from './auth'

export const useCartStore = defineStore('cart', () => {
  const items = ref<CartItem[]>([])
  const loading = ref(false)
  const loaded = ref(false)

  const count = computed(() => items.value.reduce((sum, item) => sum + (item.quantity || 0), 0))
  const total = computed(() =>
    items.value.reduce((sum, item) => sum + Number(item.price || 0) * (item.quantity || 0), 0),
  )

  async function fetch() {
    const auth = useAuthStore()
    if (!auth.isAuthed) {
      items.value = []
      loaded.value = false
      return []
    }
    loading.value = true
    try {
      const data = await api.cart.list()
      items.value = data || []
      loaded.value = true
      return items.value
    } catch {
      items.value = []
      return []
    } finally {
      loading.value = false
    }
  }

  async function ensureLoaded() {
    if (loaded.value) return
    await fetch()
  }

  async function add(productId: string, specId: string, quantity = 1) {
    await api.cart.add({ productId, specId, quantity })
    await fetch()
  }

  function setQuantity(productId: string, specId: string, quantity: number) {
    const item = items.value.find(
      (entry) => entry.productId === productId && entry.specId === specId,
    )
    if (item) item.quantity = quantity
  }

  function snapshot(): CartUpdateItem[] {
    return items.value.map((item) => ({
      productId: item.productId,
      specId: item.specId,
      quantity: item.quantity,
    }))
  }

  async function sync() {
    if (!items.value.length) return
    await api.cart.update(snapshot())
  }

  async function remove(productId: string, specId: string) {
    await api.cart.remove(productId, specId)
    items.value = items.value.filter(
      (item) => !(item.productId === productId && item.specId === specId),
    )
  }

  async function removeMany(entries: { productId: string; specId: string }[]) {
    if (!entries.length) return
    const productIds = entries.map((entry) => entry.productId).join(',')
    const specIds = entries.map((entry) => entry.specId).join(',')
    await api.cart.remove(productIds, specIds)
    items.value = items.value.filter(
      (item) =>
        !entries.some(
          (entry) => entry.productId === item.productId && entry.specId === item.specId,
        ),
    )
  }

  async function clear() {
    await api.cart.clear()
    items.value = []
  }

  function reset() {
    items.value = []
    loaded.value = false
  }

  return {
    items,
    loading,
    loaded,
    count,
    total,
    fetch,
    ensureLoaded,
    add,
    setQuantity,
    sync,
    remove,
    removeMany,
    clear,
    reset,
  }
})
