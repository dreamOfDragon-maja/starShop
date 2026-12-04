<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { api } from '@/api'
import type { Address, UserCoupon } from '@/api/types'
import { useCartStore } from '@/stores/cart'
import { useCheckoutStore } from '@/stores/checkout'
import { useToastStore } from '@/stores/toast'
import { formatPrice, toNumber } from '@/utils/format'
import { handleImageError, resolveImage } from '@/utils/image'
import AppIcon from '@/components/common/AppIcon.vue'
import AppModal from '@/components/common/AppModal.vue'
import AddressModal from '@/components/account/AddressModal.vue'
import CouponTicket from '@/components/coupon/CouponTicket.vue'

const router = useRouter()
const cart = useCartStore()
const checkout = useCheckoutStore()
const toast = useToastStore()

const addresses = ref<Address[]>([])
const addressesLoading = ref(true)
const selectedAddressId = ref<number | null>(null)
const addressModalOpen = ref(false)
const addressPickerOpen = ref(false)
const addressFormOpen = ref(false)

const coupons = ref<UserCoupon[]>([])
const couponsLoading = ref(false)
const couponPickerOpen = ref(false)
const selectedCouponId = ref<number | null>(null)

const freight = ref(0)
const freightLoading = ref(false)
const remark = ref('')
const submitting = ref(false)

const selectedAddress = computed(
  () => addresses.value.find((item) => item.id === selectedAddressId.value) || null,
)
const selectedCoupon = computed(
  () => coupons.value.find((item) => item.couponUserId === selectedCouponId.value) || null,
)
const discount = computed(() =>
  selectedCoupon.value?.usable ? toNumber(selectedCoupon.value.discountAmount) : 0,
)
const total = computed(() =>
  Math.max(0, checkout.goodsTotal - discount.value) + (freight.value || 0),
)
const usableCoupons = computed(() => coupons.value.filter((item) => item.usable))

const steps = [
  { index: '01', label: '购物袋', state: 'done' },
  { index: '02', label: '信息与支付', state: 'current' },
  { index: '03', label: '完成', state: 'todo' },
]

function addressLine(address: Address) {
  return `${address.province} ${address.city} ${address.district} ${address.detailAddress}`
}

async function loadAddresses(preferredId?: number) {
  addressesLoading.value = true
  try {
    const data = await api.address.list()
    addresses.value = data || []
    const preferred = addresses.value.find((item) => item.id === preferredId)
    const fallback = addresses.value.find((item) => item.isDefault) || addresses.value[0]
    const target = preferred || fallback
    if (target) {
      selectedAddressId.value = target.id
      await loadFreight()
    } else {
      selectedAddressId.value = null
    }
  } catch (error) {
    toast.error((error as Error).message || '地址加载失败')
  } finally {
    addressesLoading.value = false
  }
}

async function loadFreight() {
  if (!selectedAddressId.value || !checkout.items.length) {
    freight.value = 0
    return
  }
  freightLoading.value = true
  try {
    const productIds = Array.from(new Set(checkout.items.map((item) => item.productId))).join(',')
    const data = await api.order.freight(productIds, String(selectedAddressId.value))
    freight.value = toNumber(data?.freight)
  } catch {
    freight.value = 0
  } finally {
    freightLoading.value = false
  }
}

async function loadCoupons() {
  if (!checkout.items.length) return
  couponsLoading.value = true
  try {
    const data = await api.coupon.usable(
      checkout.items.map((item) => ({
        productId: item.productId,
        price: item.price,
        quantity: item.quantity,
      })),
    )
    coupons.value = data || []
    if (
      selectedCouponId.value &&
      !coupons.value.some((item) => item.couponUserId === selectedCouponId.value && item.usable)
    ) {
      selectedCouponId.value = null
    }
  } catch {
    coupons.value = []
  } finally {
    couponsLoading.value = false
  }
}

function pickAddress(id: number) {
  selectedAddressId.value = id
  addressPickerOpen.value = false
  loadFreight()
}

async function onAddressSaved(address: Address) {
  await loadAddresses(address.id)
  addressFormOpen.value = false
  addressPickerOpen.value = false
}

function selectCoupon(coupon: UserCoupon) {
  if (!coupon.usable) return
  selectedCouponId.value = coupon.couponUserId
  couponPickerOpen.value = false
}

function clearCoupon() {
  selectedCouponId.value = null
  couponPickerOpen.value = false
}

async function submitOrder() {
  if (!checkout.items.length) return
  if (!selectedAddressId.value) {
    toast.info('请先选择收货地址')
    addressPickerOpen.value = true
    return
  }
  if (freightLoading.value) return
  submitting.value = true
  try {
    // 后端会在 totalAmount 基础上再扣减优惠券金额，因此这里传「商品 + 运费」原价
    const amountBeforeDiscount = checkout.goodsTotal + freight.value
    const order = await api.order.create({
      addressId: String(selectedAddressId.value),
      remark: remark.value.trim() || undefined,
      freight: freight.value.toFixed(2),
      totalAmount: amountBeforeDiscount.toFixed(2),
      couponUserId: selectedCoupon.value ? String(selectedCoupon.value.couponUserId) : null,
      orderItems: checkout.items,
    })

    if (checkout.source === 'cart') {
      try {
        await cart.removeMany(
          checkout.items.map((item) => ({
            productId: item.productId,
            specId: item.specId,
          })),
        )
      } catch {
        // 购物袋清理失败不阻塞下单
      }
    }

    checkout.reset()
    toast.success('订单已提交')
    router.replace(`/payment/${order.orderNo}`)
  } catch (error) {
    toast.error((error as Error).message || '提交订单失败')
  } finally {
    submitting.value = false
  }
}

onMounted(async () => {
  if (!checkout.items.length) {
    toast.info('请先从购物袋或商品页选择商品')
    router.replace('/cart')
    return
  }
  await Promise.all([loadAddresses(), loadCoupons()])
})
</script>

<template>
  <div class="checkout">
    <header class="checkout__head">
      <div class="container">
        <p class="eyebrow">
          <span class="checkout__head-index">STAR SHOP</span>
          CHECKOUT
        </p>
        <h1 class="checkout__title serif">结算</h1>

        <ol class="steps" aria-label="结算进度">
          <li v-for="step in steps" :key="step.index" :class="`is-${step.state}`">
            <span>{{ step.index }}</span>
            {{ step.label }}
          </li>
        </ol>
      </div>
    </header>

    <div class="container checkout__layout">
      <section class="checkout__main">
        <!-- Address -->
        <section class="panel">
          <header class="panel__head">
            <div>
              <p class="eyebrow">01 / DELIVERY</p>
              <h2 class="panel__title serif">收货地址</h2>
            </div>
            <button class="panel__action" @click="addressPickerOpen = true">
              {{ addresses.length ? '更换地址' : '添加地址' }}
            </button>
          </header>

          <div v-if="addressesLoading" class="address-skeleton">
            <div class="skeleton" style="height: 16px; width: 32%" />
            <div class="skeleton" style="height: 12px; width: 70%; margin-top: 12px" />
            <div class="skeleton" style="height: 12px; width: 56%; margin-top: 8px" />
          </div>

          <button
            v-else-if="selectedAddress"
            class="address-card"
            type="button"
            @click="addressPickerOpen = true"
          >
            <div class="address-card__main">
              <p class="address-card__name">
                {{ selectedAddress.receiver }}
                <span>{{ selectedAddress.phone }}</span>
                <span v-if="selectedAddress.isDefault" class="address-card__default">默认</span>
              </p>
              <p class="address-card__line">{{ addressLine(selectedAddress) }}</p>
            </div>
            <AppIcon name="chevron-right" :size="17" />
          </button>

          <button v-else class="address-empty" type="button" @click="addressFormOpen = true">
            <AppIcon name="plus" :size="16" />
            添加一个收货地址
          </button>
        </section>

        <!-- Items -->
        <section class="panel">
          <header class="panel__head">
            <div>
              <p class="eyebrow">02 / ITEMS</p>
              <h2 class="panel__title serif">商品清单</h2>
            </div>
            <span class="panel__meta">{{ checkout.quantity }} 件</span>
          </header>

          <div class="checkout-items">
            <article v-for="item in checkout.items" :key="`${item.productId}-${item.specId}`" class="checkout-item">
              <div class="checkout-item__media">
                <img
                  :src="resolveImage(item.productImage)"
                  :alt="item.productName"
                  loading="lazy"
                  @error="handleImageError"
                />
              </div>
              <div class="checkout-item__info">
                <p class="checkout-item__name serif">{{ item.productName }}</p>
                <p class="checkout-item__spec">{{ item.specText }}</p>
                <p class="checkout-item__qty">数量 {{ item.quantity }}</p>
              </div>
              <span class="checkout-item__price">
                {{ formatPrice(toNumber(item.price) * item.quantity) }}
              </span>
            </article>
          </div>
        </section>

        <!-- Coupon -->
        <section class="panel">
          <header class="panel__head">
            <div>
              <p class="eyebrow">03 / COUPON</p>
              <h2 class="panel__title serif">优惠券</h2>
            </div>
            <button class="panel__action" @click="couponPickerOpen = true">选择优惠券</button>
          </header>

          <button class="coupon-row" type="button" @click="couponPickerOpen = true">
            <div class="coupon-row__left">
              <AppIcon name="ticket" :size="18" />
              <div>
                <p class="coupon-row__title">
                  {{ selectedCoupon ? selectedCoupon.activityName : '暂不使用优惠券' }}
                </p>
                <p class="coupon-row__sub">
                  <template v-if="selectedCoupon && selectedCoupon.usable">
                    本单可减 {{ formatPrice(selectedCoupon.discountAmount) }}
                  </template>
                  <template v-else-if="couponsLoading">正在查询可用优惠券…</template>
                  <template v-else-if="usableCoupons.length">
                    {{ usableCoupons.length }} 张可用
                  </template>
                  <template v-else>暂无可用优惠券</template>
                </p>
              </div>
            </div>
            <span class="coupon-row__action">
              {{ selectedCoupon ? '更换' : usableCoupons.length ? '去选择' : '查看' }}
              <AppIcon name="chevron-right" :size="15" />
            </span>
          </button>
        </section>

        <!-- Remark -->
        <section class="panel">
          <header class="panel__head">
            <div>
              <p class="eyebrow">04 / NOTE</p>
              <h2 class="panel__title serif">订单备注</h2>
            </div>
          </header>
          <label class="field">
            <span class="field__label">给店铺的话（选填）</span>
            <textarea
              v-model="remark"
              maxlength="200"
              placeholder="如包装要求、配送时间偏好等"
            />
          </label>
        </section>
      </section>

      <aside class="checkout__aside">
        <div class="order-summary">
          <p class="eyebrow">YOUR ORDER</p>
          <h2 class="order-summary__title serif">订单概览</h2>

          <dl class="order-summary__rows">
            <div>
              <dt>商品小计</dt>
              <dd>{{ formatPrice(checkout.goodsTotal) }}</dd>
            </div>
            <div>
              <dt>运费</dt>
              <dd>
                <template v-if="freightLoading">计算中…</template>
                <span v-else-if="!selectedAddressId" class="order-summary__muted">
                  选择地址后计算
                </span>
                <template v-else>{{ freight ? formatPrice(freight) : '免费' }}</template>
              </dd>
            </div>
            <div>
              <dt>优惠券</dt>
              <dd :class="{ 'is-discount': discount > 0 }">
                {{ discount > 0 ? `- ${formatPrice(discount)}` : '—' }}
              </dd>
            </div>
          </dl>

          <div class="order-summary__total">
            <span>应付合计</span>
            <strong>{{ formatPrice(total) }}</strong>
          </div>

          <button
            class="btn btn--primary btn--block"
            :disabled="submitting || freightLoading"
            @click="submitOrder"
          >
            {{ submitting ? '正在提交…' : '提交订单' }}
            <AppIcon name="arrow-right" :size="16" />
          </button>

          <p class="order-summary__note">
            提交订单即表示你已阅读并同意本站的购买与配送说明。付款后我们会尽快为你准备发货。
          </p>

          <div class="order-summary__secure">
            <AppIcon name="box" :size="16" />
            <span>发货前逐件检查 · 可回收包装</span>
          </div>
        </div>
      </aside>
    </div>

    <!-- Address picker -->
    <AppModal
      :open="addressPickerOpen"
      title="选择收货地址"
      eyebrow="DELIVERY ADDRESS"
      size="md"
      @close="addressPickerOpen = false"
    >
      <div v-if="addresses.length" class="address-list">
        <button
          v-for="address in addresses"
          :key="address.id"
          class="address-option"
          :class="{ 'is-active': address.id === selectedAddressId }"
          type="button"
          @click="pickAddress(address.id)"
        >
          <div>
            <p class="address-option__name">
              {{ address.receiver }}
              <span>{{ address.phone }}</span>
              <span v-if="address.isDefault" class="address-option__default">默认</span>
            </p>
            <p class="address-option__line">{{ addressLine(address) }}</p>
          </div>
          <span class="address-option__check" aria-hidden="true">
            <AppIcon v-if="address.id === selectedAddressId" name="check" :size="14" />
          </span>
        </button>
      </div>
      <p v-else class="muted">还没有收货地址，先添加一个吧。</p>

      <template #footer>
        <button class="btn btn--text" @click="addressFormOpen = true">
          <AppIcon name="plus" :size="14" />
          新增地址
        </button>
        <button class="btn btn--sm" @click="addressPickerOpen = false">完成</button>
      </template>
    </AppModal>

    <AddressModal
      :open="addressFormOpen"
      :address="null"
      @close="addressFormOpen = false"
      @saved="onAddressSaved"
    />

    <!-- Coupon picker -->
    <AppModal
      :open="couponPickerOpen"
      title="选择优惠券"
      eyebrow="COUPON"
      size="lg"
      @close="couponPickerOpen = false"
    >
      <div class="coupon-picker__head">
        <p class="muted">
          {{ usableCoupons.length ? `${usableCoupons.length} 张可用于本单` : '本单暂无可用优惠券' }}
        </p>
        <button class="coupon-picker__none" @click="clearCoupon">
          {{ selectedCouponId ? '不使用优惠券' : '当前未使用' }}
        </button>
      </div>

      <div v-if="couponsLoading" class="coupon-picker__loading">
        <div class="skeleton" style="height: 118px" />
        <div class="skeleton" style="height: 118px" />
      </div>

      <div v-else-if="coupons.length" class="coupon-picker__list">
        <CouponTicket
          v-for="coupon in coupons"
          :key="coupon.couponUserId"
          :coupon="coupon"
          mode="select"
          :selected="selectedCouponId === coupon.couponUserId"
          @select="selectCoupon(coupon)"
        />
      </div>

      <p v-else class="coupon-picker__empty">
        结算时自动筛选可用优惠券。去
        <RouterLink to="/coupons" @click="couponPickerOpen = false">领券中心</RouterLink>
        看看有没有新的礼遇。
      </p>
    </AppModal>
  </div>
</template>

<style scoped>
.checkout {
  padding-bottom: clamp(48px, 7vw, 100px);
}

.checkout__head {
  padding: clamp(44px, 6vw, 82px) 0 clamp(28px, 4vw, 46px);
}

.checkout__head-index {
  margin-right: 14px;
  color: var(--accent);
}

.checkout__title {
  margin-top: 14px;
  font-size: clamp(44px, 7vw, 84px);
  line-height: 1;
  letter-spacing: -0.03em;
}

.steps {
  display: flex;
  align-items: center;
  gap: 0;
  margin-top: 34px;
  border-top: 1px solid var(--line);
}

.steps li {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 14px 26px 0 0;
  color: var(--muted-light);
  font-size: 10px;
  letter-spacing: 0.14em;
  text-transform: uppercase;
}

.steps li + li {
  padding-left: 26px;
  border-left: 1px solid var(--line);
}

.steps li span {
  font-family: var(--font-serif);
  font-size: 10px;
}

.steps li.is-current {
  color: var(--ink);
}

.steps li.is-done {
  color: var(--muted);
}

.checkout__layout {
  display: grid;
  grid-template-columns: minmax(0, 1.5fr) minmax(300px, 0.58fr);
  gap: clamp(32px, 5vw, 80px);
  align-items: start;
}

.checkout__main {
  min-width: 0;
}

.panel {
  padding-bottom: 30px;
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
  margin-bottom: 20px;
}

.panel__title {
  margin-top: 8px;
  font-size: clamp(24px, 2.4vw, 31px);
  line-height: 1.2;
}

.panel__meta {
  color: var(--muted);
  font-size: 11px;
  letter-spacing: 0.08em;
}

.panel__action {
  padding-bottom: 3px;
  border-bottom: 1px solid var(--line-strong);
  color: var(--muted);
  font-size: 10px;
  letter-spacing: 0.12em;
  transition:
    color 0.25s var(--ease),
    border-color 0.25s var(--ease);
}

.panel__action:hover {
  border-color: var(--ink);
  color: var(--ink);
}

/* Address */

.address-card {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 20px;
  width: 100%;
  padding: 20px 22px;
  border: 1px solid var(--line);
  background: var(--paper-soft);
  text-align: left;
  transition: border-color 0.25s var(--ease);
}

.address-card:hover {
  border-color: var(--line-strong);
}

.address-card__name {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 10px;
  color: var(--ink);
  font-size: 13px;
}

.address-card__name span {
  color: var(--muted);
  font-size: 11px;
}

.address-card__default {
  padding: 1px 6px;
  border: 1px solid var(--accent-soft);
  color: var(--accent) !important;
  font-size: 8.5px !important;
  letter-spacing: 0.08em;
}

.address-card__line {
  margin-top: 6px;
  color: var(--muted);
  font-size: 12px;
  line-height: 1.7;
}

.address-empty {
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  padding: 24px;
  border: 1px dashed var(--line-strong);
  color: var(--muted);
  font-size: 12px;
  transition:
    border-color 0.25s var(--ease),
    color 0.25s var(--ease);
}

.address-empty:hover {
  border-color: var(--ink);
  color: var(--ink);
}

.address-skeleton {
  padding: 22px;
  border: 1px solid var(--line);
}

/* Items */

.checkout-items {
  border-top: 1px solid var(--line);
}

.checkout-item {
  display: grid;
  grid-template-columns: 68px minmax(0, 1fr) auto;
  gap: 16px;
  align-items: center;
  padding: 16px 0;
  border-bottom: 1px solid var(--line);
}

.checkout-item:last-child {
  border-bottom: 0;
}

.checkout-item__media {
  width: 68px;
  aspect-ratio: 4 / 5;
  overflow: hidden;
  background: var(--paper-deep);
}

.checkout-item__media img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.checkout-item__name {
  font-size: 17px;
  line-height: 1.3;
}

.checkout-item__spec {
  margin-top: 4px;
  color: var(--muted);
  font-size: 10.5px;
}

.checkout-item__qty {
  margin-top: 3px;
  color: var(--muted-light);
  font-size: 9.5px;
}

.checkout-item__price {
  font-family: var(--font-serif);
  font-size: 16px;
}

/* Coupon */

.coupon-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 20px;
  width: 100%;
  padding: 18px 20px;
  border: 1px solid var(--line);
  text-align: left;
  transition: border-color 0.25s var(--ease);
}

.coupon-row:hover {
  border-color: var(--line-strong);
}

.coupon-row__left {
  display: flex;
  align-items: center;
  gap: 14px;
  color: var(--accent);
}

.coupon-row__title {
  color: var(--ink);
  font-size: 12.5px;
}

.coupon-row__sub {
  margin-top: 3px;
  color: var(--muted);
  font-size: 10.5px;
}

.coupon-row__action {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  color: var(--muted);
  font-size: 10px;
  letter-spacing: 0.06em;
}

/* Summary */

.checkout__aside {
  min-width: 0;
}

.order-summary {
  position: sticky;
  top: calc(var(--header-h) + 28px);
  padding: 26px;
  border: 1px solid var(--line);
  background: var(--paper-soft);
}

.order-summary__title {
  margin-top: 10px;
  font-size: 30px;
  line-height: 1.15;
}

.order-summary__rows {
  margin: 24px 0;
  padding: 18px 0;
  border-top: 1px solid var(--line);
  border-bottom: 1px solid var(--line);
}

.order-summary__rows > div {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 5px 0;
  font-size: 12px;
}

.order-summary__rows dt {
  color: var(--muted);
}

.order-summary__rows dd {
  margin: 0;
  color: var(--ink-soft);
}

.order-summary__rows dd.is-discount {
  color: var(--accent);
}

.order-summary__muted {
  color: var(--muted-light);
  font-size: 11px;
}

.order-summary__total {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 22px;
}

.order-summary__total span {
  font-size: 11px;
  letter-spacing: 0.12em;
  text-transform: uppercase;
}

.order-summary__total strong {
  font-family: var(--font-serif);
  font-size: 32px;
  font-weight: 400;
}

.order-summary__note {
  margin-top: 16px;
  color: var(--muted);
  font-size: 10px;
  line-height: 1.7;
}

.order-summary__secure {
  display: flex;
  align-items: center;
  gap: 9px;
  margin-top: 20px;
  padding-top: 16px;
  border-top: 1px solid var(--line);
  color: var(--muted-light);
  font-size: 9.5px;
  letter-spacing: 0.04em;
}

/* Pickers */

.address-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.address-option {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 18px;
  width: 100%;
  padding: 15px 17px;
  border: 1px solid var(--line);
  text-align: left;
  transition: border-color 0.25s var(--ease);
}

.address-option:hover,
.address-option.is-active {
  border-color: var(--ink);
}

.address-option__name {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 10px;
  font-size: 12.5px;
}

.address-option__name span {
  color: var(--muted);
  font-size: 10.5px;
}

.address-option__default {
  padding: 1px 6px;
  border: 1px solid var(--accent-soft);
  color: var(--accent) !important;
  font-size: 8.5px !important;
}

.address-option__line {
  margin-top: 5px;
  color: var(--muted);
  font-size: 11.5px;
  line-height: 1.65;
}

.address-option__check {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 20px;
  height: 20px;
  flex: 0 0 auto;
  border: 1px solid var(--line-strong);
  border-radius: 50%;
  color: var(--paper-soft);
}

.address-option.is-active .address-option__check {
  border-color: var(--ink);
  background: var(--ink);
}

.coupon-picker__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 20px;
  margin-bottom: 18px;
  font-size: 11.5px;
}

.coupon-picker__none {
  color: var(--muted);
  font-size: 10.5px;
  text-decoration: underline;
  text-underline-offset: 4px;
}

.coupon-picker__none:hover {
  color: var(--ink);
}

.coupon-picker__list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.coupon-picker__loading {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.coupon-picker__empty {
  padding: 30px 0;
  color: var(--muted);
  font-size: 12px;
  text-align: center;
}

.coupon-picker__empty a {
  color: var(--ink);
  border-bottom: 1px solid currentColor;
}

@media (max-width: 980px) {
  .checkout__layout {
    grid-template-columns: 1fr;
  }

  .order-summary {
    position: static;
  }
}

@media (max-width: 600px) {
  .steps li {
    flex: 1;
    padding-right: 0;
    font-size: 9px;
    letter-spacing: 0.06em;
  }

  .steps li + li {
    padding-left: 12px;
  }

  .steps li span {
    display: none;
  }

  .panel__head {
    align-items: flex-start;
    flex-direction: column;
    gap: 10px;
  }

  .address-card {
    align-items: flex-start;
  }

  .checkout-item {
    grid-template-columns: 56px minmax(0, 1fr);
  }

  .checkout-item__media {
    width: 56px;
  }

  .checkout-item__price {
    grid-column: 2;
    font-size: 15px;
  }
}
</style>
