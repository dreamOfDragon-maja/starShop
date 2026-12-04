<script setup lang="ts">
import { computed } from 'vue'
import type { Coupon, UserCoupon } from '@/api/types'
import {
  couponRule,
  couponTypeLabel,
  couponValidity,
  couponValue,
  toNumber,
} from '@/utils/format'

const props = withDefaults(
  defineProps<{
    coupon: Coupon | UserCoupon
    mode?: 'claim' | 'select'
    selected?: boolean
    disabled?: boolean
  }>(),
  { mode: 'claim', selected: false, disabled: false },
)

const emit = defineEmits<{ receive: []; select: [] }>()

const isUserCoupon = computed(() => 'couponUserId' in props.coupon)
const displayValue = computed(() =>
  couponValue({
    couponType: props.coupon.couponType,
    faceValue: props.coupon.faceValue,
    discountRate: props.coupon.discountRate,
  }),
)
const typeLabel = computed(() => couponTypeLabel(props.coupon.couponType))
const rule = computed(() =>
  couponRule({
    couponType: props.coupon.couponType,
    minSpend: props.coupon.minSpend,
    maxDiscount: props.coupon.maxDiscount,
  }),
)
const validity = computed(() => {
  if (isUserCoupon.value) {
    const userCoupon = props.coupon as UserCoupon
    if (userCoupon.validStart && userCoupon.validEnd) {
      return `${userCoupon.validStart.slice(0, 10).replace(/-/g, '.')} — ${userCoupon.validEnd
        .slice(0, 10)
        .replace(/-/g, '.')}`
    }
    return '以券面有效期为准'
  }
  return couponValidity(props.coupon as Coupon)
})

const claimable = computed(() => {
  if (isUserCoupon.value) return false
  const coupon = props.coupon as Coupon
  return Boolean(coupon.canReceive) && !coupon.soldOut
})

const claimLabel = computed(() => {
  const coupon = props.coupon as Coupon
  if (coupon.soldOut) return '已领完'
  if (coupon.canReceive) return '立即领取'
  return '已达领取上限'
})

const userReason = computed(() => {
  if (!isUserCoupon.value) return ''
  const coupon = props.coupon as UserCoupon
  if (coupon.usable) {
    return coupon.discountAmount
      ? `本单可减 ¥${toNumber(coupon.discountAmount)}`
      : '本单可用'
  }
  return coupon.reason || '不适用于当前订单'
})

const limitHint = computed(() => {
  if (isUserCoupon.value) return ''
  const coupon = props.coupon as Coupon
  return coupon.limitPerPerson ? `每人限领 ${coupon.limitPerPerson} 张` : '数量有限'
})

const isDisabled = computed(
  () => props.disabled || (isUserCoupon.value && !(props.coupon as UserCoupon).usable),
)

function onCardClick() {
  if (props.mode === 'select' && !isDisabled.value) emit('select')
}

function onCardKeydown(event: KeyboardEvent) {
  if (event.key === 'Enter' && props.mode === 'select' && !isDisabled.value) emit('select')
}
</script>

<template>
  <article
    class="ticket"
    :class="{
      'is-selected': selected,
      'is-disabled': isDisabled,
      'is-interactive': mode === 'select',
    }"
    :tabindex="mode === 'select' ? 0 : undefined"
    :role="mode === 'select' ? 'button' : undefined"
    :aria-pressed="mode === 'select' ? selected : undefined"
    :aria-disabled="mode === 'select' ? isDisabled : undefined"
    @click="onCardClick"
    @keydown="onCardKeydown"
  >
    <div class="ticket__value">
      <span class="ticket__amount">{{ displayValue }}</span>
      <span class="ticket__type">{{ typeLabel }}</span>
    </div>

    <div class="ticket__body">
      <div class="ticket__top">
        <h3 class="ticket__name serif">{{ coupon.activityName }}</h3>
        <span class="ticket__mark" aria-hidden="true">✦</span>
      </div>
      <p class="ticket__rule">{{ rule }}</p>
      <p class="ticket__valid">{{ validity }}</p>

      <div class="ticket__foot">
        <span v-if="isUserCoupon" class="ticket__hint" :class="{ 'is-usable': !isDisabled }">
          {{ userReason }}
        </span>
        <span v-else class="ticket__hint">{{ limitHint }}</span>

        <button
          v-if="mode === 'claim'"
          type="button"
          class="ticket__btn"
          :disabled="!claimable"
          @click.stop="emit('receive')"
        >
          {{ claimLabel }}
        </button>
        <span v-else class="ticket__select">
          {{ isDisabled ? '不可用' : selected ? '已选择' : '选择此券' }}
        </span>
      </div>
    </div>
  </article>
</template>

<style scoped>
.ticket {
  position: relative;
  display: grid;
  grid-template-columns: 138px minmax(0, 1fr);
  overflow: hidden;
  border: 1px solid var(--line);
  background: var(--paper-soft);
  transition:
    border-color 0.3s var(--ease),
    box-shadow 0.3s var(--ease),
    transform 0.3s var(--ease);
}

.ticket.is-interactive {
  cursor: pointer;
  outline: none;
}

.ticket.is-interactive:hover,
.ticket.is-interactive:focus-visible {
  border-color: var(--line-strong);
  transform: translateY(-2px);
  box-shadow: 0 16px 30px rgba(23, 22, 19, 0.06);
}

.ticket.is-selected {
  border-color: var(--ink);
  box-shadow: 0 0 0 1px var(--ink) inset;
}

.ticket.is-disabled {
  opacity: 0.6;
}

.ticket.is-disabled.is-interactive {
  cursor: not-allowed;
}

.ticket.is-disabled.is-interactive:hover {
  transform: none;
  box-shadow: none;
}

.ticket__value {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 6px;
  padding: 24px 12px;
  background: var(--paper-deep);
  color: var(--ink);
}

.ticket.is-selected .ticket__value {
  background: var(--ink);
  color: var(--paper-soft);
}

.ticket__value::after {
  content: "";
  position: absolute;
  top: 0;
  right: -1px;
  bottom: 0;
  border-right: 1px dashed var(--line-strong);
}

.ticket__value::before {
  content: "";
  position: absolute;
  top: -7px;
  right: -7px;
  width: 13px;
  height: 13px;
  border-radius: 50%;
  background: var(--paper);
}

.ticket__amount {
  font-family: var(--font-serif);
  font-size: clamp(26px, 3vw, 34px);
  line-height: 1;
  letter-spacing: -0.02em;
}

.ticket__type {
  font-size: 8.5px;
  letter-spacing: 0.16em;
  color: var(--muted);
}

.ticket.is-selected .ticket__type {
  color: rgba(250, 247, 240, 0.55);
}

.ticket__body {
  position: relative;
  display: flex;
  flex-direction: column;
  min-width: 0;
  padding: 20px 20px 18px;
}

.ticket__body::before {
  content: "";
  position: absolute;
  right: -7px;
  bottom: -7px;
  width: 13px;
  height: 13px;
  border-radius: 50%;
  background: var(--paper);
}

.ticket__top {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
}

.ticket__name {
  overflow: hidden;
  font-size: 19px;
  line-height: 1.35;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.ticket__mark {
  flex: 0 0 auto;
  color: var(--accent-soft);
  font-size: 10px;
}

.ticket__rule {
  margin-top: 7px;
  color: var(--ink-soft);
  font-size: 11px;
  letter-spacing: 0.04em;
}

.ticket__valid {
  margin-top: 4px;
  color: var(--muted-light);
  font-size: 9.5px;
  letter-spacing: 0.04em;
}

.ticket__foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-top: auto;
  padding-top: 16px;
}

.ticket__hint {
  min-width: 0;
  color: var(--muted);
  font-size: 9.5px;
  letter-spacing: 0.02em;
}

.ticket__hint.is-usable {
  color: var(--accent);
}

.ticket__btn {
  flex: 0 0 auto;
  padding: 7px 14px;
  border: 1px solid var(--ink);
  color: var(--ink);
  font-size: 9px;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  transition:
    background 0.3s var(--ease),
    color 0.3s var(--ease);
}

.ticket__btn:hover:not(:disabled) {
  background: var(--ink);
  color: var(--paper-soft);
}

.ticket__btn:disabled {
  border-color: var(--line);
  color: var(--muted-light);
  cursor: not-allowed;
}

.ticket__select {
  flex: 0 0 auto;
  color: var(--muted);
  font-size: 9px;
  letter-spacing: 0.14em;
  text-transform: uppercase;
}

.ticket.is-selected .ticket__select {
  color: var(--accent);
}

@media (max-width: 520px) {
  .ticket {
    grid-template-columns: 112px minmax(0, 1fr);
  }

  .ticket__body {
    padding: 16px;
  }

  .ticket__name {
    font-size: 17px;
  }

  .ticket__foot {
    align-items: flex-start;
    flex-direction: column;
    gap: 8px;
  }
}
</style>
