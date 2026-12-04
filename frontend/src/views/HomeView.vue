<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { api } from '@/api'
import type { Banner, Category, FactoryInfo, Notice, SimpleProduct } from '@/api/types'
import {
  mockAbout,
  mockBanners,
  mockCategories,
  mockNotices,
  mockProducts,
} from '@/mocks/data'
import { formatDateDot } from '@/utils/format'
import { handleImageError, resolveImage } from '@/utils/image'
import AppIcon from '@/components/common/AppIcon.vue'
import SectionHeading from '@/components/common/SectionHeading.vue'
import ProductCard from '@/components/product/ProductCard.vue'

const banners = ref<Banner[]>([])
const categories = ref<Category[]>([])
const products = ref<SimpleProduct[]>([])
const notices = ref<Notice[]>([])
const about = ref<FactoryInfo | null>(null)
const loadingProducts = ref(true)
const mocked = ref(false)
const activeBanner = ref(0)
const storyImageFailed = ref(false)

const storyImage = computed(() =>
  storyImageFailed.value
    ? '/mock/story.svg'
    : resolveImage(about.value?.image || mockAbout.image),
)

function onStoryImageError() {
  storyImageFailed.value = true
}

let bannerTimer: number | undefined

const displayBanners = computed(() => (banners.value.length ? banners.value : mockBanners))
const displayCategories = computed(() =>
  (categories.value.length ? categories.value : mockCategories).slice(0, 4),
)
const displayProducts = computed(() =>
  products.value.length ? products.value : mockProducts.slice(0, 8),
)
const displayNotices = computed(() => (notices.value.length ? notices.value : mockNotices).slice(0, 3))

const storyText = computed(() => {
  const intro = about.value?.introduction || mockAbout.introduction || ''
  return intro
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .slice(0, 2)
})

const marqueeItems = [
  '认真甄选',
  '品质优先',
  '经得起时间',
  '从工厂到日常',
  '简单生活',
]

function startBannerTimer() {
  stopBannerTimer()
  if (displayBanners.value.length <= 1) return
  bannerTimer = window.setInterval(() => {
    activeBanner.value = (activeBanner.value + 1) % displayBanners.value.length
  }, 6500)
}

function stopBannerTimer() {
  if (bannerTimer) {
    window.clearInterval(bannerTimer)
    bannerTimer = undefined
  }
}

function goBanner(delta: number) {
  const length = displayBanners.value.length
  if (!length) return
  activeBanner.value = (activeBanner.value + delta + length) % length
  startBannerTimer()
}

function pickBanner(index: number) {
  activeBanner.value = index
  startBannerTimer()
}

async function loadHome() {
  const bannerTask = api.banner
    .list()
    .then((data) => {
      banners.value = Array.isArray(data) ? data.filter((item) => item.imageUrl) : []
      if (!banners.value.length) mocked.value = true
    })
    .catch(() => {
      mocked.value = true
    })
    .finally(() => {
      startBannerTimer()
    })

  const categoryTask = api.category
    .tree()
    .then((data) => {
      categories.value = data || []
      if (!categories.value.length) mocked.value = true
    })
    .catch(() => {
      mocked.value = true
    })

  const productTask = api.product
    .hot(8)
    .then((data) => {
      products.value = data || []
      if (!products.value.length) mocked.value = true
    })
    .catch(() => {
      mocked.value = true
    })
    .finally(() => {
      loadingProducts.value = false
    })

  const noticeTask = api.notice
    .latest(3)
    .then((data) => {
      notices.value = data || []
      if (!notices.value.length) mocked.value = true
    })
    .catch(() => {
      mocked.value = true
    })

  const aboutTask = api.about
    .info()
    .then((data) => {
      about.value = data || null
      if (!data) mocked.value = true
    })
    .catch(() => {
      mocked.value = true
    })

  await Promise.allSettled([bannerTask, categoryTask, productTask, noticeTask, aboutTask])
}

onMounted(loadHome)
onBeforeUnmount(stopBannerTimer)

watch(
  () => displayBanners.value.length,
  () => {
    if (activeBanner.value >= displayBanners.value.length) activeBanner.value = 0
    startBannerTimer()
  },
)
</script>

<template>
  <div class="home">
    <!-- Hero -->
    <section class="hero" aria-label="精选推荐">
      <div class="hero__media">
        <img
          v-for="(banner, index) in displayBanners"
          :key="banner.id"
          :src="resolveImage(banner.imageUrl)"
          :alt="banner.title || 'STAR SHOP 精选'"
          class="hero__image"
          :class="{ 'is-active': index === activeBanner }"
          :loading="index === 0 ? 'eager' : 'lazy'"
          @error="handleImageError"
        />
      </div>
      <div class="hero__shade" aria-hidden="true" />

      <div class="hero__inner container">
        <div class="hero__panel">
          <p class="eyebrow">STAR SHOP · CURATED OBJECTS</p>
          <h1 class="hero__title display">
            让日常，
            <br />
            <em>回归质感。</em>
          </h1>
          <p class="hero__sub">
            为安静的居所，挑选经得起时间的好物。<br />
            每一件好物，都有它的来处。
          </p>
          <div class="hero__actions">
            <RouterLink to="/shop" class="btn btn--primary">
              探索本季精选
              <AppIcon name="arrow-right" :size="16" />
            </RouterLink>
            <RouterLink to="/about" class="hero__secondary">
              阅读品牌故事
            </RouterLink>
          </div>
          <p class="hero__caption">2026 · 本季精选</p>
        </div>

        <div class="hero__controls">
          <div class="hero__dots">
            <button
              v-for="(banner, index) in displayBanners"
              :key="banner.id"
              class="hero__dot"
              :class="{ 'is-active': index === activeBanner }"
              :aria-label="`查看第 ${index + 1} 张`"
              @click="pickBanner(index)"
            />
          </div>
          <span class="hero__count">
            {{ String(activeBanner + 1).padStart(2, '0') }} /
            {{ String(displayBanners.length).padStart(2, '0') }}
          </span>
          <div class="hero__arrows">
            <button aria-label="上一张" @click="goBanner(-1)">
              <AppIcon name="arrow-left" :size="17" />
            </button>
            <button aria-label="下一张" @click="goBanner(1)">
              <AppIcon name="arrow-right" :size="17" />
            </button>
          </div>
        </div>
      </div>
    </section>

    <!-- Marquee -->
    <div class="marquee" aria-hidden="true">
      <div class="marquee__track">
        <div v-for="copy in 2" :key="copy" class="marquee__group">
          <template v-for="item in marqueeItems" :key="`${copy}-${item}`">
            <span class="marquee__item">{{ item }}</span>
            <span class="marquee__star">✦</span>
          </template>
        </div>
      </div>
    </div>

    <!-- Categories -->
    <section class="section category-section">
      <div class="container">
        <SectionHeading
          index="01"
          kicker="CATEGORIES"
          title="按心意，慢慢逛。"
          description="从一件日常好物开始，找到适合当下的选择。"
          link-text="查看全部"
          link-to="/shop"
        />
        <div class="category-grid">
          <RouterLink
            v-for="(category, index) in displayCategories"
            :key="category.id"
            :to="{ path: '/shop', query: { categoryId: category.id, isFirstCategoryId: 'true' } }"
            class="category-card"
          >
            <div class="category-card__top">
              <span class="category-card__index">0{{ index + 1 }}</span>
              <AppIcon name="arrow-right" :size="17" class="category-card__arrow" />
            </div>
            <h3 class="category-card__name serif">{{ category.name }}</h3>
            <p v-if="category.children?.length" class="category-card__children">
              {{ category.children.map((child) => child.name).join(' · ') }}
            </p>
          </RouterLink>
        </div>
      </div>
    </section>

    <!-- Featured products -->
    <section class="section section--flush-top">
      <div class="container">
        <SectionHeading
          index="02"
          kicker="SELECTED"
          title="好物有温度，生活有回声。"
          description="本季我们挑选了八件日常好物，它们不喧哗，但经得起长时间的相处。"
          link-text="查看全部商品"
          link-to="/shop"
        >
          <template #aside>
            <span v-if="mocked" class="demo-chip">演示数据</span>
          </template>
        </SectionHeading>

        <div v-if="loadingProducts" class="product-grid">
          <div v-for="index in 8" :key="index" class="product-skeleton">
            <div class="product-skeleton__image skeleton" />
            <div class="product-skeleton__line skeleton" />
          </div>
        </div>
        <div v-else class="product-grid">
          <div
            v-for="(product, index) in displayProducts"
            :key="product.id"
            v-reveal="index * 45"
          >
            <ProductCard :product="product" />
          </div>
        </div>
      </div>
    </section>

    <!-- Story -->
    <section class="section story">
      <div class="container story__inner">
        <div class="story__media" v-reveal>
          <img
            :src="storyImage"
            :alt="about?.factoryName || 'STAR SHOP 品牌'"
            loading="lazy"
            @error="onStoryImageError"
          />
          <span class="story__media-tag">ATELIER / 工坊</span>
        </div>
        <div class="story__content" v-reveal="120">
          <p class="eyebrow">
            <span class="story__index">03</span>
            OUR STORY
          </p>
          <h2 class="story__title serif">
            从工厂到日常，
            <br />
            只挑经得起相处的东西。
          </h2>
          <div class="story__text">
            <p v-for="(paragraph, index) in storyText" :key="index">{{ paragraph }}</p>
          </div>
          <ul class="story__values">
            <li><span>01</span>认真挑选</li>
            <li><span>02</span>品质优先</li>
            <li><span>03</span>经得起时间</li>
          </ul>
          <RouterLink to="/about" class="underline-link">
            了解我们
            <AppIcon name="arrow-right" :size="15" />
          </RouterLink>
        </div>
      </div>
    </section>

    <!-- Coupon CTA -->
    <section class="coupon-band">
      <div class="container coupon-band__inner">
        <div class="coupon-band__mark" aria-hidden="true">✦</div>
        <div class="coupon-band__content">
          <p class="eyebrow">A SMALL GIFT</p>
          <h2 class="coupon-band__title display">新客礼遇，<em>从一张券开始。</em></h2>
          <p class="coupon-band__desc">领取专属优惠券，在结算时使用。数量有限，领完即止。</p>
        </div>
        <RouterLink to="/coupons" class="btn btn--light">
          前往领券中心
          <AppIcon name="arrow-right" :size="16" />
        </RouterLink>
      </div>
    </section>

    <!-- Notes -->
    <section class="section notes">
      <div class="container">
        <SectionHeading
          index="04"
          kicker="NOTES"
          title="一些近况。"
          description="来自店铺与工坊的短讯。"
        />
        <div class="note-list">
          <article v-for="(notice, index) in displayNotices" :key="notice.id" class="note-row">
            <div class="note-row__meta">
              <span>{{ String(index + 1).padStart(2, '0') }}</span>
              <time>{{ formatDateDot(notice.createTime) }}</time>
            </div>
            <h3 class="note-row__title serif">{{ notice.title }}</h3>
            <p class="note-row__text">{{ notice.content }}</p>
          </article>
        </div>
      </div>
    </section>
  </div>
</template>

<style scoped>
/* ---------- Hero ---------- */

.hero {
  position: relative;
  min-height: clamp(600px, 80vh, 860px);
  overflow: hidden;
  background: var(--paper-deep);
}

.hero__media,
.hero__shade {
  position: absolute;
  inset: 0;
}

.hero__image {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  opacity: 0;
  filter: saturate(0.86) contrast(0.97);
  transform: scale(1.02);
  transition:
    opacity 1.2s var(--ease),
    transform 7s var(--ease-slow);
}

.hero__image.is-active {
  opacity: 1;
  transform: scale(1.06);
}

.hero__shade {
  background:
    linear-gradient(
      90deg,
      rgba(242, 238, 230, 0.97) 0%,
      rgba(242, 238, 230, 0.92) 26%,
      rgba(242, 238, 230, 0.58) 48%,
      rgba(242, 238, 230, 0) 72%
    ),
    linear-gradient(180deg, rgba(23, 22, 19, 0.06) 0%, transparent 26%, rgba(23, 22, 19, 0.12) 100%);
}

.hero__inner {
  position: relative;
  display: flex;
  align-items: center;
  min-height: clamp(600px, 80vh, 860px);
  padding: 60px 0 100px;
}

.hero__panel {
  max-width: 560px;
}

.hero__title {
  margin-top: 24px;
  font-size: clamp(54px, 7.4vw, 108px);
  line-height: 0.98;
  letter-spacing: -0.035em;
}

.hero__title em {
  color: var(--accent);
  font-style: italic;
}

.hero__sub {
  margin-top: 28px;
  color: var(--ink-soft);
  font-size: 14px;
  line-height: 1.9;
}

.hero__actions {
  display: flex;
  align-items: center;
  gap: 32px;
  margin-top: 40px;
}

.hero__secondary {
  padding-bottom: 4px;
  border-bottom: 1px solid var(--ink);
  font-size: 10.5px;
  letter-spacing: 0.18em;
  text-transform: uppercase;
  transition:
    color 0.25s var(--ease),
    border-color 0.25s var(--ease);
}

.hero__secondary:hover {
  border-color: var(--accent);
  color: var(--accent);
}

.hero__caption {
  margin-top: 36px;
  color: var(--muted);
  font-family: var(--font-serif);
  font-size: 13px;
  letter-spacing: 0.08em;
}

.hero__controls {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 36px;
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 26px;
}

.hero__dots {
  display: flex;
  align-items: center;
  gap: 8px;
}

.hero__dot {
  width: 26px;
  height: 2px;
  background: rgba(23, 22, 19, 0.22);
  transition: background 0.3s var(--ease);
}

.hero__dot.is-active {
  background: var(--ink);
}

.hero__count {
  color: var(--ink-soft);
  font-family: var(--font-serif);
  font-size: 11px;
  letter-spacing: 0.14em;
}

.hero__arrows {
  display: flex;
  border: 1px solid var(--line-strong);
}

.hero__arrows button {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 42px;
  height: 42px;
  color: var(--ink-soft);
  transition:
    background 0.3s var(--ease),
    color 0.3s var(--ease);
}

.hero__arrows button + button {
  border-left: 1px solid var(--line-strong);
}

.hero__arrows button:hover {
  background: var(--ink);
  color: var(--paper-soft);
}

/* ---------- Marquee ---------- */

.marquee {
  overflow: hidden;
  padding: 15px 0;
  border-bottom: 1px solid var(--line);
  background: var(--paper-soft);
}

.marquee__track {
  display: flex;
  width: max-content;
  animation: marquee-scroll 38s linear infinite;
}

.marquee:hover .marquee__track {
  animation-play-state: paused;
}

.marquee__group {
  display: flex;
  align-items: center;
  gap: 46px;
  padding-right: 46px;
}

.marquee__item {
  font-family: var(--font-serif);
  font-size: 12px;
  letter-spacing: 0.2em;
  color: var(--muted);
  white-space: nowrap;
}

.marquee__star {
  color: var(--accent-soft);
  font-size: 9px;
}

@keyframes marquee-scroll {
  to {
    transform: translateX(-50%);
  }
}

/* ---------- Categories ---------- */

.category-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 1px;
  border: 1px solid var(--line);
  background: var(--line);
}

.category-card {
  display: flex;
  flex-direction: column;
  min-height: 230px;
  padding: 26px;
  background: var(--paper);
  transition: background 0.4s var(--ease);
}

.category-card:hover {
  background: var(--paper-soft);
}

.category-card__top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  color: var(--muted);
}

.category-card__index {
  font-family: var(--font-serif);
  font-size: 11px;
  letter-spacing: 0.12em;
}

.category-card__arrow {
  transition: transform 0.35s var(--ease);
}

.category-card:hover .category-card__arrow {
  transform: translateX(5px);
  color: var(--ink);
}

.category-card__name {
  margin-top: auto;
  padding-top: 42px;
  font-size: clamp(22px, 2.3vw, 30px);
  line-height: 1.2;
}

.category-card__children {
  margin-top: 10px;
  color: var(--muted);
  font-size: 11.5px;
  letter-spacing: 0.06em;
}

/* ---------- Product skeleton ---------- */

.product-skeleton__image {
  aspect-ratio: 4 / 5;
}

.product-skeleton__line {
  height: 14px;
  margin-top: 16px;
  width: 64%;
}

/* ---------- Story ---------- */

.story {
  background: var(--paper-soft);
}

.story__inner {
  display: grid;
  grid-template-columns: 1.05fr 0.95fr;
  align-items: center;
  gap: clamp(36px, 6vw, 100px);
}

.story__media {
  position: relative;
  aspect-ratio: 5 / 4;
  overflow: hidden;
  background: var(--paper-deep);
}

.story__media img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: transform 1.2s var(--ease-slow);
}

.story__media:hover img {
  transform: scale(1.035);
}

.story__media-tag {
  position: absolute;
  top: 20px;
  left: 20px;
  padding: 7px 12px;
  background: rgba(250, 247, 240, 0.85);
  color: var(--ink-soft);
  font-size: 9px;
  letter-spacing: 0.2em;
  text-transform: uppercase;
  backdrop-filter: blur(6px);
}

.story__index {
  margin-right: 14px;
  color: var(--accent);
}

.story__title {
  margin-top: 18px;
  font-size: clamp(32px, 4vw, 52px);
  line-height: 1.12;
  letter-spacing: -0.02em;
}

.story__text {
  display: flex;
  flex-direction: column;
  gap: 14px;
  margin-top: 28px;
  color: var(--muted);
  font-size: 13.5px;
  line-height: 1.9;
}

.story__values {
  display: flex;
  flex-wrap: wrap;
  gap: 28px;
  margin: 32px 0 36px;
  padding: 20px 0;
  border-top: 1px solid var(--line);
  border-bottom: 1px solid var(--line);
}

.story__values li {
  display: flex;
  align-items: baseline;
  gap: 9px;
  font-size: 12px;
  color: var(--ink-soft);
}

.story__values span {
  color: var(--accent);
  font-family: var(--font-serif);
  font-size: 10px;
}

/* ---------- Coupon band ---------- */

.coupon-band {
  position: relative;
  overflow: hidden;
  background: var(--ink);
  color: var(--paper-soft);
}

.coupon-band::before,
.coupon-band::after {
  content: "";
  position: absolute;
  width: 340px;
  height: 340px;
  border: 1px solid rgba(250, 247, 240, 0.1);
  border-radius: 50%;
  pointer-events: none;
}

.coupon-band::before {
  top: -180px;
  right: 8%;
}

.coupon-band::after {
  bottom: -220px;
  left: 4%;
  width: 420px;
  height: 420px;
}

.coupon-band__inner {
  position: relative;
  display: flex;
  align-items: center;
  gap: clamp(24px, 5vw, 72px);
  padding-top: clamp(54px, 7vw, 88px);
  padding-bottom: clamp(54px, 7vw, 88px);
}

.coupon-band__mark {
  color: var(--accent-soft);
  font-size: clamp(36px, 5vw, 64px);
  line-height: 1;
}

.coupon-band__content {
  flex: 1;
}

.coupon-band .eyebrow {
  color: rgba(250, 247, 240, 0.45);
}

.coupon-band__title {
  margin-top: 16px;
  font-size: clamp(30px, 4.4vw, 56px);
  line-height: 1.08;
}

.coupon-band__title em {
  color: var(--accent-soft);
  font-style: italic;
}

.coupon-band__desc {
  margin-top: 14px;
  color: rgba(250, 247, 240, 0.5);
  font-size: 12.5px;
}

/* ---------- Notes ---------- */

.note-list {
  border-top: 1px solid var(--line);
}

.note-row {
  display: grid;
  grid-template-columns: 150px 0.9fr 1.3fr;
  gap: clamp(20px, 4vw, 64px);
  padding: 28px 0;
  border-bottom: 1px solid var(--line);
  transition: padding-left 0.35s var(--ease);
}

.note-row:hover {
  padding-left: 8px;
}

.note-row__meta {
  display: flex;
  flex-direction: column;
  gap: 4px;
  color: var(--muted);
  font-family: var(--font-serif);
  font-size: 11px;
  letter-spacing: 0.12em;
}

.note-row__meta span {
  color: var(--accent);
  font-size: 10px;
}

.note-row__title {
  font-size: clamp(20px, 2.2vw, 27px);
  line-height: 1.3;
  transition: color 0.3s var(--ease);
}

.note-row:hover .note-row__title {
  color: var(--accent);
}

.note-row__text {
  color: var(--muted);
  font-size: 12.5px;
  line-height: 1.85;
}

.demo-chip {
  padding: 5px 9px;
  border: 1px solid var(--line-strong);
  color: var(--muted);
  font-size: 9px;
  letter-spacing: 0.12em;
  text-transform: uppercase;
}

/* ---------- Responsive ---------- */

@media (max-width: 1000px) {
  .hero__shade {
    background:
      linear-gradient(
        90deg,
        rgba(242, 238, 230, 0.97) 0%,
        rgba(242, 238, 230, 0.9) 48%,
        rgba(242, 238, 230, 0.4) 100%
      ),
      linear-gradient(180deg, transparent 50%, rgba(23, 22, 19, 0.1) 100%);
  }

  .hero__panel {
    max-width: 500px;
  }

  .category-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .story__inner {
    grid-template-columns: 1fr;
  }

  .story__media {
    aspect-ratio: 16 / 10;
  }
}

@media (max-width: 860px) {
  .hero__inner {
    align-items: flex-end;
    padding-bottom: 120px;
  }

  .hero__controls {
    gap: 16px;
  }

  .hero__arrows {
    display: none;
  }

  .hero__actions {
    gap: 22px;
    margin-top: 30px;
  }

  .coupon-band__inner {
    flex-direction: column;
    align-items: flex-start;
    gap: 28px;
  }

  .note-row {
    grid-template-columns: 1fr;
    gap: 10px;
    padding: 22px 0;
  }

  .note-row__meta {
    flex-direction: row;
    gap: 14px;
  }
}

@media (max-width: 600px) {
  .hero {
    min-height: 78vh;
  }

  .hero__inner {
    min-height: 78vh;
    padding-bottom: 96px;
  }

  .hero__title {
    font-size: clamp(46px, 13vw, 64px);
  }

  .hero__sub {
    font-size: 13px;
  }

  .hero__sub br {
    display: none;
  }

  .hero__actions {
    flex-direction: column;
    align-items: flex-start;
    gap: 18px;
  }

  .hero__actions .btn {
    width: 100%;
  }

  .hero__shade {
    background: linear-gradient(
      180deg,
      rgba(242, 238, 230, 0.55) 0%,
      rgba(242, 238, 230, 0.88) 44%,
      rgba(242, 238, 230, 0.98) 100%
    );
  }

  .category-grid {
    grid-template-columns: 1fr;
  }

  .category-card {
    min-height: 170px;
    padding: 22px;
  }

  .category-card__name {
    padding-top: 28px;
  }

  .story__values {
    gap: 18px;
  }

  .story__values li {
    width: 45%;
  }

  .coupon-band__mark {
    display: none;
  }
}
</style>
