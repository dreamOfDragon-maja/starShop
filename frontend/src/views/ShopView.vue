<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { api } from '@/api'
import type { Category, SimpleProduct } from '@/api/types'
import { mockCategories, mockCategoryProducts, mockProducts, mockSearchProducts } from '@/mocks/data'
import { useToastStore } from '@/stores/toast'
import EmptyState from '@/components/common/EmptyState.vue'
import AppIcon from '@/components/common/AppIcon.vue'
import ProductCard from '@/components/product/ProductCard.vue'

const route = useRoute()
const router = useRouter()
const toast = useToastStore()

const categories = ref<Category[]>([])
const products = ref<SimpleProduct[]>([])
const loading = ref(true)
const loadingMore = ref(false)
const mocked = ref(false)
const isEnd = ref(false)
const cursorSortValue = ref<string | undefined>()
const cursorSortId = ref<number | undefined>()
const nextBeginId = ref<number | undefined>()

const PAGE_SIZE = 24

const sortOptions = [
  { label: '推荐', value: 'default' },
  { label: '价格从低到高', value: 'priceAsc' },
  { label: '价格从高到低', value: 'priceDesc' },
  { label: '最新上架', value: 'newest' },
]

const keyword = computed(() => String(route.query.q || '').trim())
const categoryId = computed(() => {
  const raw = route.query.categoryId
  const value = Number(raw)
  return Number.isFinite(value) && value > 0 ? value : undefined
})
const sortType = computed(() => {
  const value = String(route.query.sort || 'default')
  return sortOptions.some((option) => option.value === value) ? value : 'default'
})

const allCategories = computed(() => (categories.value.length ? categories.value : mockCategories))

const activeCategory = computed(() => {
  if (!categoryId.value) return undefined
  for (const parent of allCategories.value) {
    if (parent.id === categoryId.value) return parent
    const child = parent.children?.find((item) => item.id === categoryId.value)
    if (child) return child
  }
  return undefined
})

const isFirstCategory = computed(() => {
  if (activeCategory.value) return activeCategory.value.parentId === 0
  return route.query.isFirstCategoryId === 'true'
})

const pageTitle = computed(() => {
  if (keyword.value) return `关于「${keyword.value}」`
  if (activeCategory.value) return activeCategory.value.name
  return '全部商品'
})

const pageEyebrow = computed(() => {
  if (keyword.value) return 'SEARCH RESULT'
  if (activeCategory.value) return 'THE COLLECTION'
  return 'THE COLLECTION'
})

const mode = computed<'search' | 'category' | 'all'>(() => {
  if (keyword.value) return 'search'
  if (categoryId.value) return 'category'
  return 'all'
})

function categoryLink(category: Category) {
  return {
    path: '/shop',
    query: {
      categoryId: category.id,
      isFirstCategoryId: category.parentId === 0 ? 'true' : 'false',
    },
  }
}

function isCategoryActive(id: number) {
  return categoryId.value === id
}

function changeSort(event: Event) {
  const value = (event.target as HTMLSelectElement).value
  const query: Record<string, string | string[]> = {}
  for (const [key, entry] of Object.entries(route.query)) {
    if (key !== 'sort' && entry !== undefined && entry !== null) {
      query[key] = entry as string | string[]
    }
  }
  if (value !== 'default') query.sort = value
  router.replace({ path: '/shop', query })
}

function changeCategoryMobile(event: Event) {
  const value = (event.target as HTMLSelectElement).value
  if (!value) {
    router.push({ path: '/shop', query: keyword.value ? { q: keyword.value } : {} })
    return
  }
  const found = allCategories.value.find((item) => String(item.id) === value)
  router.push({
    path: '/shop',
    query: {
      categoryId: value,
      isFirstCategoryId: found?.parentId === 0 ? 'true' : 'false',
    },
  })
}

function clearKeyword() {
  const query: Record<string, string | string[]> = {}
  for (const [key, entry] of Object.entries(route.query)) {
    if (key !== 'q' && entry !== undefined && entry !== null) {
      query[key] = entry as string | string[]
    }
  }
  router.push({ path: '/shop', query })
}

function mockFallback(): SimpleProduct[] {
  if (mode.value === 'search') return mockSearchProducts(keyword.value)
  if (mode.value === 'category') return mockCategoryProducts(categoryId.value, isFirstCategory.value)
  return mockProducts
}

async function loadCategories() {
  try {
    const data = await api.category.tree()
    categories.value = data || []
  } catch {
    categories.value = mockCategories
  }
}

async function loadProducts(reset = true) {
  if (reset) {
    loading.value = true
    products.value = []
    isEnd.value = false
    cursorSortValue.value = undefined
    cursorSortId.value = undefined
    nextBeginId.value = undefined
    mocked.value = false
  } else {
    loadingMore.value = true
  }

  try {
    if (mode.value === 'search') {
      const result = await api.product.search({
        sortType: sortType.value,
        keyword: keyword.value,
        querySize: PAGE_SIZE,
        sortValue: reset ? undefined : cursorSortValue.value,
        sortId: reset ? undefined : cursorSortId.value,
      })
      products.value = reset ? result.list || [] : [...products.value, ...(result.list || [])]
      cursorSortValue.value = result.cursorCommonEntity?.sortValue || undefined
      cursorSortId.value = result.cursorCommonEntity?.sortId || undefined
      isEnd.value = Boolean(result.isEnd)
    } else if (mode.value === 'category') {
      const result = await api.product.categoryList({
        sortType: sortType.value,
        categoryId: categoryId.value!,
        isFirstCategoryId: isFirstCategory.value,
        querySize: PAGE_SIZE,
        sortValue: reset ? undefined : cursorSortValue.value,
        sortId: reset ? undefined : cursorSortId.value,
      })
      products.value = reset ? result.list || [] : [...products.value, ...(result.list || [])]
      cursorSortValue.value = result.cursorCommonEntity?.sortValue || undefined
      cursorSortId.value = result.cursorCommonEntity?.sortId || undefined
      isEnd.value = Boolean(result.isEnd)
    } else {
      // beginId 传 0 让后端从商品 id 起点遍历；不传会随机取一段
      const result = await api.product.scroll(reset ? 0 : nextBeginId.value, PAGE_SIZE)
      products.value = reset ? result.list || [] : [...products.value, ...(result.list || [])]
      nextBeginId.value = result.simpleCursorCommonEntity?.sortId || undefined
      isEnd.value =
        Boolean(result.isEnd) || (result.list?.length || 0) < PAGE_SIZE || !nextBeginId.value
    }
  } catch {
    if (reset) {
      products.value = mockFallback()
      mocked.value = true
      isEnd.value = true
      toast.info('后端暂时不可用，当前展示演示数据')
    } else {
      toast.error('加载更多失败，请稍后重试')
    }
  } finally {
    loading.value = false
    loadingMore.value = false
  }
}

function loadMore() {
  if (loadingMore.value || isEnd.value) return
  loadProducts(false)
}

onMounted(async () => {
  loadCategories()
  await loadProducts(true)
})
</script>

<template>
  <div class="shop">
    <header class="shop__head">
      <div class="container">
        <p class="eyebrow">
          <span class="shop__head-index">STAR SHOP</span>
          {{ pageEyebrow }}
        </p>
        <h1 class="shop__title serif">{{ pageTitle }}</h1>
        <p class="shop__intro">
          {{
            keyword
              ? '我们从商品与描述中，找到了这些可能与你相遇的东西。'
              : '好物不喧哗，但会慢慢成为生活的一部分。'
          }}
        </p>
        <div v-if="keyword" class="shop__keyword">
          <span>搜索词</span>
          <strong>{{ keyword }}</strong>
          <button aria-label="清除搜索" @click="clearKeyword">
            <AppIcon name="close" :size="13" />
          </button>
        </div>
      </div>
    </header>

    <div class="container shop__layout">
      <aside class="shop__aside" aria-label="商品分类">
        <p class="shop__aside-title eyebrow">分类 / CATEGORIES</p>
        <nav class="shop__nav">
          <RouterLink
            to="/shop"
            class="shop__nav-link shop__nav-link--all"
            :class="{ 'is-active': !categoryId }"
          >
            全部商品
          </RouterLink>
          <div v-for="category in allCategories" :key="category.id" class="shop__nav-group">
            <RouterLink
              :to="categoryLink(category)"
              class="shop__nav-link"
              :class="{ 'is-active': isCategoryActive(category.id) }"
            >
              {{ category.name }}
            </RouterLink>
            <div v-if="category.children?.length" class="shop__nav-children">
              <RouterLink
                v-for="child in category.children"
                :key="child.id"
                :to="categoryLink(child)"
                class="shop__nav-child"
                :class="{ 'is-active': isCategoryActive(child.id) }"
              >
                {{ child.name }}
              </RouterLink>
            </div>
          </div>
        </nav>

        <div class="shop__aside-note">
          <p class="eyebrow">A NOTE</p>
          <p>不确定该选什么？从一件每天都会用到的小物开始。</p>
        </div>
      </aside>

      <section class="shop__main">
        <div class="shop__toolbar">
          <div class="shop__toolbar-left">
            <span class="shop__count">已呈现 {{ products.length }} 件</span>
            <span v-if="mocked" class="shop__demo">演示数据</span>
          </div>

          <div class="shop__toolbar-right">
            <label class="shop__sort">
              <span class="sr-only">排序方式</span>
              <select
                v-if="mode !== 'all'"
                :value="sortType"
                class="shop__sort-select"
                @change="changeSort"
              >
                <option v-for="option in sortOptions" :key="option.value" :value="option.value">
                  {{ option.label }}
                </option>
              </select>
              <span v-else class="shop__sort-label">随机陈列</span>
              <AppIcon v-if="mode !== 'all'" name="chevron-down" :size="14" />
            </label>

            <button v-if="mode === 'all'" class="shop__shuffle" @click="loadProducts(true)">
              换一批
            </button>

            <label class="shop__mobile-category">
              <span class="sr-only">选择分类</span>
              <select :value="categoryId || ''" @change="changeCategoryMobile">
                <option value="">全部分类</option>
                <template v-for="category in allCategories" :key="category.id">
                  <option :value="category.id">{{ category.name }}</option>
                  <option
                    v-for="child in category.children || []"
                    :key="child.id"
                    :value="child.id"
                  >
                    {{ category.name }} / {{ child.name }}
                  </option>
                </template>
              </select>
              <AppIcon name="chevron-down" :size="14" />
            </label>
          </div>
        </div>

        <div v-if="loading" class="product-grid product-grid--three">
          <div v-for="index in 6" :key="index" class="shop-skeleton">
            <div class="shop-skeleton__image skeleton" />
            <div class="shop-skeleton__line skeleton" />
            <div class="shop-skeleton__line shop-skeleton__line--short skeleton" />
          </div>
        </div>

        <template v-else-if="products.length">
          <div class="product-grid product-grid--three">
            <div
              v-for="(product, index) in products"
              :key="`${product.id}-${index}`"
              v-reveal="(index % 6) * 40"
            >
              <ProductCard :product="product" />
            </div>
          </div>

          <div class="shop__more">
            <button
              v-if="!isEnd"
              class="btn btn--ghost"
              :disabled="loadingMore"
              @click="loadMore"
            >
              {{ loadingMore ? '加载中…' : '加载更多' }}
            </button>
            <p v-else class="shop__end">
              <span>✦</span>
              已经看到最后了
            </p>
          </div>
        </template>

        <EmptyState
          v-else
          title="没有找到相符的商品"
          description="换一个关键词，或者回到全部商品慢慢看看。"
          action-label="浏览全部商品"
          @action="router.push('/shop')"
        />
      </section>
    </div>
  </div>
</template>

<style scoped>
.shop {
  padding-bottom: clamp(48px, 8vw, 120px);
}

.shop__head {
  padding: clamp(48px, 7vw, 96px) 0 clamp(36px, 5vw, 64px);
}

.shop__head-index {
  margin-right: 14px;
  color: var(--accent);
}

.shop__title {
  margin-top: 18px;
  font-size: clamp(42px, 7vw, 88px);
  line-height: 1;
  letter-spacing: -0.03em;
}

.shop__intro {
  max-width: 480px;
  margin-top: 18px;
  color: var(--muted);
  font-size: 13.5px;
  line-height: 1.85;
}

.shop__keyword {
  display: inline-flex;
  align-items: center;
  gap: 14px;
  margin-top: 24px;
  padding: 8px 14px;
  border: 1px solid var(--line-strong);
  font-size: 11px;
  letter-spacing: 0.08em;
}

.shop__keyword span {
  color: var(--muted);
}

.shop__keyword strong {
  font-family: var(--font-serif);
  font-size: 15px;
  font-weight: 400;
}

.shop__keyword button {
  display: flex;
  color: var(--muted);
  transition: color 0.25s var(--ease);
}

.shop__keyword button:hover {
  color: var(--ink);
}

.shop__layout {
  display: grid;
  grid-template-columns: 210px minmax(0, 1fr);
  gap: clamp(32px, 5vw, 72px);
  align-items: start;
}

.shop__aside {
  position: sticky;
  top: calc(var(--header-h) + 28px);
}

.shop__aside-title {
  padding-bottom: 16px;
  border-bottom: 1px solid var(--line);
}

.shop__nav {
  display: flex;
  flex-direction: column;
  padding-top: 10px;
}

.shop__nav-link {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 9px 0;
  color: var(--muted);
  font-family: var(--font-serif);
  font-size: 16px;
  line-height: 1.5;
  transition:
    color 0.25s var(--ease),
    padding-left 0.25s var(--ease);
}

.shop__nav-link:hover,
.shop__nav-link.is-active {
  color: var(--ink);
}

.shop__nav-link.is-active {
  padding-left: 15px;
}

.shop__nav-link.is-active::before {
  content: "✦";
  position: absolute;
  left: 0;
  top: 50%;
  transform: translateY(-50%);
  color: var(--accent);
  font-size: 8px;
}

.shop__nav-link--all {
  font-size: 17px;
}

.shop__nav-link--all span {
  color: var(--muted-light);
  font-family: var(--font-sans);
  font-size: 9px;
  letter-spacing: 0.1em;
}

.shop__nav-group {
  padding: 4px 0 8px;
  border-top: 1px solid var(--line);
}

.shop__nav-group:first-of-type {
  border-top: 0;
}

.shop__nav-children {
  display: flex;
  flex-direction: column;
  gap: 2px;
  margin-left: 10px;
  padding-left: 12px;
  border-left: 1px solid var(--line);
}

.shop__nav-child {
  padding: 4px 0;
  color: var(--muted);
  font-size: 11.5px;
  letter-spacing: 0.04em;
  transition: color 0.25s var(--ease);
}

.shop__nav-child:hover,
.shop__nav-child.is-active {
  color: var(--accent);
}

.shop__aside-note {
  margin-top: 36px;
  padding-top: 20px;
  border-top: 1px solid var(--line);
  color: var(--muted);
  font-size: 11.5px;
  line-height: 1.8;
}

.shop__aside-note .eyebrow {
  margin-bottom: 8px;
}

.shop__toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 20px;
  min-height: 44px;
  margin-bottom: 28px;
  padding-bottom: 14px;
  border-bottom: 1px solid var(--line);
}

.shop__toolbar-left {
  display: flex;
  align-items: center;
  gap: 16px;
}

.shop__count {
  color: var(--muted);
  font-size: 11px;
  letter-spacing: 0.1em;
}

.shop__demo {
  padding: 3px 7px;
  border: 1px solid var(--line-strong);
  color: var(--muted);
  font-size: 8.5px;
  letter-spacing: 0.12em;
}

.shop__toolbar-right {
  display: flex;
  align-items: center;
  gap: 20px;
}

.shop__sort {
  position: relative;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  color: var(--ink-soft);
}

.shop__sort-select {
  appearance: none;
  padding: 0 2px;
  border: 0;
  background: transparent;
  color: inherit;
  font-size: 11px;
  letter-spacing: 0.08em;
  outline: none;
  cursor: pointer;
}

.shop__sort-label {
  font-size: 11px;
  letter-spacing: 0.08em;
  color: var(--muted);
}

.shop__shuffle {
  color: var(--muted);
  font-size: 10.5px;
  letter-spacing: 0.08em;
  text-decoration: underline;
  text-underline-offset: 4px;
  transition: color 0.25s var(--ease);
}

.shop__shuffle:hover {
  color: var(--ink);
}

.shop__mobile-category {
  display: none;
  position: relative;
  align-items: center;
  gap: 6px;
}

.shop__mobile-category select {
  appearance: none;
  padding: 6px 24px 6px 10px;
  border: 1px solid var(--line-strong);
  background: transparent;
  font-size: 11px;
  outline: none;
}

.shop__mobile-category :deep(svg) {
  position: absolute;
  right: 7px;
  pointer-events: none;
}

.shop__more {
  display: flex;
  justify-content: center;
  margin-top: clamp(40px, 6vw, 72px);
}

.shop__end {
  display: inline-flex;
  align-items: center;
  gap: 12px;
  color: var(--muted);
  font-family: var(--font-serif);
  font-size: 12px;
  letter-spacing: 0.14em;
}

.shop__end span {
  color: var(--accent-soft);
  font-size: 9px;
}

.shop-skeleton__image {
  aspect-ratio: 4 / 5;
}

.shop-skeleton__line {
  height: 13px;
  width: 62%;
  margin-top: 16px;
}

.shop-skeleton__line--short {
  width: 38%;
  margin-top: 9px;
}

@media (max-width: 960px) {
  .shop__layout {
    grid-template-columns: 1fr;
  }

  .shop__aside {
    display: none;
  }

  .shop__mobile-category {
    display: inline-flex;
  }
}

@media (max-width: 600px) {
  .shop__head {
    padding-top: 36px;
  }

  .shop__toolbar {
    align-items: flex-start;
    flex-direction: column;
    gap: 12px;
  }

  .shop__toolbar-right {
    width: 100%;
    justify-content: space-between;
  }

  .shop__toolbar-left {
    width: 100%;
    justify-content: space-between;
  }
}
</style>
