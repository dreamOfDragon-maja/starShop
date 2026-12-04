<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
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

const orderNo = computed(() => String(route.params.orderNo || ''))
const order = ref<OrderWithItem | null>(null)
const loading = ref(true)
const paying = ref(false)
const paid = ref(false)
const secondsLeft = ref(0)
const cancelModalOpen = ref(false)
const cancelling = ref(false)

let countdownTimer: number | undefined

const isPending = computed(() => order.value?.status === 'pendingPayment' && !paid.value)
const statusLabel = computed(() => (paid.value ? '支付成功' : orderStatusLabel(order.value?.status)))
const statusTone = computed(() =>
  paid.value ? 'done' : orderStatusTone(order.value?.status),
)
const goodsAmount = computed(() => {
  if (!order.value) return 0
  if (order.value.totalGoodsAmount != null) return toNumber(order.value.totalGoodsAmount)
  return toNumber(order.value.totalAmount) +
    toNumber(order.value.couponDiscountAmount) -
    toNumber(order.value.freight)
})
const addressLine = computed(() => {
  const address = order.value?.address
  if (!address) return ''
  return `${address.province} ${address.city} ${address.district} ${address.detailAddress}`
})

const countdownText = computed(() => {
  if (secondsLeft.value <= 0) return '已超时'
  const total = secondsLeft.value
  const hours = Math.floor(total / 3600)
  const minutes = Math.floor((total % 3600) / 60)
  const seconds = total % 60
  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`
})

function startCountdown() {
  stopCountdown()
  const created = order.value?.createTime
    ? new Date(order.value.createTime.replace(' ', 'T')).getTime()
    : Date.now()
  const deadline = created + 60 * 60 * 1000
  const tick = () => {
    secondsLeft.value = Math.max(0, Math.floor((deadline - Date.now()) / 1000))
    if (secondsLeft.value <= 0) stopCountdown()
  }
  tick()
  countdownTimer = window.setInterval(tick, 1000)
}

function stopCountdown() {
  if (countdownTimer) {
    window.clearInterval(countdownTimer)
    countdownTimer = undefined
  }
}

async function loadOrder() {
  loading.value = true
  try {
    const data = await api.order.detail(orderNo.value)
    order.value = data || null
    if (data?.status && data.status !== 'pendingPayment') {
      paid.value = data.status !== 'cancelled'
    }
    startCountdown()
  } catch (error) {
    toast.error((error as Error).message || '订单加载失败')
  } finally {
    loading.value = false
  }
}

async function pay() {
  if (!order.value || !isPending.value) return
  paying.value = true
  try {
    await api.pay.start(orderNo.value)
    await api.pay.confirm(orderNo.value)
    paid.value = true
    stopCountdown()
    if (order.value) order.value.status = 'pendingShipment'
    toast.success('支付成功')
  } catch (error) {
    toast.error((error as Error).message || '支付失败，请稍后重试')
    await loadOrder()
  } finally {
    paying.value = false
  }
}

async function cancelOrder() {
  cancelling.value = true
  try {
    await api.order.cancel(orderNo.value, '用户取消')
    toast.success('订单已取消')
    cancelModalOpen.value = false
    await loadOrder()
  } catch (error) {
    toast.error((error as Error).message || '取消失败')
  } finally {
    cancelling.value = false
  }
}

onMounted(loadOrder)
onBeforeUnmount(stopCountdown)
</script>

<template>
  <div class="payment">
    <div class="container">
      <div v-if="loading" class="payment-loading">
        <div class="skeleton" style="height: 20px; width: 180px" />
        <div class="skeleton" style="height: 62px; width: 320px; margin-top: 18px" />
        <div class="skeleton" style="height: 260px; width: 100%; margin-top: 44px" />
      </div>

      <EmptyState
        v-else-if="!order"
        title="没有找到这笔订单"
        description="订单可能已不存在，或者链接有误。"
        action-label="返回我的订单"
        @action="router.push('/orders')"
      />

      <template v-else>
        <header class="payment__head">
          <p class="eyebrow">
            <span class="payment__head-index">STAR SHOP</span>
            PAYMENT
          </p>
          <div class="payment__head-row">
            <div>
              <h1 class="payment__title serif">
                {{ paid ? '支付完成。' : isPending ? '完成支付。' : '订单状态。' }}
              </h1>
              <p class="payment__order-no">订单编号 {{ order.orderNo }}</p>
            </div>
            <span class="payment__status" :class="`is-${statusTone}`">{{ statusLabel }}</span>
          </div>
        </header>

        <!-- Success -->
        <section v-if="paid" class="payment-success">
          <span class="payment-success__mark" aria-hidden="true">
            <AppIcon name="check" :size="30" :stroke-width="1.2" />
          </span>
          <p class="eyebrow">THANK YOU</p>
          <h2 class="payment-success__title serif">谢谢你，把喜欢的东西带回家。</h2>
          <p class="payment-success__desc">
            我们已收到你的付款，会在 1—3 个工作日内仔细打包并寄出。发货后可在订单详情中查看物流。
          </p>
          <div class="payment-success__actions">
            <RouterLink to="/orders" class="btn btn--primary">查看我的订单</RouterLink>
            <RouterLink to="/shop" class="btn btn--text">继续逛逛</RouterLink>
          </div>
        </section>

        <!-- Payable / closed -->
        <div v-else class="payment__layout">
          <div class="payment__main">
            <section v-if="isPending" class="pay-panel">
              <div class="pay-panel__head">
                <div>
                  <p class="eyebrow">AMOUNT DUE</p>
                  <p class="pay-panel__amount">{{ formatPrice(order.totalAmount) }}</p>
                </div>
                <div class="pay-panel__countdown">
                  <AppIcon name="clock" :size="15" />
                  <span>{{ countdownText }}</span>
                </div>
              </div>

              <div class="pay-method">
                <div class="pay-method__icon">
                  <AppIcon name="wechat" :size="24" />
                </div>
                <div class="pay-method__info">
                  <p>微信支付 <span>模拟</span></p>
                  <small>当前为开发环境模拟支付，不会产生真实扣款。</small>
                </div>
                <span class="pay-method__check">
                  <AppIcon name="check" :size="13" :stroke-width="2.2" />
                </span>
              </div>

              <button class="btn btn--primary btn--block pay-panel__pay" :disabled="paying" @click="pay">
                {{ paying ? '正在支付…' : `确认支付 ${formatPrice(order.totalAmount)}` }}
                <AppIcon name="arrow-right" :size="16" />
              </button>

              <div class="pay-panel__foot">
                <span>请于 60 分钟内完成支付，超时订单将自动取消。</span>
                <button @click="cancelModalOpen = true">取消订单</button>
              </div>
            </section>

            <section v-else class="pay-closed">
              <p class="eyebrow">ORDER CLOSED</p>
              <h2 class="serif">{{ statusLabel }}</h2>
              <p>这笔订单当前无法继续支付。你可以在订单详情中查看完整信息。</p>
              <div class="pay-closed__actions">
                <RouterLink :to="`/orders/${order.orderNo}`" class="btn btn--primary btn--sm">
                  查看订单详情
                </RouterLink>
                <RouterLink to="/shop" class="btn btn--text">继续逛逛</RouterLink>
              </div>
            </section>

            <section class="order-preview">
              <header class="order-preview__head">
                <p class="eyebrow">ORDER ITEMS</p>
                <h2 class="serif">本单商品</h2>
              </header>
              <div class="order-preview__items">
                <article
                  v-for="item in order.orderItems"
                  :key="`${item.productId}-${item.specId}`"
                  class="preview-item"
                >
                  <div class="preview-item__media">
                    <img
                      :src="resolveImage(item.productImage)"
                      :alt="item.productName"
                      @error="handleImageError"
                    />
                  </div>
                  <div class="preview-item__info">
                    <p class="preview-item__name serif">{{ item.productName }}</p>
                    <p class="preview-item__spec">{{ item.specText }} · × {{ item.quantity }}</p>
                  </div>
                  <span class="preview-item__price">
                    {{ formatPrice(toNumber(item.price) * item.quantity) }}
                  </span>
                </article>
              </div>
            </section>
          </div>

          <aside class="payment__aside">
            <div class="pay-summary">
              <p class="eyebrow">ORDER SUMMARY</p>
              <h2 class="pay-summary__title serif">订单信息</h2>

              <dl class="pay-summary__rows">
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
                <div>
                  <dt>应付合计</dt>
                  <dd class="is-total">{{ formatPrice(order.totalAmount) }}</dd>
                </div>
              </dl>

              <div class="pay-summary__address">
                <p class="eyebrow">DELIVER TO</p>
                <p v-if="order.address" class="pay-summary__receiver">
                  {{ order.address.receiver }} · {{ order.address.phone }}
                </p>
                <p class="pay-summary__line">{{ addressLine || '地址信息暂不可用' }}</p>
              </div>

              <div class="pay-summary__meta">
                <div>
                  <span>下单时间</span>
                  <span>{{ formatDate(order.createTime) }}</span>
                </div>
                <div v-if="order.payTime">
                  <span>支付时间</span>
                  <span>{{ formatDate(order.payTime) }}</span>
                </div>
                <div>
                  <span>订单状态</span>
                  <span>{{ statusLabel }}</span>
                </div>
              </div>

              <RouterLink :to="`/orders/${order.orderNo}`" class="pay-summary__detail">
                查看订单详情
                <AppIcon name="arrow-right" :size="14" />
              </RouterLink>
            </div>
          </aside>
        </div>
      </template>
    </div>

    <AppModal
      :open="cancelModalOpen"
      title="取消订单"
      size="sm"
      @close="cancelModalOpen = false"
    >
      <p class="cancel-text">
        取消后订单将关闭，且无法恢复。确定要取消这笔订单吗？
      </p>
      <template #footer>
        <button class="btn btn--text" @click="cancelModalOpen = false">再想想</button>
        <button class="btn btn--sm" :disabled="cancelling" @click="cancelOrder">
          {{ cancelling ? '取消中…' : '确认取消' }}
        </button>
      </template>
    </AppModal>
  </div>
</template>

<style scoped>
.payment {
  padding-bottom: clamp(48px, 7vw, 100px);
}

.payment__head {
  padding: clamp(44px, 6vw, 82px) 0 clamp(26px, 4vw, 44px);
}

.payment__head-index {
  margin-right: 14px;
  color: var(--accent);
}

.payment__head-row {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 24px;
  margin-top: 14px;
}

.payment__title {
  font-size: clamp(40px, 6.4vw, 78px);
  line-height: 1;
  letter-spacing: -0.03em;
}

.payment__order-no {
  margin-top: 12px;
  color: var(--muted);
  font-size: 10.5px;
  letter-spacing: 0.08em;
}

.payment__status {
  padding: 6px 12px;
  border: 1px solid var(--line-strong);
  color: var(--ink-soft);
  font-size: 9.5px;
  letter-spacing: 0.14em;
  white-space: nowrap;
}

.payment__status.is-done {
  border-color: var(--success);
  color: var(--success);
}

.payment__status.is-closed {
  border-color: var(--line);
  color: var(--muted);
}

.payment__layout {
  display: grid;
  grid-template-columns: minmax(0, 1.45fr) minmax(300px, 0.55fr);
  gap: clamp(32px, 5vw, 76px);
  align-items: start;
}

.payment__main {
  min-width: 0;
}

.pay-panel {
  padding: 26px;
  border: 1px solid var(--line);
  background: var(--paper-soft);
}

.pay-panel__head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 20px;
  padding-bottom: 22px;
  border-bottom: 1px solid var(--line);
}

.pay-panel__amount {
  margin-top: 10px;
  font-family: var(--font-serif);
  font-size: clamp(38px, 5vw, 54px);
  line-height: 1;
  letter-spacing: -0.02em;
}

.pay-panel__countdown {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  color: var(--muted);
  font-size: 11px;
  letter-spacing: 0.06em;
}

.pay-method {
  display: flex;
  align-items: center;
  gap: 14px;
  margin-top: 22px;
  padding: 16px;
  border: 1px solid var(--ink);
}

.pay-method__icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 44px;
  height: 44px;
  flex: 0 0 auto;
  background: var(--paper-deep);
  color: var(--ink-soft);
}

.pay-method__info p {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 13px;
}

.pay-method__info p span {
  padding: 1px 6px;
  border: 1px solid var(--accent-soft);
  color: var(--accent);
  font-size: 8px;
  letter-spacing: 0.1em;
}

.pay-method__info small {
  display: block;
  margin-top: 3px;
  color: var(--muted);
  font-size: 10px;
}

.pay-method__check {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 20px;
  height: 20px;
  margin-left: auto;
  border-radius: 50%;
  background: var(--ink);
  color: var(--paper-soft);
}

.pay-panel__pay {
  margin-top: 22px;
}

.pay-panel__foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 18px;
  margin-top: 16px;
  color: var(--muted-light);
  font-size: 10px;
}

.pay-panel__foot button {
  color: var(--muted);
  text-decoration: underline;
  text-underline-offset: 4px;
}

.pay-panel__foot button:hover {
  color: var(--danger);
}

.pay-closed {
  padding: 30px;
  border: 1px solid var(--line);
  background: var(--paper-soft);
}

.pay-closed h2 {
  margin-top: 12px;
  font-size: clamp(28px, 3.4vw, 40px);
}

.pay-closed > p:not(.eyebrow) {
  margin-top: 12px;
  color: var(--muted);
  font-size: 13px;
  line-height: 1.8;
}

.pay-closed__actions {
  display: flex;
  align-items: center;
  gap: 24px;
  margin-top: 26px;
}

.payment-success {
  display: flex;
  flex-direction: column;
  align-items: center;
  max-width: 680px;
  margin: clamp(20px, 4vw, 48px) auto 0;
  padding: clamp(44px, 7vw, 80px) 32px;
  border: 1px solid var(--line);
  text-align: center;
}

.payment-success__mark {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 76px;
  height: 76px;
  margin-bottom: 26px;
  border: 1px solid var(--ink);
  border-radius: 50%;
  color: var(--ink);
  animation: success-pop 0.8s var(--ease-slow) both;
}

@keyframes success-pop {
  from {
    opacity: 0;
    transform: scale(0.72);
  }
  to {
    opacity: 1;
    transform: scale(1);
  }
}

.payment-success__title {
  margin-top: 18px;
  font-size: clamp(30px, 4vw, 46px);
  line-height: 1.15;
}

.payment-success__desc {
  max-width: 460px;
  margin-top: 16px;
  color: var(--muted);
  font-size: 13px;
  line-height: 1.9;
}

.payment-success__actions {
  display: flex;
  align-items: center;
  gap: 26px;
  margin-top: 34px;
}

.order-preview {
  margin-top: 34px;
}

.order-preview__head h2 {
  margin-top: 8px;
  font-size: 28px;
}

.order-preview__items {
  margin-top: 18px;
  border-top: 1px solid var(--line);
}

.preview-item {
  display: grid;
  grid-template-columns: 64px minmax(0, 1fr) auto;
  gap: 16px;
  align-items: center;
  padding: 14px 0;
  border-bottom: 1px solid var(--line);
}

.preview-item__media {
  width: 64px;
  aspect-ratio: 4 / 5;
  overflow: hidden;
  background: var(--paper-deep);
}

.preview-item__media img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.preview-item__name {
  font-size: 16px;
  line-height: 1.3;
}

.preview-item__spec {
  margin-top: 4px;
  color: var(--muted);
  font-size: 10px;
}

.preview-item__price {
  font-family: var(--font-serif);
  font-size: 15px;
}

.pay-summary {
  position: sticky;
  top: calc(var(--header-h) + 28px);
  padding: 26px;
  border: 1px solid var(--line);
  background: var(--paper-soft);
}

.pay-summary__title {
  margin-top: 10px;
  font-size: 29px;
  line-height: 1.15;
}

.pay-summary__rows {
  margin: 22px 0;
  padding: 16px 0;
  border-top: 1px solid var(--line);
  border-bottom: 1px solid var(--line);
}

.pay-summary__rows > div {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 5px 0;
  font-size: 12px;
}

.pay-summary__rows dt {
  color: var(--muted);
}

.pay-summary__rows dd {
  margin: 0;
  color: var(--ink-soft);
}

.pay-summary__rows dd.is-discount {
  color: var(--accent);
}

.pay-summary__rows .is-total {
  padding-top: 8px;
  color: var(--ink);
  font-family: var(--font-serif);
  font-size: 19px;
}

.pay-summary__address {
  padding-bottom: 18px;
  border-bottom: 1px solid var(--line);
}

.pay-summary__receiver {
  margin-top: 8px;
  font-size: 12.5px;
}

.pay-summary__line {
  margin-top: 5px;
  color: var(--muted);
  font-size: 11px;
  line-height: 1.7;
}

.pay-summary__meta {
  display: flex;
  flex-direction: column;
  gap: 7px;
  padding: 18px 0;
  border-bottom: 1px solid var(--line);
  color: var(--muted);
  font-size: 10.5px;
}

.pay-summary__meta > div {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 16px;
}

.pay-summary__meta > div span:last-child {
  color: var(--ink-soft);
}

.pay-summary__detail {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  margin-top: 18px;
  color: var(--ink);
  font-size: 10.5px;
  letter-spacing: 0.1em;
  text-transform: uppercase;
}

.pay-summary__detail:hover {
  color: var(--accent);
}

.cancel-text {
  color: var(--muted);
  font-size: 13px;
  line-height: 1.8;
}

.payment-loading {
  padding-top: clamp(44px, 6vw, 82px);
}

@media (max-width: 980px) {
  .payment__layout {
    grid-template-columns: 1fr;
  }

  .pay-summary {
    position: static;
  }
}

@media (max-width: 600px) {
  .payment__head-row {
    align-items: flex-start;
    flex-direction: column;
    gap: 12px;
  }

  .pay-panel__head {
    flex-direction: column;
    gap: 14px;
  }

  .pay-panel {
    padding: 20px;
  }

  .payment-success {
    padding: 40px 20px;
  }

  .payment-success__actions {
    flex-direction: column;
    width: 100%;
    gap: 16px;
  }

  .payment-success__actions .btn {
    width: 100%;
  }

  .pay-panel__foot {
    align-items: flex-start;
    flex-direction: column;
    gap: 8px;
  }
}
</style>
