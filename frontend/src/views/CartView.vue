<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import type { CartItem } from '@/api/types'
import { useCartStore } from '@/stores/cart'
import { useCheckoutStore } from '@/stores/checkout'
import { useToastStore } from '@/stores/toast'
import { formatPrice, toNumber } from '@/utils/format'
import { handleImageError, resolveImage } from '@/utils/image'
import AppIcon from '@/components/common/AppIcon.vue'
import AppModal from '@/components/common/AppModal.vue'
import EmptyState from '@/components/common/EmptyState.vue'
import QuantityStepper from '@/components/common/QuantityStepper.vue'

const router = useRouter()
const cart = useCartStore()
const checkoutStore = useCheckoutStore()
const toast = useToastStore()

const loading = ref(true)
const selected = ref<Record<string, boolean>>({})
const confirmState = ref<{
  title: string
  description: string
  actionLabel: string
  run: () => Promise<void>
} | null>(null)
const confirmLoading = ref(false)

let syncTimer: number | undefined

function itemKey(item: CartItem) {
  return `${item.productId}:${item.specId}`
}

watch(
  () => cart.items,
  (items) => {
    const next: Record<string, boolean> = {}
    for (const item of items) {
      const key = itemKey(item)
      next[key] = selected.value[key] ?? true
    }
    selected.value = next
  },
  { deep: true, immediate: true },
)

const selectedItems = computed(() => cart.items.filter((item) => selected.value[itemKey(item)]))
const allSelected = computed(
  () => cart.items.length > 0 && selectedItems.value.length === cart.items.length,
)
const selectedQuantity = computed(() =>
  selectedItems.value.reduce((sum, item) => sum + item.quantity, 0),
)
const selectedTotal = computed(() =>
  selectedItems.value.reduce((sum, item) => sum + toNumber(item.price) * item.quantity, 0),
)

function toggleItem(item: CartItem) {
  const key = itemKey(item)
  selected.value = { ...selected.value, [key]: !selected.value[key] }
}

function toggleAll() {
  const next = !allSelected.value
  const map: Record<string, boolean> = {}
  for (const item of cart.items) map[itemKey(item)] = next
  selected.value = map
}

function scheduleSync() {
  if (syncTimer) window.clearTimeout(syncTimer)
  syncTimer = window.setTimeout(async () => {
    try {
      await cart.sync()
    } catch (error) {
      toast.error((error as Error).message || '购物袋更新失败')
      await cart.fetch()
    }
  }, 500)
}

function changeQuantity(item: CartItem, value: number) {
  cart.setQuantity(item.productId, item.specId, value)
  scheduleSync()
}

function askRemove(item: CartItem) {
  confirmState.value = {
    title: '移出购物袋',
    description: `确定要将「${item.productName}」移出购物袋吗？`,
    actionLabel: '移出',
    run: async () => {
      await cart.remove(item.productId, item.specId)
      toast.success('已移出购物袋')
    },
  }
}

function askClear() {
  confirmState.value = {
    title: '清空购物袋',
    description: '确定要清空购物袋中的全部商品吗？此操作不可撤销。',
    actionLabel: '清空',
    run: async () => {
      await cart.clear()
      toast.success('购物袋已清空')
    },
  }
}

async function runConfirm() {
  if (!confirmState.value) return
  confirmLoading.value = true
  try {
    await confirmState.value.run()
    confirmState.value = null
  } catch (error) {
    toast.error((error as Error).message || '操作失败')
  } finally {
    confirmLoading.value = false
  }
}

function checkout() {
  if (!selectedItems.value.length) {
    toast.info('请先选择要结算的商品')
    return
  }
  checkoutStore.setItems(
    selectedItems.value.map((item) => ({
      productId: item.productId,
      specId: item.specId,
      quantity: item.quantity,
      price: String(item.price),
      productName: item.productName,
      productImage: item.productImage,
      specText: item.specText,
    })),
    'cart',
  )
  router.push('/checkout')
}

onMounted(async () => {
  await cart.fetch()
  loading.value = false
})

onBeforeUnmount(() => {
  if (syncTimer) {
    window.clearTimeout(syncTimer)
    cart.sync().catch(() => undefined)
  }
})
</script>

<template>
  <div class="cart-page">
    <header class="cart-head">
      <div class="container">
        <p class="eyebrow">
          <span class="cart-head__index">STAR SHOP</span>
          YOUR BAG
        </p>
        <div class="cart-head__row">
          <h1 class="cart-head__title serif">购物袋</h1>
          <p v-if="cart.items.length" class="cart-head__meta">
            {{ cart.items.length }} 种商品 · 共 {{ cart.count }} 件
          </p>
        </div>
      </div>
    </header>

    <div class="container">
      <div v-if="loading" class="cart-loading">
        <div v-for="index in 3" :key="index" class="cart-loading__row">
          <div class="skeleton" style="width: 104px; height: 130px" />
          <div class="cart-loading__info">
            <div class="skeleton" style="height: 16px; width: 36%" />
            <div class="skeleton" style="height: 12px; width: 24%; margin-top: 12px" />
            <div class="skeleton" style="height: 12px; width: 18%; margin-top: 28px" />
          </div>
        </div>
      </div>

      <EmptyState
        v-else-if="!cart.items.length"
        title="购物袋还是空的"
        description="去商店逛逛，把喜欢的好物带回家。"
        action-label="浏览全部商品"
        @action="router.push('/shop')"
      />

      <div v-else class="cart-layout">
        <section class="cart-list" aria-label="购物袋商品">
          <div class="cart-toolbar">
            <label class="checkbox cart-toolbar__check">
              <input type="checkbox" :checked="allSelected" @change="toggleAll" />
              <span class="checkbox__box">
                <AppIcon name="check" :size="11" :stroke-width="2" />
              </span>
              <span>全选</span>
            </label>
            <div class="cart-toolbar__right">
              <span class="cart-toolbar__selected">已选 {{ selectedItems.length }} 种</span>
              <button class="cart-toolbar__clear" @click="askClear">清空购物袋</button>
            </div>
          </div>

          <article v-for="item in cart.items" :key="itemKey(item)" class="cart-item">
            <label class="checkbox cart-item__check">
              <input
                type="checkbox"
                :checked="selected[itemKey(item)]"
                @change="toggleItem(item)"
              />
              <span class="checkbox__box">
                <AppIcon name="check" :size="11" :stroke-width="2" />
              </span>
              <span class="sr-only">选择 {{ item.productName }}</span>
            </label>

            <RouterLink :to="`/product/${item.productId}`" class="cart-item__media">
              <img
                :src="resolveImage(item.productImage)"
                :alt="item.productName"
                loading="lazy"
                @error="handleImageError"
              />
            </RouterLink>

            <div class="cart-item__info">
              <div class="cart-item__top">
                <RouterLink :to="`/product/${item.productId}`" class="cart-item__name serif">
                  {{ item.productName }}
                </RouterLink>
                <button
                  class="cart-item__remove"
                  aria-label="移出购物袋"
                  @click="askRemove(item)"
                >
                  <AppIcon name="close" :size="15" />
                </button>
              </div>
              <p class="cart-item__spec">{{ item.specText }}</p>
              <p class="cart-item__stock">
                <template v-if="item.stock > 0">现货 · 库存 {{ item.stock }} 件</template>
                <template v-else>暂时缺货</template>
              </p>

              <div class="cart-item__bottom">
                <QuantityStepper
                  :model-value="item.quantity"
                  :min="1"
                  :max="Math.max(item.stock || 1, 1)"
                  size="sm"
                  @update:model-value="changeQuantity(item, $event)"
                />
                <div class="cart-item__price">
                  <span>{{ formatPrice(toNumber(item.price) * item.quantity) }}</span>
                  <small>单价 {{ formatPrice(item.price) }}</small>
                </div>
              </div>
            </div>
          </article>

          <RouterLink to="/shop" class="cart-continue">
            <AppIcon name="arrow-left" :size="15" />
            继续挑选
          </RouterLink>
        </section>

        <aside class="summary" aria-label="订单小计">
          <p class="eyebrow">ORDER SUMMARY</p>
          <h2 class="summary__title serif">订单小计</h2>

          <dl class="summary__rows">
            <div>
              <dt>商品件数</dt>
              <dd>{{ selectedQuantity }} 件</dd>
            </div>
            <div>
              <dt>商品小计</dt>
              <dd>{{ formatPrice(selectedTotal) }}</dd>
            </div>
            <div>
              <dt>运费</dt>
              <dd class="summary__muted">结算时计算</dd>
            </div>
            <div>
              <dt>优惠券</dt>
              <dd class="summary__muted">结算时选择</dd>
            </div>
          </dl>

          <div class="summary__total">
            <span>合计</span>
            <strong>{{ formatPrice(selectedTotal) }}</strong>
          </div>

          <button class="btn btn--primary btn--block" :disabled="!selectedItems.length" @click="checkout">
            去结算
            <AppIcon name="arrow-right" :size="16" />
          </button>

          <p class="summary__note">
            运费与优惠券将在结算页确认。提交订单前，请核对收货地址与商品信息。
          </p>

          <div class="summary__services">
            <span>认真甄选</span>
            <span>可回收包装</span>
            <span>发货前逐件检查</span>
          </div>
        </aside>
      </div>
    </div>

    <AppModal
      :open="Boolean(confirmState)"
      :title="confirmState?.title"
      size="sm"
      @close="confirmState = null"
    >
      <p class="confirm-text">{{ confirmState?.description }}</p>
      <template #footer>
        <button class="btn btn--text" @click="confirmState = null">取消</button>
        <button class="btn btn--sm" :disabled="confirmLoading" @click="runConfirm">
          {{ confirmLoading ? '处理中…' : confirmState?.actionLabel }}
        </button>
      </template>
    </AppModal>
  </div>
</template>

<style scoped>
.cart-page {
  padding-bottom: clamp(48px, 7vw, 100px);
}

.cart-head {
  padding: clamp(44px, 6vw, 82px) 0 clamp(28px, 4vw, 50px);
}

.cart-head__index {
  margin-right: 14px;
  color: var(--accent);
}

.cart-head__row {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 24px;
  margin-top: 14px;
}

.cart-head__title {
  font-size: clamp(44px, 7vw, 84px);
  line-height: 1;
  letter-spacing: -0.03em;
}

.cart-head__meta {
  padding-bottom: 6px;
  color: var(--muted);
  font-size: 11px;
  letter-spacing: 0.08em;
}

.cart-layout {
  display: grid;
  grid-template-columns: minmax(0, 1.55fr) minmax(300px, 0.55fr);
  gap: clamp(32px, 5vw, 80px);
  align-items: start;
}

.cart-list {
  min-width: 0;
}

.cart-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 20px;
  padding-bottom: 14px;
  border-bottom: 1px solid var(--line);
}

.cart-toolbar__check {
  font-size: 11px;
  letter-spacing: 0.08em;
}

.cart-toolbar__right {
  display: flex;
  align-items: center;
  gap: 22px;
}

.cart-toolbar__selected {
  color: var(--muted);
  font-size: 10.5px;
  letter-spacing: 0.06em;
}

.cart-toolbar__clear {
  color: var(--muted);
  font-size: 10.5px;
  letter-spacing: 0.06em;
  text-decoration: underline;
  text-underline-offset: 4px;
  transition: color 0.25s var(--ease);
}

.cart-toolbar__clear:hover {
  color: var(--danger);
}

.cart-item {
  display: grid;
  grid-template-columns: 20px 104px minmax(0, 1fr);
  gap: 20px;
  padding: 26px 0;
  border-bottom: 1px solid var(--line);
}

.cart-item__check {
  align-self: center;
}

.cart-item__media {
  width: 104px;
  aspect-ratio: 4 / 5;
  overflow: hidden;
  background: var(--paper-deep);
}

.cart-item__media img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: transform 0.6s var(--ease);
}

.cart-item__media:hover img {
  transform: scale(1.04);
}

.cart-item__info {
  display: flex;
  flex-direction: column;
  min-width: 0;
  padding: 2px 0;
}

.cart-item__top {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
}

.cart-item__name {
  font-size: clamp(19px, 2vw, 24px);
  line-height: 1.25;
  transition: color 0.25s var(--ease);
}

.cart-item__name:hover {
  color: var(--accent);
}

.cart-item__remove {
  flex: 0 0 auto;
  color: var(--muted-light);
  transition: color 0.25s var(--ease);
}

.cart-item__remove:hover {
  color: var(--danger);
}

.cart-item__spec {
  margin-top: 6px;
  color: var(--muted);
  font-size: 11px;
  letter-spacing: 0.04em;
}

.cart-item__stock {
  margin-top: 6px;
  color: var(--muted-light);
  font-size: 9.5px;
  letter-spacing: 0.04em;
}

.cart-item__bottom {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 16px;
  margin-top: auto;
  padding-top: 18px;
}

.cart-item__price {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 2px;
}

.cart-item__price span {
  font-family: var(--font-serif);
  font-size: 18px;
}

.cart-item__price small {
  color: var(--muted-light);
  font-size: 9.5px;
}

.cart-continue {
  display: inline-flex;
  align-items: center;
  gap: 9px;
  margin-top: 24px;
  color: var(--muted);
  font-size: 10.5px;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  transition: color 0.25s var(--ease);
}

.cart-continue:hover {
  color: var(--ink);
}

.summary {
  position: sticky;
  top: calc(var(--header-h) + 28px);
  padding: 26px;
  border: 1px solid var(--line);
  background: var(--paper-soft);
}

.summary__title {
  margin-top: 10px;
  font-size: 30px;
  line-height: 1.15;
}

.summary__rows {
  margin: 24px 0;
  padding: 18px 0;
  border-top: 1px solid var(--line);
  border-bottom: 1px solid var(--line);
}

.summary__rows > div {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 5px 0;
  font-size: 12px;
}

.summary__rows dt {
  color: var(--muted);
}

.summary__rows dd {
  margin: 0;
  color: var(--ink-soft);
}

.summary__muted {
  color: var(--muted-light) !important;
  font-size: 11px;
}

.summary__total {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 22px;
}

.summary__total span {
  font-size: 11px;
  letter-spacing: 0.12em;
  text-transform: uppercase;
}

.summary__total strong {
  font-family: var(--font-serif);
  font-size: 30px;
  font-weight: 400;
}

.summary__note {
  margin-top: 16px;
  color: var(--muted);
  font-size: 10.5px;
  line-height: 1.7;
}

.summary__services {
  display: flex;
  flex-wrap: wrap;
  gap: 8px 16px;
  margin-top: 22px;
  padding-top: 16px;
  border-top: 1px solid var(--line);
  color: var(--muted-light);
  font-size: 9px;
  letter-spacing: 0.06em;
}

.cart-loading__row {
  display: flex;
  gap: 20px;
  padding: 26px 0;
  border-bottom: 1px solid var(--line);
}

.cart-loading__info {
  flex: 1;
}

.confirm-text {
  color: var(--muted);
  font-size: 13.5px;
  line-height: 1.8;
}

@media (max-width: 980px) {
  .cart-layout {
    grid-template-columns: 1fr;
  }

  .summary {
    position: static;
  }
}

@media (max-width: 600px) {
  .cart-head__row {
    align-items: flex-start;
    flex-direction: column;
    gap: 10px;
  }

  .cart-item {
    grid-template-columns: 20px 84px minmax(0, 1fr);
    gap: 12px;
  }

  .cart-item__media {
    width: 84px;
  }

  .cart-item__bottom {
    align-items: flex-start;
    flex-direction: column;
    gap: 12px;
  }

  .cart-item__price {
    align-items: flex-start;
  }

  .cart-toolbar__right {
    gap: 14px;
  }

  .cart-toolbar__selected {
    display: none;
  }
}
</style>
