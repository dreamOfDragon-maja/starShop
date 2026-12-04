<script setup lang="ts">
import { computed, nextTick, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { api } from '@/api'
import type { OrderLogistics, OrderWithItem } from '@/api/types'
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

const orderNo = computed(() => String(route.params.orderNo || ''))
const order = ref<OrderWithItem | null>(null)
const loading = ref(true)
const logistics = ref<OrderLogistics | null>(null)
const logisticsLoading = ref(false)
const logisticsError = ref('')
const confirmState = ref<{
  title: string
  description: string
  actionLabel: string
  run: () => Promise<void>
} | null>(null)
const confirmLoading = ref(false)

const isPending = computed(() => order.value?.status === 'pendingPayment')
const isCancelled = computed(() => order.value?.status === 'cancelled')

const goodsAmount = computed(() => {
  if (!order.value) return 0
  if (order.value.totalGoodsAmount != null) return toNumber(order.value.totalGoodsAmount)
  return (
    toNumber(order.value.totalAmount) +
    toNumber(order.value.couponDiscountAmount) -
    toNumber(order.value.freight)
  )
})

const payTypeLabel = computed(() => {
  switch (order.value?.payType) {
    case 'wechatPay':
      return '微信支付'
    case 'aliPay':
      return '支付宝'
    default:
      return '未支付'
  }
})

const timeline = computed(() => {
  const status = order.value?.status || ''
  const steps = [
    { key: 'created', label: '订单提交', note: order.value?.createTime ? formatDate(order.value.createTime) : '' },
    { key: 'paid', label: '支付完成', note: order.value?.payTime ? formatDate(order.value.payTime) : '等待支付' },
    { key: 'shipped', label: '商品发出', note: '' },
    { key: 'received', label: '确认收货', note: '' },
  ]
  let current = 0
  if (['pendingConfirm', 'pendingShipment'].includes(status)) current = 2
  else if (['pendingReceipt', 'afterSale'].includes(status)) current = 3
  else if (['completed', 'evaluated', 'reviewed'].includes(status)) current = 4
  else if (status === 'pendingPayment') current = 1

  return steps.map((step, index) => ({
    ...step,
    state: index < current ? 'done' : index === current ? 'current' : 'todo',
  }))
})

async function loadOrder() {
  loading.value = true
  try {
    const data = await api.order.detail(orderNo.value)
    order.value = data || null
    if (route.hash === '#logistics') {
      await loadLogistics()
      await nextTick()
      document.querySelector('#logistics')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }
  } catch (error) {
    toast.error((error as Error).message || '订单加载失败')
  } finally {
    loading.value = false
  }
}

async function loadLogistics() {
  if (logisticsLoading.value) return
  logisticsLoading.value = true
  logisticsError.value = ''
  try {
    const data = await api.order.logistics(orderNo.value)
    logistics.value = data || null
    if (!data?.orderTrackings?.length) {
      logisticsError.value = '暂时还没有物流轨迹，发货后会在这里更新。'
    }
  } catch (error) {
    logisticsError.value = (error as Error).message || '物流信息加载失败'
  } finally {
    logisticsLoading.value = false
  }
}

function askCancel() {
  if (!order.value) return
  confirmState.value = {
    title: '取消订单',
    description: '取消后订单将关闭，且无法恢复。确定要取消这笔订单吗？',
    actionLabel: '确认取消',
    run: async () => {
      await api.order.cancel(orderNo.value, '用户取消')
      toast.success('订单已取消')
      await loadOrder()
    },
  }
}

function askReceipt() {
  confirmState.value = {
    title: '确认收货',
    description: '请确认已经收到这笔订单的商品，且没有破损或遗漏。',
    actionLabel: '确认收货',
    run: async () => {
      await api.order.confirmReceipt(orderNo.value)
      toast.success('已确认收货')
      await loadOrder()
    },
  }
}

function askDelete() {
  confirmState.value = {
    title: '删除订单',
    description: '删除后这笔订单将不再出现在你的订单列表中。确定要删除吗？',
    actionLabel: '删除',
    run: async () => {
      await api.order.remove(orderNo.value)
      toast.success('订单已删除')
      router.replace('/orders')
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

async function copyOrderNo() {
  try {
    await navigator.clipboard.writeText(orderNo.value)
    toast.success('订单号已复制')
  } catch {
    toast.info(`订单号：${orderNo.value}`)
  }
}

onMounted(loadOrder)
</script>

<template>
  <div class="order-detail">
    <div class="container">
      <div class="order-detail__breadcrumb">
        <RouterLink to="/orders">
          <AppIcon name="arrow-left" :size="14" />
          我的订单
        </RouterLink>
        <span>/</span>
        <span>订单详情</span>
      </div>

      <div v-if="loading" class="order-detail__loading">
        <div class="skeleton" style="height: 20px; width: 160px" />
        <div class="skeleton" style="height: 56px; width: 300px; margin-top: 16px" />
        <div class="skeleton" style="height: 260px; width: 100%; margin-top: 34px" />
      </div>

      <EmptyState
        v-else-if="!order"
        title="没有找到这笔订单"
        description="订单可能已被删除，或者链接有误。"
        action-label="返回我的订单"
        @action="router.push('/orders')"
      />

      <template v-else>
        <header class="order-detail__head">
          <p class="eyebrow">
            <span class="order-detail__head-index">STAR SHOP</span>
            ORDER DETAIL
          </p>
          <div class="order-detail__head-row">
            <div>
              <h1 class="order-detail__title serif">订单详情</h1>
              <button class="order-detail__no" @click="copyOrderNo">
                {{ order.orderNo }}
                <AppIcon name="copy" :size="13" />
              </button>
            </div>
            <span class="order-detail__status" :class="`is-${orderStatusTone(order.status)}`">
              {{ orderStatusLabel(order.status) }}
            </span>
          </div>
        </header>

        <!-- Timeline -->
        <section v-if="!isCancelled" class="timeline" aria-label="订单进度">
          <div
            v-for="(step, index) in timeline"
            :key="step.key"
            class="timeline__step"
            :class="`is-${step.state}`"
          >
            <div class="timeline__marker">
              <span>{{ String(index + 1).padStart(2, '0') }}</span>
            </div>
            <div class="timeline__content">
              <p class="timeline__label">{{ step.label }}</p>
              <p v-if="step.note" class="timeline__note">{{ step.note }}</p>
            </div>
          </div>
        </section>
        <section v-else class="cancelled-banner">
          <AppIcon name="clock" :size="18" />
          <p>这笔订单已取消，无法继续支付或发货。</p>
        </section>

        <div class="order-detail__layout">
          <div class="order-detail__main">
            <!-- Items -->
            <section class="panel">
              <header class="panel__head">
                <h2 class="panel__title serif">本单商品</h2>
                <span class="panel__meta">{{ order.orderItems?.length || 0 }} 种</span>
              </header>
              <div class="items">
                <RouterLink
                  v-for="item in order.orderItems"
                  :key="`${item.productId}-${item.specId}`"
                  :to="`/product/${item.productId}`"
                  class="item"
                >
                  <div class="item__media">
                    <img
                      :src="resolveImage(item.productImage)"
                      :alt="item.productName"
                      @error="handleImageError"
                    />
                  </div>
                  <div class="item__info">
                    <p class="item__name serif">{{ item.productName }}</p>
                    <p class="item__spec">{{ item.specText }}</p>
                    <p class="item__qty">数量 {{ item.quantity }}</p>
                  </div>
                  <span class="item__price">
                    {{ formatPrice(toNumber(item.price) * item.quantity) }}
                  </span>
                </RouterLink>
              </div>
            </section>

            <!-- Logistics -->
            <section id="logistics" class="panel">
              <header class="panel__head">
                <div>
                  <p class="eyebrow">LOGISTICS</p>
                  <h2 class="panel__title serif">物流信息</h2>
                </div>
                <button class="panel__action" @click="loadLogistics">
                  {{ logisticsLoading ? '查询中…' : logistics ? '刷新物流' : '查看物流' }}
                </button>
              </header>

              <div v-if="logistics" class="logistics">
                <div class="logistics__meta">
                  <span>{{ logistics.logisticsCompany || '物流承运商' }}</span>
                  <span>{{ logistics.logisticsNo || '暂无单号' }}</span>
                </div>
                <div v-if="logistics.orderTrackings?.length" class="tracking">
                  <div
                    v-for="(track, index) in logistics.orderTrackings"
                    :key="index"
                    class="tracking__item"
                    :class="{ 'is-latest': index === 0 }"
                  >
                    <span class="tracking__dot" />
                    <div>
                      <p class="tracking__desc">{{ track.description }}</p>
                      <p class="tracking__meta">
                        <span v-if="track.location">{{ track.location }} · </span>
                        {{ formatDate(track.createTime) }}
                      </p>
                    </div>
                  </div>
                </div>
                <p v-else class="logistics__empty">
                  {{ logisticsError || '暂时还没有物流轨迹，发货后会在这里更新。' }}
                </p>
              </div>
              <p v-else-if="logisticsLoading" class="logistics__empty">正在查询物流信息…</p>
              <p v-else class="logistics__empty">
                {{ logisticsError || '点击「查看物流」获取最新配送进度。' }}
              </p>
            </section>

            <!-- Address -->
            <section v-if="order.address" class="panel">
              <header class="panel__head">
                <h2 class="panel__title serif">收货信息</h2>
              </header>
              <div class="address-block">
                <p class="address-block__name">
                  {{ order.address.receiver }}
                  <span>{{ order.address.phone }}</span>
                </p>
                <p class="address-block__line">
                  {{ order.address.province }} {{ order.address.city }}
                  {{ order.address.district }} {{ order.address.detailAddress }}
                </p>
              </div>
            </section>

            <!-- Remark -->
            <section v-if="order.remark" class="panel">
              <header class="panel__head">
                <h2 class="panel__title serif">订单备注</h2>
              </header>
              <p class="remark">{{ order.remark }}</p>
            </section>
          </div>

          <aside class="order-detail__aside">
            <div class="summary">
              <p class="eyebrow">ORDER SUMMARY</p>
              <h2 class="summary__title serif">金额明细</h2>

              <dl class="summary__rows">
                <div>
                  <dt>商品小计</dt>
                  <dd>{{ formatPrice(goodsAmount) }}</dd>
                </div>
                <div>
                  <dt>运费</dt>
                  <dd>{{ toNumber(order.freight) ? formatPrice(order.freight) : '免费' }}</dd>
                </div>
                <div v-if="toNumber(order.couponDiscountAmount) > 0">
                  <dt>优惠券</dt>
                  <dd class="is-discount">- {{ formatPrice(order.couponDiscountAmount) }}</dd>
                </div>
              </dl>

              <div class="summary__total">
                <span>{{ isPending ? '待支付' : '实付合计' }}</span>
                <strong>{{ formatPrice(order.totalAmount) }}</strong>
              </div>

              <dl class="summary__meta">
                <div>
                  <dt>下单时间</dt>
                  <dd>{{ formatDate(order.createTime) }}</dd>
                </div>
                <div v-if="order.payTime">
                  <dt>支付时间</dt>
                  <dd>{{ formatDate(order.payTime) }}</dd>
                </div>
                <div>
                  <dt>支付方式</dt>
                  <dd>{{ payTypeLabel }}</dd>
                </div>
              </dl>

              <div class="summary__actions">
                <RouterLink
                  v-if="isPending"
                  :to="`/payment/${order.orderNo}`"
                  class="btn btn--primary btn--block btn--sm"
                >
                  去支付
                </RouterLink>
                <button
                  v-if="isPending"
                  class="btn btn--ghost btn--block btn--sm"
                  @click="askCancel"
                >
                  取消订单
                </button>
                <button
                  v-if="order.status === 'pendingReceipt'"
                  class="btn btn--primary btn--block btn--sm"
                  @click="askReceipt"
                >
                  确认收货
                </button>
                <button
                  v-if="['completed', 'evaluated', 'reviewed', 'cancelled'].includes(order.status)"
                  class="btn btn--ghost btn--block btn--sm"
                  @click="askDelete"
                >
                  删除订单
                </button>
                <RouterLink to="/orders" class="summary__back">返回订单列表</RouterLink>
              </div>
            </div>
          </aside>
        </div>
      </template>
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
.order-detail {
  padding-bottom: clamp(48px, 7vw, 100px);
}

.order-detail__breadcrumb {
  display: flex;
  align-items: center;
  gap: 9px;
  padding: 24px 0 20px;
  color: var(--muted);
  font-size: 10.5px;
  letter-spacing: 0.08em;
}

.order-detail__breadcrumb a {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  transition: color 0.25s var(--ease);
}

.order-detail__breadcrumb a:hover {
  color: var(--ink);
}

.order-detail__head {
  padding-bottom: clamp(26px, 4vw, 44px);
}

.order-detail__head-index {
  margin-right: 14px;
  color: var(--accent);
}

.order-detail__head-row {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 24px;
  margin-top: 14px;
}

.order-detail__title {
  font-size: clamp(42px, 6.4vw, 78px);
  line-height: 1;
  letter-spacing: -0.03em;
}

.order-detail__no {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  margin-top: 12px;
  color: var(--muted);
  font-size: 10.5px;
  letter-spacing: 0.08em;
  transition: color 0.25s var(--ease);
}

.order-detail__no:hover {
  color: var(--ink);
}

.order-detail__status {
  padding: 6px 12px;
  border: 1px solid var(--line-strong);
  font-size: 9.5px;
  letter-spacing: 0.14em;
  white-space: nowrap;
}

.order-detail__status.is-wait {
  border-color: var(--accent-soft);
  color: var(--accent);
}

.order-detail__status.is-done {
  border-color: var(--success);
  color: var(--success);
}

.order-detail__status.is-closed {
  border-color: var(--line);
  color: var(--muted);
}

/* Timeline */

.timeline {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  margin-bottom: clamp(30px, 5vw, 56px);
  border-top: 1px solid var(--line);
  border-bottom: 1px solid var(--line);
}

.timeline__step {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  padding: 20px 20px 20px 0;
  border-right: 1px solid var(--line);
  color: var(--muted-light);
}

.timeline__step:last-child {
  border-right: 0;
}

.timeline__step + .timeline__step {
  padding-left: 20px;
}

.timeline__marker {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 25px;
  height: 25px;
  flex: 0 0 auto;
  border: 1px solid var(--line-strong);
  border-radius: 50%;
  font-family: var(--font-serif);
  font-size: 8.5px;
  color: var(--muted);
}

.timeline__step.is-done .timeline__marker {
  border-color: var(--ink);
  background: var(--ink);
  color: var(--paper-soft);
}

.timeline__step.is-current .timeline__marker {
  border-color: var(--accent);
  color: var(--accent);
}

.timeline__label {
  font-size: 11.5px;
  letter-spacing: 0.06em;
  color: var(--muted);
}

.timeline__step.is-done .timeline__label,
.timeline__step.is-current .timeline__label {
  color: var(--ink);
}

.timeline__note {
  margin-top: 4px;
  color: var(--muted-light);
  font-size: 9.5px;
}

.cancelled-banner {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 34px;
  padding: 16px 18px;
  border: 1px solid var(--line);
  color: var(--muted);
  font-size: 12px;
}

/* Layout */

.order-detail__layout {
  display: grid;
  grid-template-columns: minmax(0, 1.5fr) minmax(300px, 0.55fr);
  gap: clamp(32px, 5vw, 76px);
  align-items: start;
}

.panel {
  padding-bottom: 28px;
  margin-bottom: 30px;
  border-bottom: 1px solid var(--line);
}

.panel:last-child {
  margin-bottom: 0;
}

.panel__head {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 20px;
  margin-bottom: 16px;
}

.panel__title {
  font-size: clamp(23px, 2.4vw, 30px);
  line-height: 1.2;
}

.panel__meta {
  color: var(--muted);
  font-size: 10px;
  letter-spacing: 0.08em;
}

.panel__action {
  padding-bottom: 3px;
  border-bottom: 1px solid var(--line-strong);
  color: var(--muted);
  font-size: 10px;
  letter-spacing: 0.1em;
  transition:
    color 0.25s var(--ease),
    border-color 0.25s var(--ease);
}

.panel__action:hover {
  border-color: var(--ink);
  color: var(--ink);
}

.items {
  border-top: 1px solid var(--line);
}

.item {
  display: grid;
  grid-template-columns: 72px minmax(0, 1fr) auto;
  gap: 16px;
  align-items: center;
  padding: 15px 0;
  border-bottom: 1px solid var(--line);
}

.item__media {
  width: 72px;
  aspect-ratio: 4 / 5;
  overflow: hidden;
  background: var(--paper-deep);
}

.item__media img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: transform 0.5s var(--ease);
}

.item:hover .item__media img {
  transform: scale(1.04);
}

.item__name {
  font-size: 17px;
  line-height: 1.3;
  transition: color 0.25s var(--ease);
}

.item:hover .item__name {
  color: var(--accent);
}

.item__spec {
  margin-top: 4px;
  color: var(--muted);
  font-size: 10.5px;
}

.item__qty {
  margin-top: 3px;
  color: var(--muted-light);
  font-size: 9.5px;
}

.item__price {
  font-family: var(--font-serif);
  font-size: 16px;
}

/* Logistics */

.logistics {
  padding-top: 4px;
}

.logistics__meta {
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 10px 14px;
  background: var(--paper-soft);
  color: var(--ink-soft);
  font-size: 10.5px;
  letter-spacing: 0.04em;
}

.logistics__empty {
  padding: 18px 0;
  color: var(--muted);
  font-size: 11.5px;
}

.tracking {
  padding-top: 18px;
}

.tracking__item {
  position: relative;
  display: flex;
  gap: 14px;
  padding: 0 0 18px 2px;
  color: var(--muted);
}

.tracking__item::before {
  content: "";
  position: absolute;
  top: 8px;
  bottom: -2px;
  left: 5px;
  width: 1px;
  background: var(--line);
}

.tracking__item:last-child::before {
  display: none;
}

.tracking__dot {
  width: 9px;
  height: 9px;
  margin-top: 5px;
  flex: 0 0 auto;
  border-radius: 50%;
  background: var(--line-strong);
}

.tracking__item.is-latest .tracking__dot {
  background: var(--accent);
}

.tracking__desc {
  font-size: 12px;
  line-height: 1.7;
  color: var(--muted);
}

.tracking__item.is-latest .tracking__desc {
  color: var(--ink);
}

.tracking__meta {
  margin-top: 3px;
  color: var(--muted-light);
  font-size: 9.5px;
}

.address-block {
  padding: 15px 18px;
  background: var(--paper-soft);
}

.address-block__name {
  display: flex;
  align-items: baseline;
  gap: 12px;
  font-size: 12.5px;
}

.address-block__name span {
  color: var(--muted);
  font-size: 11px;
}

.address-block__line {
  margin-top: 6px;
  color: var(--muted);
  font-size: 11.5px;
  line-height: 1.7;
}

.remark {
  color: var(--muted);
  font-size: 12.5px;
  line-height: 1.8;
  white-space: pre-wrap;
}

/* Summary */

.summary {
  position: sticky;
  top: calc(var(--header-h) + 28px);
  padding: 26px;
  border: 1px solid var(--line);
  background: var(--paper-soft);
}

.summary__title {
  margin-top: 10px;
  font-size: 29px;
  line-height: 1.15;
}

.summary__rows {
  margin: 22px 0;
  padding: 16px 0;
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

.summary__rows dd.is-discount {
  color: var(--accent);
}

.summary__total {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 16px;
}

.summary__total span {
  font-size: 11px;
  letter-spacing: 0.12em;
  text-transform: uppercase;
}

.summary__total strong {
  font-family: var(--font-serif);
  font-size: 31px;
  font-weight: 400;
}

.summary__meta {
  margin-top: 22px;
  padding-top: 16px;
  border-top: 1px solid var(--line);
}

.summary__meta > div {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 16px;
  padding: 4px 0;
  font-size: 10.5px;
}

.summary__meta dt {
  color: var(--muted);
}

.summary__meta dd {
  margin: 0;
  color: var(--ink-soft);
}

.summary__actions {
  display: flex;
  flex-direction: column;
  gap: 10px;
  margin-top: 22px;
}

.summary__back {
  margin-top: 6px;
  color: var(--muted);
  font-size: 10px;
  letter-spacing: 0.08em;
  text-align: center;
  text-decoration: underline;
  text-underline-offset: 4px;
}

.summary__back:hover {
  color: var(--ink);
}

.order-detail__loading {
  padding-top: 20px;
}

.confirm-text {
  color: var(--muted);
  font-size: 13px;
  line-height: 1.8;
}

@media (max-width: 980px) {
  .order-detail__layout {
    grid-template-columns: 1fr;
  }

  .summary {
    position: static;
  }

  .timeline {
    grid-template-columns: repeat(2, 1fr);
  }

  .timeline__step:nth-child(2) {
    border-right: 0;
  }

  .timeline__step:nth-child(-n + 2) {
    border-bottom: 1px solid var(--line);
  }
}

@media (max-width: 600px) {
  .order-detail__head-row {
    align-items: flex-start;
    flex-direction: column;
    gap: 12px;
  }

  .timeline {
    grid-template-columns: 1fr;
  }

  .timeline__step,
  .timeline__step + .timeline__step {
    border-right: 0;
    border-bottom: 1px solid var(--line);
    padding: 14px 0;
  }

  .timeline__step:last-child {
    border-bottom: 0;
  }

  .item {
    grid-template-columns: 60px minmax(0, 1fr);
  }

  .item__media {
    width: 60px;
  }

  .item__price {
    grid-column: 2;
    font-size: 14px;
  }
}
</style>
