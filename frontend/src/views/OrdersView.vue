<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { api } from '@/api'
import type { OrderWithItem } from '@/api/types'
import { useToastStore } from '@/stores/toast'
import {
  formatDate,
  formatPrice,
  orderStatusLabel,
  orderStatusTone,
  toNumber,
} from '@/utils/format'
import { handleImageError, resolveImage } from '@/utils/image'
import AppIcon from '@/components/common/AppIcon.vue'
import AppModal from '@/components/common/AppModal.vue'
import EmptyState from '@/components/common/EmptyState.vue'

const route = useRoute()
const router = useRouter()
const toast = useToastStore()

const tabs = [
  { key: 'allPage', label: '全部' },
  { key: 'pendingPayPage', label: '待付款' },
  { key: 'packagingPage', label: '待发货' },
  { key: 'pendingReceiptPage', label: '待收货' },
  { key: 'pendingEvalPage', label: '待评价' },
]

const activeTab = computed(() => {
  const tab = String(route.query.tab || '')
  return tabs.some((item) => item.key === tab) ? tab : 'allPage'
})

const orders = ref<OrderWithItem[]>([])
const loading = ref(true)
const searchInput = ref('')
const searchKeyword = ref('')
const searchMode = ref(false)
const confirmState = ref<{
  title: string
  description: string
  actionLabel: string
  run: () => Promise<void>
} | null>(null)
const confirmLoading = ref(false)

const currentTabLabel = computed(
  () => tabs.find((item) => item.key === activeTab.value)?.label || '全部',
)
const pendingCount = computed(
  () => orders.value.filter((order) => order.status === 'pendingPayment').length,
)

function switchTab(key: string) {
  searchMode.value = false
  searchKeyword.value = ''
  router.replace({ path: '/orders', query: key === 'allPage' ? {} : { tab: key } })
}

async function loadOrders() {
  loading.value = true
  try {
    const data = await api.order.pageList(activeTab.value)
    orders.value = data || []
  } catch (error) {
    toast.error((error as Error).message || '订单加载失败')
    orders.value = []
  } finally {
    loading.value = false
  }
}

async function searchOrders() {
  const keyword = searchInput.value.trim()
  if (!keyword) {
    clearSearch()
    return
  }
  loading.value = true
  searchMode.value = true
  searchKeyword.value = keyword
  try {
    const data = await api.order.search(keyword)
    orders.value = data || []
  } catch (error) {
    toast.error((error as Error).message || '搜索失败')
    orders.value = []
  } finally {
    loading.value = false
  }
}

function clearSearch() {
  searchMode.value = false
  searchKeyword.value = ''
  searchInput.value = ''
  loadOrders()
}

function askCancel(order: OrderWithItem) {
  confirmState.value = {
    title: '取消订单',
    description: '取消后订单将关闭，且无法恢复。确定要取消这笔订单吗？',
    actionLabel: '确认取消',
    run: async () => {
      await api.order.cancel(order.orderNo, '用户取消')
      toast.success('订单已取消')
      await reload()
    },
  }
}

function askReceipt(order: OrderWithItem) {
  confirmState.value = {
    title: '确认收货',
    description: '请确认已经收到这笔订单的商品，且没有破损或遗漏。',
    actionLabel: '确认收货',
    run: async () => {
      await api.order.confirmReceipt(order.orderNo)
      toast.success('已确认收货')
      await reload()
    },
  }
}

function askDelete(order: OrderWithItem) {
  confirmState.value = {
    title: '删除订单',
    description: '删除后这笔订单将不再出现在你的订单列表中。确定要删除吗？',
    actionLabel: '删除',
    run: async () => {
      await api.order.remove(order.orderNo)
      toast.success('订单已删除')
      await reload()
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

async function reload() {
  if (searchMode.value && searchKeyword.value) {
    const data = await api.order.search(searchKeyword.value)
    orders.value = data || []
  } else {
    await loadOrders()
  }
}

function viewLogistics(order: OrderWithItem) {
  router.push({ path: `/orders/${order.orderNo}`, hash: '#logistics' })
}

onMounted(loadOrders)
</script>

<template>
  <div class="orders">
    <header class="orders__head">
      <div class="container">
        <p class="eyebrow">
          <span class="orders__head-index">STAR SHOP</span>
          MY ORDERS
        </p>
        <div class="orders__head-row">
          <h1 class="orders__title serif">我的订单</h1>
          <p v-if="pendingCount" class="orders__pending">
            {{ pendingCount }} 笔订单待支付
          </p>
        </div>
      </div>
    </header>

    <div class="container">
      <div class="orders__toolbar">
        <div class="orders__tabs" role="tablist" aria-label="订单状态">
          <button
            v-for="tab in tabs"
            :key="tab.key"
            class="orders__tab"
            :class="{ 'is-active': !searchMode && activeTab === tab.key }"
            role="tab"
            :aria-selected="!searchMode && activeTab === tab.key"
            @click="switchTab(tab.key)"
          >
            {{ tab.label }}
          </button>
        </div>

        <form class="orders__search" @submit.prevent="searchOrders">
          <AppIcon name="search" :size="16" />
          <input
            v-model="searchInput"
            type="search"
            placeholder="订单号 / 物流单号 / 商品名称"
            aria-label="搜索订单"
          />
          <button type="submit" class="orders__search-btn">搜索</button>
        </form>
      </div>

      <div v-if="searchMode" class="orders__search-meta">
        <p>
          「<strong>{{ searchKeyword }}</strong>」的搜索结果 · {{ orders.length }} 笔
        </p>
        <button @click="clearSearch">清除搜索</button>
      </div>

      <div v-if="loading" class="orders__loading">
        <div v-for="index in 3" :key="index" class="order-skeleton">
          <div class="skeleton" style="height: 13px; width: 28%" />
          <div class="order-skeleton__body">
            <div class="skeleton" style="width: 74px; height: 92px" />
            <div style="flex: 1">
              <div class="skeleton" style="height: 14px; width: 38%" />
              <div class="skeleton" style="height: 11px; width: 24%; margin-top: 10px" />
            </div>
          </div>
        </div>
      </div>

      <EmptyState
        v-else-if="!orders.length"
        :title="searchMode ? '没有找到相关订单' : `${currentTabLabel}订单还是空的`"
        :description="
          searchMode
            ? '换一个订单号、物流单号或商品名称再试试。'
            : '去商店看看，也许会遇到想带回家的好物。'
        "
        action-label="浏览全部商品"
        @action="router.push('/shop')"
      />

      <div v-else class="orders__list">
        <article v-for="order in orders" :key="order.orderNo" class="order-card">
          <header class="order-card__head">
            <div class="order-card__meta">
              <div>
                <span class="order-card__label">订单编号</span>
                <span>{{ order.orderNo }}</span>
              </div>
              <div>
                <span class="order-card__label">下单时间</span>
                <span>{{ formatDate(order.createTime) }}</span>
              </div>
            </div>
            <span class="order-card__status" :class="`is-${orderStatusTone(order.status)}`">
              {{ orderStatusLabel(order.status) }}
            </span>
          </header>

          <div class="order-card__body">
            <RouterLink
              v-for="item in order.orderItems"
              :key="`${item.productId}-${item.specId}`"
              :to="`/product/${item.productId}`"
              class="order-item"
            >
              <div class="order-item__media">
                <img
                  :src="resolveImage(item.productImage)"
                  :alt="item.productName"
                  loading="lazy"
                  @error="handleImageError"
                />
              </div>
              <div class="order-item__info">
                <p class="order-item__name serif">{{ item.productName }}</p>
                <p class="order-item__spec">{{ item.specText }}</p>
              </div>
              <div class="order-item__nums">
                <span>{{ formatPrice(item.price) }}</span>
                <small>× {{ item.quantity }}</small>
              </div>
            </RouterLink>
          </div>

          <footer class="order-card__foot">
            <RouterLink :to="`/orders/${order.orderNo}`" class="order-card__detail">
              查看详情
              <AppIcon name="arrow-right" :size="14" />
            </RouterLink>

            <div class="order-card__total">
              <span>共 {{ order.orderItems?.reduce((sum, item) => sum + item.quantity, 0) || 0 }} 件</span>
              <span class="order-card__amount">
                实付 <strong>{{ formatPrice(order.totalAmount) }}</strong>
              </span>
            </div>

            <div class="order-card__actions">
              <template v-if="order.status === 'pendingPayment'">
                <button class="btn btn--text" @click="askCancel(order)">取消订单</button>
                <RouterLink :to="`/payment/${order.orderNo}`" class="btn btn--primary btn--sm">
                  去支付
                </RouterLink>
              </template>
              <template v-else-if="order.status === 'pendingReceipt'">
                <button class="btn btn--text" @click="viewLogistics(order)">查看物流</button>
                <button class="btn btn--sm" @click="askReceipt(order)">确认收货</button>
              </template>
              <template v-else-if="order.status === 'pendingShipment'">
                <span class="order-card__hint">正在为你准备打包</span>
              </template>
              <template v-else-if="['completed', 'evaluated', 'reviewed', 'cancelled'].includes(order.status)">
                <button class="btn btn--text" @click="askDelete(order)">删除订单</button>
              </template>
            </div>
          </footer>
        </article>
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
.orders {
  padding-bottom: clamp(48px, 7vw, 100px);
}

.orders__head {
  padding: clamp(44px, 6vw, 82px) 0 clamp(26px, 4vw, 44px);
}

.orders__head-index {
  margin-right: 14px;
  color: var(--accent);
}

.orders__head-row {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 24px;
  margin-top: 14px;
}

.orders__title {
  font-size: clamp(44px, 7vw, 84px);
  line-height: 1;
  letter-spacing: -0.03em;
}

.orders__pending {
  padding-bottom: 8px;
  color: var(--accent);
  font-size: 11px;
  letter-spacing: 0.08em;
}

.orders__toolbar {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 26px;
  padding-bottom: 14px;
  border-bottom: 1px solid var(--line);
}

.orders__tabs {
  display: flex;
  align-items: center;
  gap: clamp(18px, 3vw, 36px);
}

.orders__tab {
  position: relative;
  padding-bottom: 8px;
  color: var(--muted);
  font-size: 11px;
  letter-spacing: 0.1em;
  white-space: nowrap;
  transition: color 0.25s var(--ease);
}

.orders__tab.is-active {
  color: var(--ink);
}

.orders__tab.is-active::after {
  content: "";
  position: absolute;
  left: 0;
  right: 0;
  bottom: -15px;
  height: 1px;
  background: var(--ink);
}

.orders__search {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 280px;
  padding-bottom: 6px;
  border-bottom: 1px solid var(--line-strong);
  color: var(--muted);
}

.orders__search input {
  flex: 1;
  min-width: 0;
  border: 0;
  background: transparent;
  font-size: 11.5px;
  outline: none;
}

.orders__search input::placeholder {
  color: var(--muted-light);
}

.orders__search-btn {
  color: var(--ink-soft);
  font-size: 10px;
  letter-spacing: 0.1em;
  white-space: nowrap;
}

.orders__search-btn:hover {
  color: var(--accent);
}

.orders__search-meta {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 20px;
  padding: 14px 0;
  border-bottom: 1px solid var(--line);
  color: var(--muted);
  font-size: 11px;
}

.orders__search-meta strong {
  color: var(--ink);
  font-weight: 400;
}

.orders__search-meta button {
  color: var(--muted);
  text-decoration: underline;
  text-underline-offset: 4px;
}

.orders__search-meta button:hover {
  color: var(--ink);
}

.orders__list {
  display: flex;
  flex-direction: column;
  gap: 18px;
  padding-top: 24px;
}

.order-card {
  border: 1px solid var(--line);
  background: var(--paper-soft);
  transition: border-color 0.3s var(--ease);
}

.order-card:hover {
  border-color: var(--line-strong);
}

.order-card__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 20px;
  padding: 15px 20px;
  border-bottom: 1px solid var(--line);
}

.order-card__meta {
  display: flex;
  flex-wrap: wrap;
  gap: 10px 32px;
  color: var(--ink-soft);
  font-size: 10.5px;
}

.order-card__label {
  margin-right: 8px;
  color: var(--muted-light);
  letter-spacing: 0.08em;
}

.order-card__status {
  flex: 0 0 auto;
  font-size: 11px;
  letter-spacing: 0.08em;
}

.order-card__status.is-wait {
  color: var(--accent);
}

.order-card__status.is-progress {
  color: var(--ink);
}

.order-card__status.is-done {
  color: var(--success);
}

.order-card__status.is-closed {
  color: var(--muted-light);
}

.order-card__body {
  padding: 4px 20px;
}

.order-item {
  display: grid;
  grid-template-columns: 64px minmax(0, 1fr) auto;
  gap: 16px;
  align-items: center;
  padding: 14px 0;
  border-bottom: 1px solid var(--line);
}

.order-item:last-child {
  border-bottom: 0;
}

.order-item__media {
  width: 64px;
  aspect-ratio: 4 / 5;
  overflow: hidden;
  background: var(--paper-deep);
}

.order-item__media img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: transform 0.5s var(--ease);
}

.order-item:hover .order-item__media img {
  transform: scale(1.04);
}

.order-item__name {
  font-size: 16px;
  line-height: 1.3;
  transition: color 0.25s var(--ease);
}

.order-item:hover .order-item__name {
  color: var(--accent);
}

.order-item__spec {
  margin-top: 4px;
  color: var(--muted);
  font-size: 10px;
}

.order-item__nums {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 2px;
  color: var(--ink-soft);
  font-size: 12px;
}

.order-item__nums small {
  color: var(--muted-light);
  font-size: 9.5px;
}

.order-card__foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 20px;
  padding: 15px 20px;
  border-top: 1px solid var(--line);
}

.order-card__detail {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  color: var(--muted);
  font-size: 10px;
  letter-spacing: 0.08em;
  transition: color 0.25s var(--ease);
}

.order-card__detail:hover {
  color: var(--ink);
}

.order-card__total {
  display: flex;
  align-items: baseline;
  gap: 18px;
  margin-left: auto;
  color: var(--muted);
  font-size: 10.5px;
}

.order-card__amount {
  color: var(--ink-soft);
  letter-spacing: 0.02em;
}

.order-card__amount strong {
  margin-left: 5px;
  font-family: var(--font-serif);
  font-size: 18px;
  font-weight: 400;
}

.order-card__actions {
  display: flex;
  align-items: center;
  gap: 18px;
}

.order-card__actions .btn--text {
  color: var(--muted);
}

.order-card__hint {
  color: var(--muted-light);
  font-size: 10px;
  letter-spacing: 0.06em;
}

.order-skeleton {
  padding: 18px 20px;
  border: 1px solid var(--line);
}

.order-skeleton__body {
  display: flex;
  gap: 16px;
  margin-top: 16px;
}

.confirm-text {
  color: var(--muted);
  font-size: 13px;
  line-height: 1.8;
}

@media (max-width: 900px) {
  .orders__toolbar {
    align-items: stretch;
    flex-direction: column;
    gap: 18px;
  }

  .orders__tabs {
    overflow-x: auto;
    padding-bottom: 4px;
  }

  .orders__search {
    min-width: 0;
    width: 100%;
  }

  .order-card__foot {
    flex-wrap: wrap;
  }

  .order-card__total {
    order: 3;
    width: 100%;
    justify-content: space-between;
    margin-left: 0;
    padding-top: 12px;
    border-top: 1px solid var(--line);
  }
}

@media (max-width: 600px) {
  .orders__head-row {
    align-items: flex-start;
    flex-direction: column;
    gap: 10px;
  }

  .order-card__head {
    align-items: flex-start;
    flex-direction: column;
    gap: 10px;
  }

  .order-card__meta {
    flex-direction: column;
    gap: 4px;
  }

  .order-card__actions {
    gap: 12px;
  }
}
</style>
