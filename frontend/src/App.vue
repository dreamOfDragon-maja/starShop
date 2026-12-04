<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import AnnouncementBar from '@/components/layout/AnnouncementBar.vue'
import AppHeader from '@/components/layout/AppHeader.vue'
import AppFooter from '@/components/layout/AppFooter.vue'
import ToastHost from '@/components/common/ToastHost.vue'
import { useAuthStore } from '@/stores/auth'
import { useCartStore } from '@/stores/cart'
import { useToastStore } from '@/stores/toast'

const route = useRoute()
const router = useRouter()
const auth = useAuthStore()
const cart = useCartStore()
const toast = useToastStore()

const showFooter = computed(() => !route.meta.hideFooter)

async function handleUnauthorized() {
  if (!auth.isAuthed) return
  const wasAuthed = auth.isAuthed
  auth.clear()
  cart.reset()
  if (wasAuthed) {
    toast.error('登录已过期，请重新登录')
  }
  if (route.meta.requiresAuth) {
    await router.push({ path: '/login', query: { redirect: route.fullPath } })
  }
}

onMounted(async () => {
  window.addEventListener('starshop:unauthorized', handleUnauthorized)
  if (auth.isAuthed) {
    await Promise.allSettled([auth.fetchProfile(), cart.fetch()])
  }
})

onBeforeUnmount(() => {
  window.removeEventListener('starshop:unauthorized', handleUnauthorized)
})

watch(
  () => auth.isAuthed,
  (authed) => {
    if (authed) {
      cart.fetch()
    } else {
      cart.reset()
    }
  },
)
</script>

<template>
  <div class="app-shell">
    <AnnouncementBar />
    <AppHeader />

    <main class="app-main">
      <RouterView v-slot="{ Component }">
        <Transition name="page" mode="out-in">
          <component :is="Component" :key="route.fullPath" />
        </Transition>
      </RouterView>
    </main>

    <AppFooter v-if="showFooter" />
    <ToastHost />
  </div>
</template>
