<script setup lang="ts">
import { computed } from 'vue'
import AppIcon from './AppIcon.vue'

const props = withDefaults(
  defineProps<{
    modelValue: number
    min?: number
    max?: number
    disabled?: boolean
    size?: 'sm' | 'md'
  }>(),
  { min: 1, max: 99, disabled: false, size: 'md' },
)

const emit = defineEmits<{ 'update:modelValue': [value: number] }>()

const canDecrease = computed(() => !props.disabled && props.modelValue > props.min)
const canIncrease = computed(() => !props.disabled && props.modelValue < props.max)

function change(delta: number) {
  if (props.disabled) return
  const next = Math.min(props.max, Math.max(props.min, props.modelValue + delta))
  if (next !== props.modelValue) emit('update:modelValue', next)
}

function onInput(event: Event) {
  const target = event.target as HTMLInputElement
  const parsed = Number(target.value.replace(/\D/g, ''))
  const next = Number.isFinite(parsed)
    ? Math.min(props.max, Math.max(props.min, parsed || props.min))
    : props.min
  emit('update:modelValue', next)
  target.value = String(next)
}
</script>

<template>
  <div class="stepper" :class="[`stepper--${size}`, { 'is-disabled': disabled }]">
    <button
      type="button"
      class="stepper__btn"
      :disabled="!canDecrease"
      aria-label="减少数量"
      @click="change(-1)"
    >
      <AppIcon name="minus" :size="14" />
    </button>
    <input
      class="stepper__input"
      type="text"
      inputmode="numeric"
      :value="modelValue"
      :disabled="disabled"
      aria-label="数量"
      @change="onInput"
    />
    <button
      type="button"
      class="stepper__btn"
      :disabled="!canIncrease"
      aria-label="增加数量"
      @click="change(1)"
    >
      <AppIcon name="plus" :size="14" />
    </button>
  </div>
</template>

<style scoped>
.stepper {
  display: inline-flex;
  align-items: stretch;
  height: 46px;
  border: 1px solid var(--line-strong);
}

.stepper--sm {
  height: 38px;
}

.stepper__btn {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 42px;
  color: var(--ink);
  transition: background 0.25s var(--ease);
}

.stepper--sm .stepper__btn {
  width: 34px;
}

.stepper__btn:hover:not(:disabled) {
  background: var(--paper-deep);
}

.stepper__btn:disabled {
  color: var(--muted-light);
  cursor: not-allowed;
}

.stepper__input {
  width: 42px;
  border: 0;
  border-left: 1px solid var(--line);
  border-right: 1px solid var(--line);
  background: transparent;
  color: var(--ink);
  font-size: 13px;
  text-align: center;
  outline: none;
}

.stepper--sm .stepper__input {
  width: 34px;
}

.stepper.is-disabled {
  opacity: 0.5;
}
</style>
