<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { api } from '@/api'
import type { Coupon } from '@/api/types'
import { useToastStore } from '@/stores/toast'
import AppIcon from '@/components/common/AppIcon.vue'
import EmptyState from '@/components/common/EmptyState.vue'
import CouponTicket from '@/components/coupon/CouponTicket.vue'

const toast = useToastStore()

const coupons = ref<Coupon[]>([])
const loading = ref(true)
const loadError = ref('')
const receivingId = ref<number | null>(null)

const availableCount = computed(() => coupons.value.filter((item) => item.canReceive).length)

async function loadCoupons() {
  loading.value = true
  loadError.value = ''
  try {
    const data = await api.coupon.list()
    coupons.value = data || []
  } catch (error) {
    loadError.value = (error as Error).message || '优惠券加载失败'
    coupons.value = []
  } finally {
    loading.value = false
  }
}

async function receive(coupon: Coupon) {
  if (receivingId.value !== null || !coupon.canReceive) return
  receivingId.value = coupon.id
  try {
    await api.coupon.receive(coupon.id)
    toast.success('优惠券已放入账户')
    await loadCoupons()
  } catch (error) {
    toast.error((error as Error).message || '领取失败')
  } finally {
    receivingId.value = null
  }
}

onMounted(loadCoupons)
</script>

<template>
  <div class="coupons">
    <header class="coupons__head">
      <div class="container coupons__head-inner">
        <div>
          <p class="eyebrow">
            <span class="coupons__head-index">STAR SHOP</span>
            COUPON CENTER
          </p>
          <h1 class="coupons__title serif">领券中心</h1>
          <p class="coupons__intro">
            一张小小的券，是与你相遇的理由。<br />
            领取后，在结算页选择使用。
          </p>
        </div>
        <div class="coupons__count">
          <span class="coupons__count-value serif">{{ availableCount }}</span>
          <span class="coupons__count-label">张可领取</span>
        </div>
      </div>
    </header>

    <div class="container">
      <div v-if="loading" class="coupons__grid">
        <div v-for="index in 4" :key="index" class="coupon-skeleton">
          <div class="skeleton" style="height: 138px" />
        </div>
      </div>

      <EmptyState
        v-else-if="loadError"
        title="优惠券暂时没有送达"
        description="可能是网络开了个小差，稍后再试一次。"
        action-label="重新加载"
        @action="loadCoupons"
      />

      <EmptyState
        v-else-if="!coupons.length"
        title="暂时没有可领取的优惠券"
        description="新的礼遇正在路上，先去看看本周的好物吧。"
        action-label="浏览全部商品"
        @action="$router.push('/shop')"
      />

      <template v-else>
        <div class="coupons__grid">
          <CouponTicket
            v-for="(coupon, index) in coupons"
            :key="coupon.id"
            v-reveal="index * 50"
            :coupon="coupon"
            mode="claim"
            @receive="receive(coupon)"
          />
        </div>

        <section class="coupon-notes">
          <div class="coupon-notes__head">
            <p class="eyebrow">HOW TO USE</p>
            <h2 class="serif">使用说明</h2>
          </div>
          <div class="coupon-notes__grid">
            <article>
              <span>01</span>
              <h3>先领取，后使用</h3>
              <p>优惠券领取后会放入你的账户，在结算页的「优惠券」一栏选择使用。</p>
            </article>
            <article>
              <span>02</span>
              <h3>每单限用一张</h3>
              <p>一笔订单只能使用一张优惠券，系统会自动筛选本单可用的券并计算优惠金额。</p>
            </article>
            <article>
              <span>03</span>
              <h3>有效期以券面为准</h3>
              <p>请在有效期内使用，过期后优惠券将自动失效。</p>
            </article>
          </div>
        </section>

        <section class="coupon-cta">
          <div>
            <p class="eyebrow">CONTINUE SHOPPING</p>
            <h2 class="serif">挑一件喜欢的，<br />让今天有一点不同。</h2>
          </div>
          <RouterLink to="/shop" class="btn">
            浏览全部商品
            <AppIcon name="arrow-right" :size="16" />
          </RouterLink>
        </section>
      </template>
    </div>
  </div>
</template>

<style scoped>
.coupons {
  padding-bottom: clamp(48px, 7vw, 100px);
}

.coupons__head {
  padding: clamp(44px, 6vw, 82px) 0 clamp(32px, 4vw, 52px);
}

.coupons__head-inner {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 32px;
}

.coupons__head-index {
  margin-right: 14px;
  color: var(--accent);
}

.coupons__title {
  margin-top: 14px;
  font-size: clamp(44px, 7vw, 84px);
  line-height: 1;
  letter-spacing: -0.03em;
}

.coupons__intro {
  margin-top: 18px;
  color: var(--muted);
  font-size: 13.5px;
  line-height: 1.9;
}

.coupons__count {
  display: flex;
  align-items: baseline;
  gap: 10px;
  padding-bottom: 6px;
}

.coupons__count-value {
  color: var(--accent);
  font-size: 34px;
  line-height: 1;
}

.coupons__count-label {
  color: var(--muted);
  font-size: 10px;
  letter-spacing: 0.08em;
}

.coupons__grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 16px;
}

.coupon-skeleton {
  border: 1px solid var(--line);
}

.coupon-notes {
  margin-top: clamp(56px, 8vw, 100px);
  padding-top: clamp(32px, 5vw, 54px);
  border-top: 1px solid var(--line);
}

.coupon-notes__head h2 {
  margin-top: 10px;
  font-size: clamp(28px, 3.4vw, 40px);
}

.coupon-notes__grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 1px;
  margin-top: 32px;
  border: 1px solid var(--line);
  background: var(--line);
}

.coupon-notes__grid article {
  padding: 26px;
  background: var(--paper);
}

.coupon-notes__grid span {
  color: var(--accent);
  font-family: var(--font-serif);
  font-size: 11px;
  letter-spacing: 0.1em;
}

.coupon-notes__grid h3 {
  margin-top: 26px;
  font-family: var(--font-serif);
  font-size: 21px;
  font-weight: 400;
}

.coupon-notes__grid p {
  margin-top: 10px;
  color: var(--muted);
  font-size: 12px;
  line-height: 1.85;
}

.coupon-cta {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 32px;
  margin-top: clamp(54px, 8vw, 96px);
  padding: 38px;
  border: 1px solid var(--line);
  background: var(--paper-soft);
}

.coupon-cta h2 {
  margin-top: 12px;
  font-size: clamp(26px, 3.4vw, 40px);
  line-height: 1.2;
}

@media (max-width: 860px) {
  .coupons__grid {
    grid-template-columns: 1fr;
  }

  .coupon-notes__grid {
    grid-template-columns: 1fr;
  }

  .coupon-cta {
    align-items: flex-start;
    flex-direction: column;
    padding: 26px;
  }
}

@media (max-width: 600px) {
  .coupons__head-inner {
    align-items: flex-start;
    flex-direction: column;
    gap: 18px;
  }

  .coupons__count {
    padding-bottom: 0;
  }
}
</style>
