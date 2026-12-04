<script setup lang="ts">
import { onBeforeUnmount, onMounted, useId, watch } from 'vue'
import AppIcon from './AppIcon.vue'

const props = withDefaults(
  defineProps<{
    open: boolean
    title?: string
    eyebrow?: string
    size?: 'sm' | 'md' | 'lg'
    closeOnOverlay?: boolean
  }>(),
  { title: '', eyebrow: 'STAR SHOP', size: 'md', closeOnOverlay: true },
)

const emit = defineEmits<{ close: [] }>()
const titleId = useId()

let lockCount = 0
let previousOverflow = ''

function lockScroll() {
  if (lockCount === 0) {
    previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
  }
  lockCount += 1
}

function unlockScroll() {
  lockCount = Math.max(0, lockCount - 1)
  if (lockCount === 0) {
    document.body.style.overflow = previousOverflow
  }
}

watch(
  () => props.open,
  (open, wasOpen) => {
    if (open) lockScroll()
    else if (wasOpen) unlockScroll()
  },
  { immediate: true },
)

function onKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape' && props.open) emit('close')
}

onMounted(() => window.addEventListener('keydown', onKeydown))

onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKeydown)
  if (props.open) unlockScroll()
})

function onOverlayClick() {
  if (props.closeOnOverlay) emit('close')
}
</script>

<template>
  <Teleport to="body">
    <Transition name="modal">
      <div v-if="open" class="modal" role="presentation" @click.self="onOverlayClick">
        <div class="modal__backdrop" aria-hidden="true" />
        <div
          class="modal__panel"
          :class="`modal__panel--${size}`"
          role="dialog"
          aria-modal="true"
          :aria-labelledby="title ? titleId : undefined"
        >
          <header class="modal__head">
            <div>
              <p v-if="eyebrow" class="eyebrow">{{ eyebrow }}</p>
              <h2 v-if="title" :id="titleId" class="modal__title serif">{{ title }}</h2>
            </div>
            <button class="modal__close" aria-label="关闭" @click="emit('close')">
              <AppIcon name="close" :size="18" />
            </button>
          </header>

          <div class="modal__body">
            <slot />
          </div>

          <footer v-if="$slots.footer" class="modal__foot">
            <slot name="footer" />
          </footer>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
.modal {
  position: fixed;
  inset: 0;
  z-index: 1100;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px;
}

.modal__backdrop {
  position: absolute;
  inset: 0;
  background: rgba(23, 22, 19, 0.42);
  backdrop-filter: blur(3px);
}

.modal__panel {
  position: relative;
  display: flex;
  flex-direction: column;
  width: 100%;
  max-height: min(86vh, 860px);
  background: var(--paper-soft);
  box-shadow: 0 40px 100px rgba(23, 22, 19, 0.28);
}

.modal__panel--sm {
  max-width: 460px;
}

.modal__panel--md {
  max-width: 620px;
}

.modal__panel--lg {
  max-width: 860px;
}

.modal__head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 24px;
  padding: 28px 32px 20px;
  border-bottom: 1px solid var(--line);
}

.modal__title {
  margin-top: 8px;
  font-size: clamp(24px, 3vw, 32px);
  line-height: 1.1;
}

.modal__close {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 38px;
  height: 38px;
  margin-top: -4px;
  margin-right: -6px;
  color: var(--muted);
  transition:
    color 0.25s var(--ease),
    transform 0.25s var(--ease);
}

.modal__close:hover {
  color: var(--ink);
  transform: rotate(90deg);
}

.modal__body {
  flex: 1;
  overflow-y: auto;
  padding: 26px 32px;
}

.modal__foot {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 12px;
  padding: 20px 32px 26px;
  border-top: 1px solid var(--line);
}

.modal-enter-active,
.modal-leave-active {
  transition: opacity 0.3s var(--ease);
}

.modal-enter-active .modal__panel,
.modal-leave-active .modal__panel {
  transition: transform 0.35s var(--ease-slow);
}

.modal-enter-from,
.modal-leave-to {
  opacity: 0;
}

.modal-enter-from .modal__panel,
.modal-leave-to .modal__panel {
  transform: translateY(18px) scale(0.985);
}

@media (max-width: 640px) {
  .modal {
    padding: 0;
    align-items: flex-end;
  }

  .modal__panel {
    max-height: 92vh;
  }

  .modal__head,
  .modal__body,
  .modal__foot {
    padding-left: 20px;
    padding-right: 20px;
  }
}
</style>
