<script setup lang="ts">
import { useToastStore } from '@/stores/toast'
import AppIcon from './AppIcon.vue'

const toast = useToastStore()
</script>

<template>
  <div class="toast-host" aria-live="polite" aria-atomic="false">
    <TransitionGroup name="toast">
      <div
        v-for="item in toast.items"
        :key="item.id"
        class="toast"
        :class="`toast--${item.type}`"
        role="status"
      >
        <span class="toast__dot" />
        <p class="toast__message">{{ item.message }}</p>
        <button class="toast__close" aria-label="关闭提示" @click="toast.dismiss(item.id)">
          <AppIcon name="close" :size="13" />
        </button>
      </div>
    </TransitionGroup>
  </div>
</template>

<style scoped>
.toast-host {
  position: fixed;
  left: var(--gutter);
  bottom: 30px;
  z-index: 1200;
  display: flex;
  flex-direction: column;
  gap: 10px;
  pointer-events: none;
}

.toast {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  min-width: 260px;
  max-width: min(380px, calc(100vw - 40px));
  padding: 14px 16px;
  background: var(--ink);
  color: var(--paper-soft);
  box-shadow: 0 18px 40px rgba(23, 22, 19, 0.22);
  pointer-events: auto;
}

.toast__dot {
  width: 6px;
  height: 6px;
  margin-top: 8px;
  flex: 0 0 auto;
  border-radius: 50%;
  background: var(--paper-soft);
}

.toast--success .toast__dot {
  background: #a9bc9c;
}

.toast--error .toast__dot {
  background: #d98f7f;
}

.toast__message {
  flex: 1;
  font-size: 13px;
  line-height: 1.55;
  letter-spacing: 0.02em;
}

.toast__close {
  margin-top: 1px;
  color: rgba(250, 247, 240, 0.55);
  transition: color 0.25s var(--ease);
}

.toast__close:hover {
  color: var(--paper-soft);
}

.toast-enter-active,
.toast-leave-active {
  transition:
    opacity 0.35s var(--ease),
    transform 0.35s var(--ease);
}

.toast-enter-from,
.toast-leave-to {
  opacity: 0;
  transform: translateY(14px);
}

@media (max-width: 640px) {
  .toast-host {
    left: 20px;
    right: 20px;
    bottom: 20px;
  }

  .toast {
    min-width: 0;
    width: 100%;
    max-width: none;
  }
}
</style>
