<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { useCartStore } from '@/stores/cart'
import AppIcon from '@/components/common/AppIcon.vue'
import SearchOverlay from './SearchOverlay.vue'

const route = useRoute()
const auth = useAuthStore()
const cart = useCartStore()

const scrolled = ref(false)
const searchOpen = ref(false)
const menuOpen = ref(false)

const navLinks = [
  { label: '商店', to: '/shop' },
  { label: '领券中心', to: '/coupons' },
  { label: '关于', to: '/about' },
]

const accountTo = computed(() => (auth.isAuthed ? '/account' : '/login'))
const cartLabel = computed(() => (cart.count > 0 ? `购物袋，${cart.count} 件商品` : '购物袋'))

function onScroll() {
  scrolled.value = window.scrollY > 12
}

function toggleMenu() {
  menuOpen.value = !menuOpen.value
}

watch(menuOpen, (open) => {
  document.body.style.overflow = open ? 'hidden' : ''
})

watch(
  () => route.fullPath,
  () => {
    menuOpen.value = false
  },
)

onMounted(() => {
  onScroll()
  window.addEventListener('scroll', onScroll, { passive: true })
})

onBeforeUnmount(() => {
  window.removeEventListener('scroll', onScroll)
  document.body.style.overflow = ''
})
</script>

<template>
  <header class="header" :class="{ 'is-scrolled': scrolled }">
    <div class="header__inner container">
      <nav class="header__nav" aria-label="主导航">
        <button class="header__mobile-toggle" aria-label="打开菜单" @click="toggleMenu">
          <AppIcon name="menu" :size="20" />
        </button>
        <RouterLink
          v-for="link in navLinks"
          :key="link.to"
          :to="link.to"
          class="header__nav-link"
          :class="{ 'is-active': route.path.startsWith(link.to) }"
        >
          {{ link.label }}
        </RouterLink>
      </nav>

      <RouterLink to="/" class="wordmark" aria-label="STAR SHOP 首页">
        <span class="wordmark__star" aria-hidden="true">✦</span>
        <span class="wordmark__text">STAR SHOP</span>
      </RouterLink>

      <div class="header__actions">
        <button class="header__action" aria-label="搜索" @click="searchOpen = true">
          <AppIcon name="search" :size="19" />
          <span class="header__action-label">搜索</span>
        </button>
        <RouterLink :to="accountTo" class="header__action" aria-label="账户">
          <AppIcon name="user" :size="19" />
          <span class="header__action-label">{{ auth.isAuthed ? auth.displayName : '账户' }}</span>
        </RouterLink>
        <RouterLink to="/cart" class="header__action header__action--cart" :aria-label="cartLabel">
          <AppIcon name="bag" :size="19" />
          <span class="header__action-label">购物袋</span>
          <span v-if="cart.count > 0" class="header__badge">{{ cart.count > 99 ? '99+' : cart.count }}</span>
        </RouterLink>
      </div>
    </div>

    <Transition name="menu">
      <div v-if="menuOpen" class="mobile-menu">
        <div class="mobile-menu__backdrop" @click="menuOpen = false" />
        <div class="mobile-menu__panel">
          <div class="mobile-menu__head">
            <span class="eyebrow">STAR SHOP</span>
            <button aria-label="关闭菜单" @click="menuOpen = false">
              <AppIcon name="close" :size="18" />
            </button>
          </div>
          <nav class="mobile-menu__nav" aria-label="移动端导航">
            <RouterLink v-for="(link, index) in navLinks" :key="link.to" :to="link.to">
              <span class="mobile-menu__index">0{{ index + 1 }}</span>
              {{ link.label }}
            </RouterLink>
            <RouterLink :to="accountTo">
              <span class="mobile-menu__index">0{{ navLinks.length + 1 }}</span>
              {{ auth.isAuthed ? '我的账户' : '登录 / 注册' }}
            </RouterLink>
            <RouterLink to="/orders">
              <span class="mobile-menu__index">0{{ navLinks.length + 2 }}</span>
              我的订单
            </RouterLink>
          </nav>
          <div class="mobile-menu__foot">
            <p class="eyebrow">CURATED OBJECTS FOR QUIET LIVING</p>
            <p>为安静的日常，甄选经得起时间的好物。</p>
          </div>
        </div>
      </div>
    </Transition>

    <SearchOverlay :open="searchOpen" @close="searchOpen = false" />
  </header>
</template>

<style scoped>
.header {
  position: sticky;
  top: 0;
  z-index: 900;
  background: rgba(242, 238, 230, 0.9);
  backdrop-filter: blur(14px);
  transition:
    background 0.35s var(--ease),
    box-shadow 0.35s var(--ease);
}

.header.is-scrolled {
  background: rgba(242, 238, 230, 0.96);
  box-shadow: 0 1px 0 var(--line), 0 16px 32px rgba(23, 22, 19, 0.04);
}

.header__inner {
  display: grid;
  grid-template-columns: 1fr auto 1fr;
  align-items: center;
  height: var(--header-h);
  border-bottom: 1px solid var(--line);
}

.header__nav {
  display: flex;
  align-items: center;
  gap: clamp(20px, 3vw, 38px);
}

.header__nav-link {
  position: relative;
  padding: 6px 0;
  font-size: 11px;
  font-weight: 500;
  letter-spacing: 0.18em;
  text-transform: uppercase;
  color: var(--ink-soft);
  transition: color 0.25s var(--ease);
}

.header__nav-link::after {
  content: "";
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  height: 1px;
  background: var(--ink);
  transform: scaleX(0);
  transform-origin: left;
  transition: transform 0.35s var(--ease);
}

.header__nav-link:hover,
.header__nav-link.is-active {
  color: var(--ink);
}

.header__nav-link:hover::after,
.header__nav-link.is-active::after {
  transform: scaleX(1);
}

.header__mobile-toggle {
  display: none;
  color: var(--ink);
}

.wordmark {
  display: inline-flex;
  align-items: center;
  gap: 9px;
  white-space: nowrap;
}

.wordmark__star {
  color: var(--accent);
  font-size: 14px;
  transform: translateY(-1px);
}

.wordmark__text {
  font-family: var(--font-serif);
  font-size: 21px;
  letter-spacing: 0.26em;
  line-height: 1;
  white-space: nowrap;
}

.header__actions {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: clamp(16px, 2.4vw, 30px);
}

.header__action {
  position: relative;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 6px 0;
  color: var(--ink-soft);
  font-size: 10.5px;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  transition: color 0.25s var(--ease);
}

.header__action:hover {
  color: var(--ink);
}

.header__action-label {
  max-width: 120px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.header__badge {
  position: absolute;
  top: -4px;
  right: -12px;
  display: flex;
  align-items: center;
  justify-content: center;
  min-width: 17px;
  height: 17px;
  padding: 0 4px;
  border-radius: 999px;
  background: var(--accent);
  color: var(--paper-soft);
  font-size: 9px;
  letter-spacing: 0;
}

.mobile-menu {
  position: fixed;
  inset: 0;
  z-index: 950;
}

.mobile-menu__backdrop {
  position: absolute;
  inset: 0;
  background: rgba(23, 22, 19, 0.4);
}

.mobile-menu__panel {
  position: absolute;
  top: 0;
  bottom: 0;
  left: 0;
  display: flex;
  flex-direction: column;
  width: min(86vw, 380px);
  padding: 24px;
  background: var(--paper-soft);
  box-shadow: 30px 0 80px rgba(23, 22, 19, 0.18);
}

.mobile-menu__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding-bottom: 24px;
  border-bottom: 1px solid var(--line);
}

.mobile-menu__head button {
  color: var(--muted);
}

.mobile-menu__nav {
  display: flex;
  flex-direction: column;
  padding-top: 18px;
}

.mobile-menu__nav a {
  display: flex;
  align-items: baseline;
  gap: 16px;
  padding: 15px 0;
  border-bottom: 1px solid var(--line);
  font-family: var(--font-serif);
  font-size: 25px;
  line-height: 1.2;
}

.mobile-menu__index {
  color: var(--muted-light);
  font-family: var(--font-serif);
  font-size: 11px;
  letter-spacing: 0.1em;
}

.mobile-menu__foot {
  margin-top: auto;
  padding-top: 24px;
  color: var(--muted);
  font-size: 12px;
  line-height: 1.8;
}

.mobile-menu__foot .eyebrow {
  margin-bottom: 8px;
}

.menu-enter-active,
.menu-leave-active {
  transition: opacity 0.3s var(--ease);
}

.menu-enter-active .mobile-menu__panel,
.menu-leave-active .mobile-menu__panel {
  transition: transform 0.4s var(--ease-slow);
}

.menu-enter-from,
.menu-leave-to {
  opacity: 0;
}

.menu-enter-from .mobile-menu__panel,
.menu-leave-to .mobile-menu__panel {
  transform: translateX(-100%);
}

@media (max-width: 860px) {
  .header__inner {
    grid-template-columns: 1fr auto 1fr;
  }

  .header__nav {
    gap: 6px;
  }

  .header__nav-link {
    display: none;
  }

  .header__mobile-toggle {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 38px;
    height: 38px;
    margin-left: -8px;
  }

  .wordmark__text {
    font-size: 16px;
    letter-spacing: 0.2em;
  }

  .wordmark__star {
    font-size: 11px;
  }

  .header__actions {
    gap: 16px;
  }

  .header__action-label {
    display: none;
  }

  .header__action--cart .header__badge {
    right: -8px;
  }
}
</style>
