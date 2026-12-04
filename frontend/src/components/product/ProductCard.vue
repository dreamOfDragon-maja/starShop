<script setup lang="ts">
import type { SimpleProduct } from '@/api/types'
import { formatPrice } from '@/utils/format'
import { handleImageError, resolveImage } from '@/utils/image'
import AppIcon from '@/components/common/AppIcon.vue'

defineProps<{
  product: SimpleProduct
  actionLabel?: string
}>()

const emit = defineEmits<{ action: [product: SimpleProduct] }>()
</script>

<template>
  <article class="product-card">
    <RouterLink :to="`/product/${product.id}`" class="product-card__link">
      <div class="product-card__media">
        <img
          :src="resolveImage(product.image)"
          :alt="product.name"
          loading="lazy"
          @error="handleImageError"
        />
        <span class="product-card__overlay">
          <span>查看详情</span>
          <AppIcon name="arrow-right" :size="15" />
        </span>
      </div>
      <div class="product-card__meta">
        <div class="product-card__top">
          <h3 class="product-card__name serif">{{ product.name }}</h3>
          <span class="product-card__price">{{ formatPrice(product.price) }}</span>
        </div>
        <p v-if="product.sellPoint" class="product-card__sell">{{ product.sellPoint }}</p>
      </div>
    </RouterLink>
    <button
      v-if="actionLabel"
      type="button"
      class="product-card__action"
      @click="emit('action', product)"
    >
      {{ actionLabel }}
    </button>
  </article>
</template>

<style scoped>
.product-card {
  position: relative;
  min-width: 0;
}

.product-card__link {
  display: block;
}

.product-card__media {
  position: relative;
  aspect-ratio: 4 / 5;
  overflow: hidden;
  background: var(--paper-deep);
}

.product-card__media img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: transform 1.1s var(--ease-slow);
}

.product-card__link:hover .product-card__media img {
  transform: scale(1.045);
}

.product-card__overlay {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 14px 16px;
  background: linear-gradient(180deg, rgba(23, 22, 19, 0) 0%, rgba(23, 22, 19, 0.72) 100%);
  color: var(--paper-soft);
  font-size: 10px;
  letter-spacing: 0.2em;
  text-transform: uppercase;
  opacity: 0;
  transform: translateY(8px);
  transition:
    opacity 0.4s var(--ease),
    transform 0.4s var(--ease);
}

.product-card__link:hover .product-card__overlay {
  opacity: 1;
  transform: none;
}

.product-card__meta {
  padding-top: 14px;
}

.product-card__top {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 14px;
}

.product-card__name {
  display: -webkit-box;
  min-width: 0;
  overflow: hidden;
  font-size: 18px;
  line-height: 1.35;
  white-space: normal;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
}

.product-card__price {
  flex: 0 0 auto;
  font-size: 12.5px;
  letter-spacing: 0.04em;
}

.product-card__sell {
  margin-top: 5px;
  overflow: hidden;
  color: var(--muted);
  font-size: 12px;
  line-height: 1.6;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.product-card__action {
  margin-top: 12px;
  padding-bottom: 2px;
  border-bottom: 1px solid var(--line-strong);
  color: var(--muted);
  font-size: 10.5px;
  letter-spacing: 0.14em;
  transition:
    color 0.25s var(--ease),
    border-color 0.25s var(--ease);
}

.product-card__action:hover {
  border-color: var(--ink);
  color: var(--ink);
}

@media (max-width: 860px) {
  .product-card__overlay {
    display: none;
  }

  .product-card__top {
    flex-direction: column;
    align-items: flex-start;
    gap: 3px;
  }

  .product-card__name {
    display: -webkit-box;
    overflow: hidden;
    font-size: 17px;
    line-height: 1.35;
    white-space: normal;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 2;
  }

  .product-card__price {
    font-size: 12px;
  }
}
</style>
