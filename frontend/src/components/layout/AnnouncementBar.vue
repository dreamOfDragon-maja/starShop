<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'

const messages = [
  'STAR SHOP · 为安静的日常甄选好物',
  '每一件好物，都有它的来处',
  '慢慢挑选，认真生活',
  '新季好物已上架',
]

const index = ref(0)
let timer: number | undefined

onMounted(() => {
  timer = window.setInterval(() => {
    index.value = (index.value + 1) % messages.length
  }, 4200)
})

onBeforeUnmount(() => {
  if (timer) window.clearInterval(timer)
})
</script>

<template>
  <div class="announcement">
    <div class="container announcement__inner">
      <span class="announcement__tag">STAR SHOP</span>
      <div class="announcement__center">
        <Transition name="fade" mode="out-in">
          <p :key="index">{{ messages[index] }}</p>
        </Transition>
      </div>
      <span class="announcement__meta">CURATED OBJECTS FOR QUIET LIVING</span>
    </div>
  </div>
</template>

<style scoped>
.announcement {
  position: relative;
  z-index: 901;
  background: var(--ink);
  color: var(--paper-soft);
}

.announcement__inner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 24px;
  height: 34px;
  font-size: 9.5px;
  letter-spacing: 0.2em;
  text-transform: uppercase;
}

.announcement__tag {
  color: var(--accent-soft);
}

.announcement__center {
  flex: 1;
  text-align: center;
}

.announcement__center p {
  color: rgba(250, 247, 240, 0.78);
}

.announcement__meta {
  color: rgba(250, 247, 240, 0.4);
}

.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.45s var(--ease);
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}

@media (max-width: 860px) {
  .announcement__meta {
    display: none;
  }

  .announcement__inner {
    justify-content: center;
    height: 32px;
  }

  .announcement__tag {
    display: none;
  }
}
</style>
