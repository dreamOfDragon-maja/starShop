export function toNumber(value: unknown, fallback = 0): number {
  const num = Number(value)
  return Number.isFinite(num) ? num : fallback
}

/** 价格：整数不带小数，否则保留两位 */
export function formatPrice(value: unknown): string {
  const num = toNumber(value)
  const text = Number.isInteger(num) ? String(num) : num.toFixed(2)
  return `¥${text}`
}

export function formatAmount(value: unknown): string {
  return toNumber(value).toFixed(2)
}

export function formatDate(value?: string | null, withTime = true): string {
  if (!value) return '—'
  const normalized = value.replace('T', ' ')
  return withTime ? normalized.slice(0, 16) : normalized.slice(0, 10)
}

export function formatDateDot(value?: string | null): string {
  if (!value) return '—'
  return value.replace('T', ' ').slice(0, 10).replace(/-/g, '.')
}

export function formatCount(value: unknown): string {
  const num = toNumber(value)
  if (num >= 10000) return `${(num / 10000).toFixed(1)}w`
  if (num >= 1000) return `${(num / 1000).toFixed(1)}k`
  return String(num)
}

export const ORDER_STATUS_LABEL: Record<string, string> = {
  pendingPayment: '待支付',
  pendingConfirm: '待确认',
  pendingShipment: '待发货',
  pendingReceipt: '待收货',
  completed: '已完成',
  cancelled: '已取消',
  afterSale: '售后中',
  evaluated: '已评价',
  reviewed: '已追评',
}

export function orderStatusLabel(status?: string | null): string {
  if (!status) return '未知状态'
  return ORDER_STATUS_LABEL[status] || status
}

export function orderStatusTone(status?: string | null): 'wait' | 'progress' | 'done' | 'closed' {
  switch (status) {
    case 'pendingPayment':
    case 'pendingConfirm':
      return 'wait'
    case 'pendingShipment':
    case 'pendingReceipt':
    case 'afterSale':
      return 'progress'
    case 'completed':
    case 'evaluated':
    case 'reviewed':
      return 'done'
    case 'cancelled':
    default:
      return 'closed'
  }
}

export function splitImages(value?: string | null): string[] {
  if (!value) return []
  return value
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean)
}

export function couponValue(coupon: {
  couponType: number
  faceValue?: number | null
  discountRate?: number | null
}): string {
  if (coupon.couponType === 2 && coupon.discountRate != null) {
    return `${toNumber(coupon.discountRate)}折`
  }
  return `¥${toNumber(coupon.faceValue)}`
}

export function couponTypeLabel(type: number): string {
  switch (type) {
    case 1:
      return '满减券'
    case 2:
      return '折扣券'
    case 3:
      return '无门槛'
    case 4:
      return '单品券'
    default:
      return '优惠券'
  }
}

export function couponRule(coupon: {
  couponType: number
  minSpend?: number | null
  maxDiscount?: number | null
}): string {
  if (coupon.couponType === 1) {
    return coupon.minSpend ? `满 ¥${toNumber(coupon.minSpend)} 可用` : '满减优惠'
  }
  if (coupon.couponType === 2) {
    return coupon.maxDiscount ? `最高减 ¥${toNumber(coupon.maxDiscount)}` : '折扣优惠'
  }
  if (coupon.couponType === 3) return '无门槛使用'
  return '指定商品可用'
}

export function couponValidity(coupon: {
  validMode?: number
  receiveValidDays?: number | null
  validStart?: string | null
  validEnd?: string | null
}): string {
  if (coupon.validMode === 2 && coupon.receiveValidDays) {
    return `领取后 ${coupon.receiveValidDays} 天内有效`
  }
  if (coupon.validStart && coupon.validEnd) {
    return `${formatDateDot(coupon.validStart)} — ${formatDateDot(coupon.validEnd)}`
  }
  return '有效期以券面为准'
}

export function maskPhone(phone?: string | null): string {
  if (!phone || phone.length < 7) return phone || '—'
  return `${phone.slice(0, 3)}****${phone.slice(-4)}`
}
