<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { api } from '@/api'
import type {
  AppendComment,
  FirstComment,
  Product,
  ProductSpec,
  SecondComment,
  SimpleProduct,
} from '@/api/types'
import { mockComments, mockProducts } from '@/mocks/data'
import { useAuthStore } from '@/stores/auth'
import { useCartStore } from '@/stores/cart'
import { useCheckoutStore } from '@/stores/checkout'
import { useToastStore } from '@/stores/toast'
import { ApiError } from '@/api/http'
import { formatDate, formatPrice, splitImages, toNumber } from '@/utils/format'
import { handleImageError, imageList, resolveImage } from '@/utils/image'
import AppIcon from '@/components/common/AppIcon.vue'
import AppModal from '@/components/common/AppModal.vue'
import EmptyState from '@/components/common/EmptyState.vue'
import QuantityStepper from '@/components/common/QuantityStepper.vue'
import SectionHeading from '@/components/common/SectionHeading.vue'
import ProductCard from '@/components/product/ProductCard.vue'

const route = useRoute()
const router = useRouter()
const auth = useAuthStore()
const cartStore = useCartStore()
const checkoutStore = useCheckoutStore()
const toast = useToastStore()

const product = ref<Product | null>(null)
const loading = ref(true)
const loadFailed = ref(false)
const mocked = ref(false)
const activeImage = ref(0)
const selectedSpec = ref<ProductSpec | null>(null)
const quantity = ref(1)
const adding = ref(false)
const collecting = ref(false)
const lightbox = ref<string | null>(null)

const comments = ref<FirstComment[]>([])
const commentCount = ref(0)
const commentsLoading = ref(false)
const commentsEnd = ref(true)
const commentSort = ref<'default' | 'isGoodReview' | 'isAppendComment'>('default')
const commentCursorValue = ref<string | undefined>()
const commentCursorId = ref<number | undefined>()
const replyOpen = ref<Record<string, boolean>>({})
const replies = ref<Record<string, SecondComment[]>>({})
const replyLoading = ref<Record<string, boolean>>({})
const appendOpen = ref<Record<string, boolean>>({})
const appends = ref<Record<string, AppendComment | null>>({})
const appendLoading = ref<Record<string, boolean>>({})

const related = ref<SimpleProduct[]>([])

const productId = computed(() => String(route.params.id || ''))
const gallery = computed(() =>
  product.value ? imageList(product.value.image, product.value.imageUrls) : [],
)
const specs = computed(() => product.value?.specList || [])
const price = computed(() => selectedSpec.value?.price ?? product.value?.price ?? 0)
const stock = computed(() => selectedSpec.value?.stock ?? product.value?.stock ?? 0)
const canBuy = computed(() => Boolean(selectedSpec.value) && stock.value > 0)
const collected = computed(() => product.value?.isCollection === 1)
const commentImageList = (comment: FirstComment) => splitImages(comment.imageUrls)
const commentImages = (comment: FirstComment) => commentImageList(comment).map(resolveImage)

const averageRating = computed(() => {
  const values = comments.value
    .map((comment) => toNumber(comment.rating))
    .filter((value) => value > 0)
  if (!values.length) return null
  return (values.reduce((sum, value) => sum + value, 0) / values.length).toFixed(1)
})

const commentTabs = [
  { label: '全部', value: 'default' as const },
  { label: '好评', value: 'isGoodReview' as const },
  { label: '有追评', value: 'isAppendComment' as const },
]

watch(product, (next) => {
  if (!next) {
    selectedSpec.value = null
    return
  }
  const firstAvailable =
    next.specList?.find((spec) => spec.stock > 0) || next.specList?.[0] || null
  selectedSpec.value = firstAvailable
  quantity.value = 1
  activeImage.value = 0
})

watch(selectedSpec, () => {
  if (quantity.value > stock.value && stock.value > 0) quantity.value = stock.value
  if (quantity.value < 1) quantity.value = 1
})

function goLogin() {
  toast.info('请先登录')
  router.push({ path: '/login', query: { redirect: route.fullPath } })
}

function requireAuth() {
  if (auth.isAuthed) return true
  goLogin()
  return false
}

function selectSpec(spec: ProductSpec) {
  if (spec.stock <= 0) return
  selectedSpec.value = spec
}

async function loadProduct() {
  loading.value = true
  loadFailed.value = false
  try {
    const data = await api.product.detail(productId.value)
    if (!data) {
      loadFailed.value = true
      return
    }
    product.value = data
  } catch (error) {
    if (error instanceof ApiError && error.status && error.status < 500) {
      loadFailed.value = true
      return
    }
    const fallback = mockProducts.find((item) => String(item.id) === productId.value) || mockProducts[0]
    product.value = { ...fallback, id: Number(productId.value) || fallback.id }
    mocked.value = true
    toast.info('后端暂时不可用，当前展示演示商品')
  } finally {
    loading.value = false
  }
}

async function loadComments(reset = true) {
  if (!product.value) return
  if (reset) {
    commentsLoading.value = true
    comments.value = []
    commentsEnd.value = false
    commentCursorValue.value = undefined
    commentCursorId.value = undefined
  }
  try {
    const result = await api.comment.first(
      productId.value,
      commentSort.value,
      6,
      reset ? undefined : commentCursorValue.value,
      reset ? undefined : commentCursorId.value,
    )
    comments.value = reset ? result.list || [] : [...comments.value, ...(result.list || [])]
    commentCursorValue.value = result.cursorCommonEntity?.sortValue || undefined
    commentCursorId.value = result.cursorCommonEntity?.sortId || undefined
    commentsEnd.value = Boolean(result.isEnd)
  } catch (error) {
    if (reset && !(error instanceof ApiError && error.status && error.status < 500)) {
      comments.value = mockComments.map((comment) => ({
        ...comment,
        productId: productId.value,
      }))
      commentsEnd.value = true
    }
  } finally {
    commentsLoading.value = false
  }
}

async function loadCommentCount() {
  try {
    const data = await api.comment.count(productId.value)
    commentCount.value = toNumber(data)
  } catch {
    commentCount.value = comments.value.length
  }
}

async function loadRelated() {
  if (!product.value) return
  try {
    const data = await api.product.related(product.value.name, 4)
    related.value = (data || []).filter((item) => String(item.id) !== productId.value)
  } catch {
    related.value = mockProducts
      .filter((item) => String(item.id) !== productId.value)
      .slice(0, 4)
  }
}

function changeCommentSort(value: 'default' | 'isGoodReview' | 'isAppendComment') {
  if (commentSort.value === value) return
  commentSort.value = value
  loadComments(true)
}

async function toggleLike(comment: FirstComment) {
  if (!requireAuth()) return
  const next = comment.like ? 0 : 1
  try {
    await api.comment.like(String(comment.id), next, 1)
    comment.like = Boolean(next)
    comment.likeCount = String(Math.max(0, toNumber(comment.likeCount) + (next ? 1 : -1)))
  } catch (error) {
    toast.error((error as Error).message || '操作失败')
  }
}

async function toggleReplies(comment: FirstComment) {
  const id = String(comment.id)
  if (replyOpen.value[id]) {
    replyOpen.value = { ...replyOpen.value, [id]: false }
    return
  }
  replyOpen.value = { ...replyOpen.value, [id]: true }
  if (replies.value[id]) return
  replyLoading.value = { ...replyLoading.value, [id]: true }
  try {
    const result = await api.comment.second(id, 30)
    replies.value = { ...replies.value, [id]: result.list || [] }
  } catch (error) {
    toast.error((error as Error).message || '回复加载失败')
    replies.value = { ...replies.value, [id]: [] }
  } finally {
    replyLoading.value = { ...replyLoading.value, [id]: false }
  }
}

async function toggleAppend(comment: FirstComment) {
  const id = String(comment.id)
  if (appendOpen.value[id]) {
    appendOpen.value = { ...appendOpen.value, [id]: false }
    return
  }
  appendOpen.value = { ...appendOpen.value, [id]: true }
  if (appends.value[id] !== undefined) return
  appendLoading.value = { ...appendLoading.value, [id]: true }
  try {
    const data = await api.comment.append(id)
    appends.value = { ...appends.value, [id]: data || null }
  } catch {
    appends.value = { ...appends.value, [id]: null }
  } finally {
    appendLoading.value = { ...appendLoading.value, [id]: false }
  }
}

async function addToCart() {
  if (!product.value) return
  if (!requireAuth()) return
  if (!selectedSpec.value) {
    toast.info('请选择商品规格')
    return
  }
  if (stock.value <= 0) {
    toast.info('该规格暂时缺货')
    return
  }
  adding.value = true
  try {
    await cartStore.add(String(product.value.id), String(selectedSpec.value.id), quantity.value)
    toast.success('已加入购物袋')
  } catch (error) {
    toast.error((error as Error).message || '加入购物袋失败')
  } finally {
    adding.value = false
  }
}

function buyNow() {
  if (!product.value) return
  if (!requireAuth()) return
  if (!selectedSpec.value) {
    toast.info('请选择商品规格')
    return
  }
  if (stock.value <= 0) {
    toast.info('该规格暂时缺货')
    return
  }
  checkoutStore.setItems(
    [
      {
        productId: String(product.value.id),
        specId: String(selectedSpec.value.id),
        quantity: quantity.value,
        price: String(selectedSpec.value.price),
        productName: product.value.name,
        productImage: product.value.image,
        specText: selectedSpec.value.specText,
      },
    ],
    'direct',
  )
  router.push('/checkout')
}

async function toggleCollection() {
  if (!product.value) return
  if (!requireAuth()) return
  collecting.value = true
  try {
    if (collected.value) {
      await api.user.removeCollection(String(product.value.id))
      product.value.isCollection = 0
      toast.success('已取消收藏')
    } else {
      await api.user.addCollection(String(product.value.id))
      product.value.isCollection = 1
      toast.success('已加入收藏')
    }
  } catch (error) {
    toast.error((error as Error).message || '操作失败')
  } finally {
    collecting.value = false
  }
}

function openLightbox(url: string) {
  lightbox.value = url
}

onMounted(async () => {
  await loadProduct()
  if (product.value) {
    await loadComments(true)
    loadCommentCount()
    loadRelated()
  }
})
</script>

<template>
  <div class="detail">
    <div class="container">
      <nav class="breadcrumb" aria-label="面包屑">
        <RouterLink to="/">首页</RouterLink>
        <span>/</span>
        <RouterLink to="/shop">商店</RouterLink>
        <span>/</span>
        <span class="breadcrumb__current">{{ product?.name || '商品详情' }}</span>
        <span v-if="mocked" class="breadcrumb__demo">演示数据</span>
      </nav>

      <div v-if="loading" class="detail__loading">
        <div class="detail__loading-media skeleton" />
        <div class="detail__loading-info">
          <div class="skeleton" style="height: 18px; width: 40%" />
          <div class="skeleton" style="height: 52px; width: 88%; margin-top: 22px" />
          <div class="skeleton" style="height: 16px; width: 62%; margin-top: 18px" />
          <div class="skeleton" style="height: 26px; width: 28%; margin-top: 28px" />
          <div class="skeleton" style="height: 48px; width: 100%; margin-top: 48px" />
        </div>
      </div>

      <EmptyState
        v-else-if="loadFailed || !product"
        title="这件商品暂时不在"
        description="它可能已经离开，或者链接有误。回到商店看看其他商品吧。"
        action-label="返回商店"
        @action="router.push('/shop')"
      />

      <template v-else>
        <div class="detail__top">
          <section class="gallery" aria-label="商品图片">
            <div class="gallery__main">
              <img
                :src="gallery[activeImage] || resolveImage(product.image)"
                :alt="product.name"
                @error="handleImageError"
              />
              <span class="gallery__index">
                {{ String(activeImage + 1).padStart(2, '0') }} /
                {{ String(gallery.length).padStart(2, '0') }}
              </span>
            </div>
            <div v-if="gallery.length > 1" class="gallery__thumbs">
              <button
                v-for="(image, index) in gallery"
                :key="`${image}-${index}`"
                class="gallery__thumb"
                :class="{ 'is-active': index === activeImage }"
                :aria-label="`查看第 ${index + 1} 张图片`"
                @click="activeImage = index"
              >
                <img :src="image" :alt="`${product.name} 图片 ${index + 1}`" @error="handleImageError" />
              </button>
            </div>
          </section>

          <section class="detail__info">
            <p class="eyebrow">
              <span class="detail__eyebrow-star">✦</span>
              STAR SHOP · SELECTED OBJECT
            </p>
            <h1 class="detail__title serif">{{ product.name }}</h1>
            <p class="detail__sell">{{ product.sellPoint }}</p>

            <div class="detail__price">
              <span class="detail__price-value">{{ formatPrice(price) }}</span>
              <span class="detail__price-note">含税 · 运费结算时计算</span>
            </div>

            <div class="detail__rule" />

            <div class="detail__block">
              <div class="detail__label">
                <span>规格 / SPEC</span>
                <span v-if="selectedSpec" class="detail__label-value">
                  {{ selectedSpec.specText }}
                </span>
              </div>
              <div v-if="specs.length" class="detail__specs">
                <button
                  v-for="spec in specs"
                  :key="spec.id"
                  type="button"
                  class="detail__spec"
                  :class="{
                    'is-active': selectedSpec?.id === spec.id,
                    'is-soldout': spec.stock <= 0,
                  }"
                  :disabled="spec.stock <= 0"
                  @click="selectSpec(spec)"
                >
                  <span>{{ spec.specText }}</span>
                  <small>{{ formatPrice(spec.price) }}</small>
                </button>
              </div>
              <p v-else class="detail__no-spec">该商品暂未配置规格，暂时无法购买。</p>
              <p class="detail__stock">
                <template v-if="stock > 0">
                  <span class="detail__stock-dot" />
                  现货 · 库存 {{ stock }} 件
                </template>
                <template v-else>暂时缺货</template>
              </p>
            </div>

            <div class="detail__block detail__block--row">
              <div class="detail__label"><span>数量 / QTY</span></div>
              <QuantityStepper
                v-model="quantity"
                :min="1"
                :max="Math.max(stock, 1)"
                :disabled="stock <= 0"
              />
            </div>

            <div class="detail__actions">
              <button
                class="btn btn--primary"
                :disabled="adding || !canBuy"
                @click="addToCart"
              >
                {{ adding ? '正在加入…' : '加入购物袋' }}
                <AppIcon name="bag" :size="16" />
              </button>
              <button class="btn" :disabled="!canBuy" @click="buyNow">立即购买</button>
              <button
                class="detail__collect"
                :class="{ 'is-active': collected }"
                :disabled="collecting"
                @click="toggleCollection"
              >
                <AppIcon :name="collected ? 'heart-filled' : 'heart'" :size="18" />
                <span>{{ collected ? '已收藏' : '收藏' }}</span>
              </button>
            </div>

            <details class="detail__accordion">
              <summary>
                <span>配送说明 / SHIPPING</span>
                <AppIcon name="plus" :size="16" />
              </summary>
              <div class="detail__accordion-body">
                <p>订单将在付款后 1—3 个工作日内从仓库发出。每一件商品都会经过检查后仔细包装。</p>
                <p>如收到时有破损，请保留包装并在 48 小时内联系我们。</p>
              </div>
            </details>
            <details class="detail__accordion">
              <summary>
                <span>养护建议 / CARE</span>
                <AppIcon name="plus" :size="16" />
              </summary>
              <div class="detail__accordion-body">
                <p>不同材质的养护方式略有差异，具体可查看下方「细节」中的说明。若有疑问，欢迎联系我们。</p>
                <p>好物会随着使用留下痕迹，这也是它们与你相处的方式。</p>
              </div>
            </details>
          </section>
        </div>

        <section class="detail__description">
          <div class="detail__description-head">
            <p class="eyebrow">DETAILS / 细节</p>
            <h2 class="serif">关于这件商品</h2>
          </div>
          <div
            v-if="product.description"
            class="prose"
            v-html="product.description"
          />
          <p v-else class="muted">
            这件商品暂时没有更多描述。若你想了解材质、尺寸或养护方式，欢迎联系我们。
          </p>
        </section>

        <section class="reviews">
          <SectionHeading
            index="01"
            kicker="REVIEWS"
            title="使用者的声音。"
            :description="`${commentCount} 条评价，来自已经把它带回家的人。`"
          >
            <template #aside>
              <div v-if="averageRating" class="reviews__score">
                <span class="reviews__score-value serif">{{ averageRating }}</span>
                <span class="reviews__score-label">已展示评价平均分</span>
              </div>
            </template>
          </SectionHeading>

          <div class="reviews__toolbar">
            <div class="reviews__tabs">
              <button
                v-for="tab in commentTabs"
                :key="tab.value"
                class="reviews__tab"
                :class="{ 'is-active': commentSort === tab.value }"
                @click="changeCommentSort(tab.value)"
              >
                {{ tab.label }}
              </button>
            </div>
            <span class="reviews__count">{{ comments.length }} / {{ commentCount }}</span>
          </div>

          <div v-if="commentsLoading" class="reviews__loading">
            <div v-for="index in 3" :key="index" class="reviews__skeleton">
              <div class="skeleton" style="width: 40px; height: 40px; border-radius: 50%" />
              <div style="flex: 1">
                <div class="skeleton" style="height: 13px; width: 30%" />
                <div class="skeleton" style="height: 13px; width: 90%; margin-top: 14px" />
                <div class="skeleton" style="height: 13px; width: 64%; margin-top: 8px" />
              </div>
            </div>
          </div>

          <div v-else-if="comments.length" class="review-list">
            <article v-for="comment in comments" :key="comment.id" class="review">
              <div class="review__avatar">
                <img
                  v-if="comment.userAvatar"
                  :src="resolveImage(comment.userAvatar)"
                  :alt="comment.userNickname || '用户头像'"
                  @error="handleImageError"
                />
                <span v-else>{{ (comment.userNickname || '匿').slice(0, 1) }}</span>
              </div>
              <div class="review__body">
                <header class="review__head">
                  <div>
                    <p class="review__name">
                      {{ comment.isAnonymous ? '匿名用户' : comment.userNickname || '匿名用户' }}
                      <span v-if="comment.isBuyer" class="review__badge">已购买</span>
                      <span v-if="comment.isAppendComment" class="review__badge review__badge--append">
                        追评
                      </span>
                    </p>
                    <p v-if="comment.productSpecText" class="review__spec">
                      {{ comment.productSpecText }}
                    </p>
                  </div>
                  <div class="review__stars" :aria-label="`评分 ${comment.rating || 0} 分`">
                    <span
                      v-for="star in 5"
                      :key="star"
                      :class="{ 'is-filled': star <= toNumber(comment.rating) }"
                    >
                      ★
                    </span>
                  </div>
                </header>

                <p class="review__content">{{ comment.content }}</p>

                <div v-if="commentImages(comment).length" class="review__images">
                  <button
                    v-for="image in commentImages(comment)"
                    :key="image"
                    class="review__image"
                    @click="openLightbox(image)"
                  >
                    <img :src="image" alt="评价图片" loading="lazy" @error="handleImageError" />
                  </button>
                </div>

                <footer class="review__foot">
                  <span>{{ comment.createTimeBusinessText || formatDate(comment.createTime) }}</span>
                  <div class="review__actions">
                    <button
                      v-if="comment.isAppendComment"
                      class="review__action"
                      @click="toggleAppend(comment)"
                    >
                      {{ appendOpen[String(comment.id)] ? '收起追评' : '查看追评' }}
                    </button>
                    <button class="review__action" @click="toggleReplies(comment)">
                      {{ replyOpen[String(comment.id)] ? '收起回复' : '查看回复' }}
                    </button>
                    <button
                      class="review__action review__like"
                      :class="{ 'is-active': comment.like }"
                      @click="toggleLike(comment)"
                    >
                      <AppIcon :name="comment.like ? 'heart-filled' : 'heart'" :size="14" />
                      {{ comment.likeCount || 0 }}
                    </button>
                  </div>
                </footer>

                <div v-if="appendOpen[String(comment.id)]" class="review__append">
                  <p class="eyebrow">追评 / FOLLOW-UP</p>
                  <div v-if="appendLoading[String(comment.id)]" class="review__append-loading">
                    加载中…
                  </div>
                  <template v-else-if="appends[String(comment.id)]">
                    <p>{{ appends[String(comment.id)]?.content }}</p>
                    <div
                      v-if="splitImages(appends[String(comment.id)]?.imageUrls).length"
                      class="review__images"
                    >
                      <button
                        v-for="image in splitImages(appends[String(comment.id)]?.imageUrls)"
                        :key="image"
                        class="review__image"
                        @click="openLightbox(resolveImage(image))"
                      >
                        <img :src="resolveImage(image)" alt="追评图片" loading="lazy" />
                      </button>
                    </div>
                    <p class="review__append-time">
                      {{ appends[String(comment.id)]?.createTimeBusinessText }}
                    </p>
                  </template>
                  <p v-else class="muted">暂时没有追评内容。</p>
                </div>

                <div v-if="replyOpen[String(comment.id)]" class="review__replies">
                  <div v-if="replyLoading[String(comment.id)]" class="review__append-loading">
                    回复加载中…
                  </div>
                  <template v-else-if="replies[String(comment.id)]?.length">
                    <div
                      v-for="reply in replies[String(comment.id)]"
                      :key="reply.id"
                      class="reply"
                    >
                      <div class="reply__head">
                        <span class="reply__name">
                          {{ reply.isAnonymous ? '匿名用户' : reply.userNickname || '匿名用户' }}
                        </span>
                        <span v-if="reply.replyUserNickname" class="reply__to">
                          回复 {{ reply.replyUserNickname }}
                        </span>
                        <span class="reply__time">
                          {{ reply.createTimeBusinessText || formatDate(reply.createTime) }}
                        </span>
                      </div>
                      <p class="reply__content">{{ reply.content }}</p>
                    </div>
                  </template>
                  <p v-else class="muted">还没有回复，来说点什么吧。</p>
                </div>
              </div>
            </article>
          </div>

          <EmptyState
            v-else
            compact
            title="还没有评价"
            description="等第一位把它带回家的人，留下一些声音。"
          />

          <div v-if="!commentsLoading && !commentsEnd && comments.length" class="reviews__more">
            <button class="btn btn--ghost btn--sm" @click="loadComments(false)">加载更多评价</button>
          </div>
        </section>

        <section v-if="related.length" class="related">
          <SectionHeading
            index="02"
            kicker="YOU MAY ALSO LIKE"
            title="你也许还会喜欢。"
            link-text="浏览全部"
            link-to="/shop"
          />
          <div class="product-grid">
            <div v-for="(item, index) in related" :key="item.id" v-reveal="index * 45">
              <ProductCard :product="item" />
            </div>
          </div>
        </section>
      </template>
    </div>

    <!-- Mobile sticky buy bar -->
    <div v-if="product && !loading" class="mobile-bar">
      <div class="mobile-bar__price">
        <span>{{ formatPrice(price) }}</span>
        <small>{{ selectedSpec?.specText || '请选择规格' }}</small>
      </div>
      <div class="mobile-bar__actions">
        <button class="btn btn--sm" :disabled="!canBuy" @click="addToCart">加入购物袋</button>
        <button class="btn btn--primary btn--sm" :disabled="!canBuy" @click="buyNow">立即购买</button>
      </div>
    </div>

    <AppModal
      :open="Boolean(lightbox)"
      title="评价图片"
      eyebrow="REVIEW IMAGE"
      size="lg"
      @close="lightbox = null"
    >
      <img
        v-if="lightbox"
        :src="lightbox"
        alt="评价图片大图"
        style="width: 100%; height: auto; background: var(--paper-deep)"
      />
    </AppModal>
  </div>
</template>

<style scoped>
.detail {
  padding-top: 26px;
  padding-bottom: clamp(40px, 6vw, 80px);
}

.breadcrumb {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
  padding-bottom: 26px;
  color: var(--muted);
  font-size: 10.5px;
  letter-spacing: 0.1em;
}

.breadcrumb a:hover {
  color: var(--ink);
}

.breadcrumb__current {
  max-width: 40vw;
  overflow: hidden;
  color: var(--ink-soft);
  text-overflow: ellipsis;
  white-space: nowrap;
}

.breadcrumb__demo {
  margin-left: 8px;
  padding: 2px 7px;
  border: 1px solid var(--line-strong);
  font-size: 8.5px;
  letter-spacing: 0.1em;
}

.detail__top {
  display: grid;
  grid-template-columns: minmax(0, 1.08fr) minmax(0, 0.92fr);
  gap: clamp(32px, 5vw, 84px);
  align-items: start;
}

.detail__loading {
  display: grid;
  grid-template-columns: 1.08fr 0.92fr;
  gap: clamp(32px, 5vw, 84px);
}

.detail__loading-media {
  aspect-ratio: 4 / 5;
}

.detail__loading-info {
  padding-top: 16px;
}

/* ---------- Gallery ---------- */

.gallery {
  position: sticky;
  top: calc(var(--header-h) + 24px);
}

.gallery__main {
  position: relative;
  aspect-ratio: 4 / 5;
  overflow: hidden;
  background: var(--paper-deep);
}

.gallery__main img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.gallery__index {
  position: absolute;
  right: 16px;
  bottom: 14px;
  padding: 5px 9px;
  background: rgba(250, 247, 240, 0.8);
  color: var(--ink-soft);
  font-family: var(--font-serif);
  font-size: 10px;
  letter-spacing: 0.14em;
  backdrop-filter: blur(6px);
}

.gallery__thumbs {
  display: flex;
  gap: 8px;
  margin-top: 10px;
}

.gallery__thumb {
  width: 72px;
  aspect-ratio: 1;
  overflow: hidden;
  border: 1px solid transparent;
  background: var(--paper-deep);
  opacity: 0.55;
  transition:
    opacity 0.3s var(--ease),
    border-color 0.3s var(--ease);
}

.gallery__thumb img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.gallery__thumb:hover,
.gallery__thumb.is-active {
  border-color: var(--ink);
  opacity: 1;
}

/* ---------- Info ---------- */

.detail__info {
  padding-top: 8px;
}

.detail__eyebrow-star {
  margin-right: 7px;
  color: var(--accent);
}

.detail__title {
  margin-top: 20px;
  font-size: clamp(34px, 4.4vw, 58px);
  line-height: 1.08;
  letter-spacing: -0.025em;
}

.detail__sell {
  margin-top: 14px;
  color: var(--muted);
  font-size: 13.5px;
  line-height: 1.8;
}

.detail__price {
  display: flex;
  align-items: baseline;
  gap: 16px;
  margin-top: 28px;
}

.detail__price-value {
  font-family: var(--font-serif);
  font-size: clamp(26px, 3vw, 34px);
  letter-spacing: -0.01em;
}

.detail__price-note {
  color: var(--muted);
  font-size: 10.5px;
  letter-spacing: 0.06em;
}

.detail__rule {
  margin: 26px 0;
  border-top: 1px solid var(--line);
}

.detail__block {
  margin-bottom: 24px;
}

.detail__block--row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 20px;
}

.detail__label {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 16px;
  color: var(--muted);
  font-size: 10px;
  letter-spacing: 0.18em;
  text-transform: uppercase;
}

.detail__label-value {
  color: var(--ink-soft);
  font-size: 10.5px;
  letter-spacing: 0.04em;
  text-transform: none;
}

.detail__specs {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 12px;
}

.detail__spec {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 2px;
  padding: 10px 14px;
  border: 1px solid var(--line-strong);
  color: var(--ink-soft);
  text-align: left;
  transition:
    border-color 0.25s var(--ease),
    background 0.25s var(--ease),
    color 0.25s var(--ease);
}

.detail__spec small {
  color: var(--muted);
  font-size: 10px;
}

.detail__spec:hover:not(:disabled) {
  border-color: var(--ink);
}

.detail__spec.is-active {
  border-color: var(--ink);
  background: var(--ink);
  color: var(--paper-soft);
}

.detail__spec.is-active small {
  color: rgba(250, 247, 240, 0.6);
}

.detail__spec.is-soldout {
  opacity: 0.4;
  cursor: not-allowed;
}

.detail__no-spec {
  margin-top: 12px;
  color: var(--muted);
  font-size: 12px;
}

.detail__stock {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-top: 12px;
  color: var(--muted);
  font-size: 10.5px;
  letter-spacing: 0.04em;
}

.detail__stock-dot {
  width: 5px;
  height: 5px;
  border-radius: 50%;
  background: var(--success);
}

.detail__actions {
  display: grid;
  grid-template-columns: 1fr 1fr auto;
  gap: 10px;
  margin-top: 30px;
}

.detail__collect {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  min-width: 88px;
  border: 1px solid var(--line-strong);
  color: var(--muted);
  font-size: 10.5px;
  letter-spacing: 0.1em;
  transition:
    border-color 0.25s var(--ease),
    color 0.25s var(--ease);
}

.detail__collect:hover,
.detail__collect.is-active {
  border-color: var(--accent);
  color: var(--accent);
}

/* ---------- Accordion ---------- */

.detail__accordion {
  border-top: 1px solid var(--line);
}

.detail__accordion summary {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 16px 0;
  color: var(--ink-soft);
  font-size: 10.5px;
  letter-spacing: 0.14em;
  list-style: none;
  cursor: pointer;
}

.detail__accordion summary::-webkit-details-marker {
  display: none;
}

.detail__accordion summary :deep(svg) {
  color: var(--muted);
  transition: transform 0.3s var(--ease);
}

.detail__accordion[open] summary :deep(svg) {
  transform: rotate(45deg);
}

.detail__accordion-body {
  padding-bottom: 16px;
  color: var(--muted);
  font-size: 12px;
  line-height: 1.85;
}

.detail__accordion-body p + p {
  margin-top: 8px;
}

/* ---------- Description ---------- */

.detail__description {
  display: grid;
  grid-template-columns: 220px minmax(0, 1fr);
  gap: clamp(28px, 6vw, 96px);
  margin-top: clamp(56px, 8vw, 110px);
  padding-top: clamp(36px, 5vw, 64px);
  border-top: 1px solid var(--line);
}

.detail__description-head h2 {
  margin-top: 12px;
  font-size: clamp(28px, 3vw, 40px);
  line-height: 1.15;
}

.prose {
  max-width: 720px;
  color: var(--ink-soft);
  font-size: 13.5px;
  line-height: 1.95;
}

.prose :deep(p) {
  margin-bottom: 14px;
}

.prose :deep(h4) {
  margin: 28px 0 8px;
  font-family: var(--font-serif);
  font-size: 18px;
  font-weight: 400;
  color: var(--ink);
}

.prose :deep(img) {
  margin: 20px 0;
}

/* ---------- Reviews ---------- */

.reviews {
  margin-top: clamp(56px, 8vw, 110px);
}

.reviews__score {
  display: flex;
  align-items: baseline;
  gap: 10px;
}

.reviews__score-value {
  font-size: 34px;
  line-height: 1;
}

.reviews__score-label {
  color: var(--muted);
  font-size: 9.5px;
  letter-spacing: 0.06em;
}

.reviews__toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 20px;
  padding-bottom: 14px;
  border-bottom: 1px solid var(--line);
}

.reviews__tabs {
  display: flex;
  gap: 26px;
}

.reviews__tab {
  padding-bottom: 5px;
  color: var(--muted);
  font-size: 11px;
  letter-spacing: 0.1em;
  transition: color 0.25s var(--ease);
}

.reviews__tab.is-active {
  color: var(--ink);
  box-shadow: 0 1px 0 var(--ink);
}

.reviews__count {
  color: var(--muted);
  font-family: var(--font-serif);
  font-size: 11px;
  letter-spacing: 0.1em;
}

.review {
  display: grid;
  grid-template-columns: 46px minmax(0, 1fr);
  gap: 18px;
  padding: 28px 0;
  border-bottom: 1px solid var(--line);
}

.review__avatar {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 42px;
  height: 42px;
  overflow: hidden;
  border-radius: 50%;
  background: var(--paper-deep);
  color: var(--muted);
  font-family: var(--font-serif);
  font-size: 15px;
}

.review__avatar img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.review__head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 18px;
}

.review__name {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
  font-size: 12.5px;
  color: var(--ink-soft);
}

.review__badge {
  padding: 1px 6px;
  border: 1px solid var(--line-strong);
  color: var(--muted);
  font-size: 8.5px;
  letter-spacing: 0.08em;
}

.review__badge--append {
  border-color: var(--accent-soft);
  color: var(--accent);
}

.review__spec {
  margin-top: 4px;
  color: var(--muted-light);
  font-size: 10px;
  letter-spacing: 0.04em;
}

.review__stars {
  flex: 0 0 auto;
  color: rgba(23, 22, 19, 0.18);
  font-size: 11px;
  letter-spacing: 2px;
}

.review__stars .is-filled {
  color: var(--accent);
}

.review__content {
  margin-top: 12px;
  color: var(--ink-soft);
  font-size: 13px;
  line-height: 1.9;
  white-space: pre-wrap;
}

.review__images {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 14px;
}

.review__image {
  width: 88px;
  aspect-ratio: 1;
  overflow: hidden;
  background: var(--paper-deep);
}

.review__image img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: transform 0.5s var(--ease);
}

.review__image:hover img {
  transform: scale(1.05);
}

.review__foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 20px;
  margin-top: 16px;
  color: var(--muted-light);
  font-size: 10px;
  letter-spacing: 0.04em;
}

.review__actions {
  display: flex;
  align-items: center;
  gap: 18px;
}

.review__action {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  color: var(--muted);
  font-size: 10px;
  transition: color 0.25s var(--ease);
}

.review__action:hover,
.review__like.is-active {
  color: var(--accent);
}

.review__append {
  margin-top: 16px;
  padding: 16px 18px;
  background: var(--paper-soft);
  color: var(--ink-soft);
  font-size: 12.5px;
  line-height: 1.85;
}

.review__append .eyebrow {
  margin-bottom: 8px;
}

.review__append-time {
  margin-top: 10px;
  color: var(--muted-light);
  font-size: 10px;
}

.review__append-loading {
  color: var(--muted);
  font-size: 11px;
}

.review__replies {
  margin-top: 16px;
  padding-left: 18px;
  border-left: 1px solid var(--line-strong);
}

.reply {
  padding: 10px 0;
  border-bottom: 1px solid var(--line);
}

.reply:last-child {
  border-bottom: 0;
}

.reply__head {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 8px;
  font-size: 10.5px;
}

.reply__name {
  color: var(--ink-soft);
}

.reply__to,
.reply__time {
  color: var(--muted-light);
  font-size: 9.5px;
}

.reply__content {
  margin-top: 5px;
  color: var(--muted);
  font-size: 12px;
  line-height: 1.8;
}

.reviews__loading {
  padding: 10px 0;
}

.reviews__skeleton {
  display: flex;
  gap: 18px;
  padding: 22px 0;
  border-bottom: 1px solid var(--line);
}

.reviews__more {
  display: flex;
  justify-content: center;
  margin-top: 28px;
}

/* ---------- Related ---------- */

.related {
  margin-top: clamp(64px, 9vw, 120px);
}

/* ---------- Mobile bar ---------- */

.mobile-bar {
  display: none;
  position: fixed;
  left: 0;
  right: 0;
  bottom: 0;
  z-index: 800;
  align-items: center;
  gap: 16px;
  padding: 10px 16px calc(10px + env(safe-area-inset-bottom));
  border-top: 1px solid var(--line);
  background: rgba(250, 247, 240, 0.96);
  backdrop-filter: blur(12px);
}

.mobile-bar__price {
  display: flex;
  flex-direction: column;
  gap: 2px;
  flex: 0 0 auto;
}

.mobile-bar__price span {
  font-family: var(--font-serif);
  font-size: 20px;
  line-height: 1.1;
}

.mobile-bar__price small {
  max-width: 120px;
  overflow: hidden;
  color: var(--muted);
  font-size: 9px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.mobile-bar__actions {
  display: flex;
  flex: 1;
  gap: 8px;
}

.mobile-bar__actions .btn {
  flex: 1;
  padding: 0 10px;
}

@media (max-width: 960px) {
  .detail__top,
  .detail__loading {
    grid-template-columns: 1fr;
  }

  .gallery {
    position: static;
  }

  .gallery__main {
    aspect-ratio: 1 / 1.1;
  }

  .detail__description {
    grid-template-columns: 1fr;
    gap: 22px;
  }

  .detail__loading-info {
    display: none;
  }

  .detail__loading-media {
    aspect-ratio: 1 / 1.1;
  }
}

@media (max-width: 640px) {
  .detail {
    padding-top: 16px;
    padding-bottom: 100px;
  }

  .detail__actions {
    display: none;
  }

  .mobile-bar {
    display: flex;
  }

  .detail__collect {
    min-height: 46px;
  }

  .review {
    grid-template-columns: 1fr;
    gap: 12px;
  }

  .review__foot {
    align-items: flex-start;
    flex-direction: column;
    gap: 10px;
  }

  .reviews__toolbar {
    align-items: flex-start;
    flex-direction: column;
    gap: 12px;
  }

  .reviews__tabs {
    gap: 18px;
  }

  .review__head {
    flex-direction: column;
    gap: 6px;
  }
}
</style>
