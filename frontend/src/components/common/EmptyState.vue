<script setup lang="ts">
withDefaults(
  defineProps<{
    title: string
    description?: string
    actionLabel?: string
    compact?: boolean
  }>(),
  { description: '', actionLabel: '', compact: false },
)

const emit = defineEmits<{ action: [] }>()
</script>

<template>
  <div class="empty" :class="{ 'empty--compact': compact }">
    <span class="empty__mark" aria-hidden="true">✦</span>
    <h3 class="empty__title serif">{{ title }}</h3>
    <p v-if="description" class="empty__desc">{{ description }}</p>
    <button v-if="actionLabel" class="btn btn--sm" @click="emit('action')">
      {{ actionLabel }}
    </button>
    <slot />
  </div>
</template>

<style scoped>
.empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 14px;
  padding: clamp(64px, 10vw, 120px) 24px;
  border: 1px solid var(--line);
  text-align: center;
}

.empty--compact {
  padding: 44px 24px;
}

.empty__mark {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 46px;
  height: 46px;
  margin-bottom: 6px;
  border: 1px solid var(--line-strong);
  border-radius: 50%;
  color: var(--accent);
  font-size: 15px;
}

.empty__title {
  font-size: clamp(24px, 3vw, 32px);
  line-height: 1.2;
}

.empty__desc {
  max-width: 420px;
  color: var(--muted);
  font-size: 13.5px;
  line-height: 1.8;
}

.empty .btn {
  margin-top: 12px;
}
</style>
