<script setup lang="ts">
import AppIcon from '@/components/common/AppIcon.vue'

const year = new Date().getFullYear()

const columns = [
  {
    title: '商店',
    links: [
      { label: '全部商品', to: '/shop' },
      { label: '领券中心', to: '/coupons' },
      { label: '关于我们', to: '/about' },
    ],
  },
  {
    title: '账户',
    links: [
      { label: '我的订单', to: '/orders' },
      { label: '我的收藏', to: '/account?tab=collections' },
      { label: '收货地址', to: '/account?tab=addresses' },
    ],
  },
  {
    title: '服务',
    links: [
      { label: '配送与退换', to: '/about#care' },
      { label: '隐私说明', to: '/about#privacy' },
      { label: '意见反馈', to: '/about#feedback' },
    ],
  },
]

function scrollToTop() {
  window.scrollTo({ top: 0, behavior: 'smooth' })
}
</script>

<template>
  <footer class="footer">
    <div class="container">
      <div class="footer__top">
        <div class="footer__brand">
          <span class="eyebrow eyebrow--ink">STAR SHOP</span>
          <p class="footer__statement display">
            为安静的日常，
            <br />
            甄选好物。
          </p>
          <p class="footer__note">
            我们相信，日常使用的好物会悄悄影响生活的节奏。慢慢挑选，认真生活。
          </p>
        </div>

        <div v-for="column in columns" :key="column.title" class="footer__column">
          <h3 class="footer__column-title">{{ column.title }}</h3>
          <RouterLink v-for="link in column.links" :key="link.label" :to="link.to">
            {{ link.label }}
          </RouterLink>
        </div>
      </div>

      <div class="footer__wordmark" aria-hidden="true">
        <span>STAR</span>
        <span class="footer__wordmark-star">✦</span>
        <span>SHOP</span>
      </div>

      <div class="footer__bottom">
        <p>© {{ year }} STAR SHOP. ALL RIGHTS RESERVED.</p>
        <button class="footer__top-link" @click="scrollToTop">
          回到顶部
          <AppIcon name="arrow-right" :size="14" />
        </button>
      </div>
    </div>
  </footer>
</template>

<style scoped>
.footer {
  margin-top: clamp(64px, 9vw, 130px);
  padding: clamp(54px, 7vw, 96px) 0 26px;
  background: var(--ink);
  color: var(--paper-soft);
}

.footer .eyebrow {
  color: rgba(250, 247, 240, 0.45);
}

.footer__top {
  display: grid;
  grid-template-columns: 1.5fr repeat(3, 0.65fr);
  gap: clamp(32px, 5vw, 80px);
}

.footer__statement {
  margin-top: 22px;
  font-size: clamp(34px, 4.6vw, 62px);
  line-height: 1.08;
  letter-spacing: -0.02em;
}

.footer__note {
  max-width: 360px;
  margin-top: 22px;
  color: rgba(250, 247, 240, 0.48);
  font-size: 12.5px;
  line-height: 1.85;
}

.footer__column {
  display: flex;
  flex-direction: column;
  gap: 11px;
  padding-top: 4px;
}

.footer__column-title {
  margin-bottom: 8px;
  color: rgba(250, 247, 240, 0.42);
  font-size: 10px;
  font-weight: 500;
  letter-spacing: 0.2em;
  text-transform: uppercase;
}

.footer__column a {
  width: fit-content;
  color: rgba(250, 247, 240, 0.78);
  font-size: 12.5px;
  transition: color 0.25s var(--ease);
}

.footer__column a:hover {
  color: var(--paper-soft);
}

.footer__wordmark {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: clamp(12px, 2.4vw, 36px);
  margin-top: clamp(60px, 9vw, 120px);
  padding: 26px 0;
  border-top: 1px solid rgba(250, 247, 240, 0.14);
  border-bottom: 1px solid rgba(250, 247, 240, 0.14);
  font-family: var(--font-serif);
  font-size: clamp(44px, 10.5vw, 150px);
  line-height: 1;
  letter-spacing: 0.04em;
  color: rgba(250, 247, 240, 0.92);
}

.footer__wordmark-star {
  color: var(--accent-soft);
  font-size: 0.42em;
  transform: translateY(-0.08em);
}

.footer__bottom {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 24px;
  padding-top: 22px;
  color: rgba(250, 247, 240, 0.38);
  font-size: 9.5px;
  letter-spacing: 0.16em;
  text-transform: uppercase;
}

.footer__top-link {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  color: rgba(250, 247, 240, 0.55);
  font-size: 9.5px;
  letter-spacing: 0.16em;
  text-transform: uppercase;
  transition: color 0.25s var(--ease);
}

.footer__top-link :deep(svg) {
  transform: rotate(-90deg);
}

.footer__top-link:hover {
  color: var(--paper-soft);
}

@media (max-width: 900px) {
  .footer__top {
    grid-template-columns: 1fr 1fr;
  }

  .footer__brand {
    grid-column: 1 / -1;
  }
}

@media (max-width: 560px) {
  .footer__top {
    grid-template-columns: 1fr;
  }

  .footer__bottom {
    flex-direction: column;
    align-items: flex-start;
    gap: 14px;
  }
}
</style>
