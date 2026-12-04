<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { api } from '@/api'
import type { SearchKeyword } from '@/api/types'
import { mockKeywords } from '@/mocks/data'
import AppIcon from '@/components/common/AppIcon.vue'

const props = defineProps<{ open: boolean }>()
const emit = defineEmits<{ close: [] }>()

const router = useRouter()
const inputRef = ref<HTMLInputElement | null>(null)
const keyword = ref('')
const keywords = ref<SearchKeyword[]>([])
const loaded = ref(false)

let previousOverflow = ''

async function loadKeywords() {
  if (loaded.value) return
  loaded.value = true
  try {
    const data = await api.product.keywords()
    keywords.value = (data || [])
      .map((entry, index) =>
        typeof entry === 'string'
          ? ({ id: index + 1, keyword: entry } as SearchKeyword)
          : entry,
      )
      .filter((item) => item && item.keyword)
      .slice(0, 8)
  } catch {
    keywords.value = mockKeywords
  }
}

watch(
  () => props.open,
  async (open) => {
    if (open) {
      previousOverflow = document.body.style.overflow
      document.body.style.overflow = 'hidden'
      await loadKeywords()
      await nextTick()
      inputRef.value?.focus()
    } else {
      document.body.style.overflow = previousOverflow
      keyword.value = ''
    }
  },
)

function close() {
  emit('close')
}

function submit() {
  const query = keyword.value.trim()
  close()
  router.push({ path: '/shop', query: query ? { q: query } : {} })
}

function pick(word: string) {
  keyword.value = word
  submit()
}

function onKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape' && props.open) close()
}

onMounted(() => window.addEventListener('keydown', onKeydown))
onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKeydown)
  document.body.style.overflow = previousOverflow
})
</script>

<template>
  <Teleport to="body">
    <Transition name="search">
      <div v-if="open" class="search-overlay" role="dialog" aria-modal="true" aria-label="搜索">
        <div class="search-overlay__top container">
          <span class="eyebrow">STAR SHOP · SEARCH</span>
          <button class="search-overlay__close" aria-label="关闭搜索" @click="close">
            <AppIcon name="close" :size="20" />
            <span>关闭</span>
          </button>
        </div>

        <div class="search-overlay__body container">
          <span class="search-overlay__ghost" aria-hidden="true">SEARCH</span>

          <form class="search-form" @submit.prevent="submit">
            <AppIcon name="search" :size="24" />
            <input
              ref="inputRef"
              v-model="keyword"
              type="search"
              placeholder="输入商品名称或关键词"
              aria-label="搜索商品"
            />
            <button type="submit" class="btn btn--sm">搜索</button>
          </form>

          <div class="search-keywords">
            <p class="eyebrow">热门搜索 / POPULAR</p>
            <div class="search-keywords__list">
              <button
                v-for="item in keywords"
                :key="item.id"
                type="button"
                class="search-keywords__item"
                @click="pick(item.keyword)"
              >
                {{ item.keyword }}
              </button>
            </div>
          </div>

          <p class="search-overlay__hint">
            试试搜索
            <template v-if="keywords.length">
              <span v-for="item in keywords.slice(0, 3)" :key="item.id">「{{ item.keyword }}」</span>
            </template>
            <template v-else>商品名称或关键词</template>
            ，或者直接浏览
            <RouterLink to="/shop" @click="close">全部商品</RouterLink>
          </p>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
.search-overlay {
  position: fixed;
  inset: 0;
  z-index: 1000;
  display: flex;
  flex-direction: column;
  overflow-y: auto;
  background: var(--paper-soft);
}

.search-overlay__top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding-top: 28px;
}

.search-overlay__close {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  color: var(--muted);
  font-size: 10px;
  letter-spacing: 0.18em;
  text-transform: uppercase;
  transition: color 0.25s var(--ease);
}

.search-overlay__close:hover {
  color: var(--ink);
}

.search-overlay__body {
  position: relative;
  flex: 1;
  display: flex;
  flex-direction: column;
  justify-content: center;
  padding-top: 6vh;
  padding-bottom: 8vh;
}

.search-overlay__ghost {
  position: absolute;
  top: 42%;
  left: 50%;
  z-index: 0;
  transform: translate(-50%, -50%);
  color: rgba(23, 22, 19, 0.035);
  font-family: var(--font-serif);
  font-size: clamp(100px, 22vw, 340px);
  line-height: 1;
  letter-spacing: 0.04em;
  white-space: nowrap;
  pointer-events: none;
}

.search-form {
  position: relative;
  z-index: 1;
  display: flex;
  align-items: center;
  gap: 18px;
  padding-bottom: 18px;
  border-bottom: 1px solid var(--ink);
}

.search-form input {
  flex: 1;
  min-width: 0;
  border: 0;
  background: transparent;
  color: var(--ink);
  font-family: var(--font-serif);
  font-size: clamp(26px, 4.4vw, 52px);
  line-height: 1.2;
  outline: none;
}

.search-form input::placeholder {
  color: var(--muted-light);
}

.search-form input::-webkit-search-cancel-button {
  display: none;
}

.search-keywords {
  position: relative;
  z-index: 1;
  margin-top: 46px;
  display: flex;
  align-items: flex-start;
  gap: 40px;
}

.search-keywords__list {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}

.search-keywords__item {
  padding: 8px 16px;
  border: 1px solid var(--line-strong);
  color: var(--ink-soft);
  font-size: 12px;
  letter-spacing: 0.08em;
  transition:
    background 0.3s var(--ease),
    color 0.3s var(--ease),
    border-color 0.3s var(--ease);
}

.search-keywords__item:hover {
  border-color: var(--ink);
  background: var(--ink);
  color: var(--paper-soft);
}

.search-overlay__hint {
  position: relative;
  z-index: 1;
  margin-top: clamp(48px, 8vh, 90px);
  color: var(--muted);
  font-size: 12px;
}

.search-overlay__hint span {
  margin-right: 2px;
  color: var(--ink-soft);
}

.search-overlay__hint a {
  border-bottom: 1px solid currentColor;
  color: var(--ink);
}

.search-enter-active,
.search-leave-active {
  transition: opacity 0.35s var(--ease);
}

.search-enter-from,
.search-leave-to {
  opacity: 0;
}

@media (max-width: 700px) {
  .search-keywords {
    flex-direction: column;
    gap: 18px;
    margin-top: 32px;
  }

  .search-form {
    gap: 12px;
  }

  .search-form .btn {
    display: none;
  }
}
</style>
