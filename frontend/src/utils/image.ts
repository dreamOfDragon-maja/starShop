const FALLBACK = '/mock/placeholder.svg'

export function resolveImage(url?: string | null): string {
  if (!url) return FALLBACK
  const value = url.trim()
  if (!value) return FALLBACK
  if (/^(https?:)?\/\//i.test(value) || value.startsWith('data:') || value.startsWith('blob:')) {
    return value
  }
  if (value.startsWith('/mock/')) return value
  if (value.startsWith('/')) {
    const base = import.meta.env.VITE_ASSET_BASE || ''
    return `${base.replace(/\/$/, '')}${value}`
  }
  return value
}

export function handleImageError(event: Event): void {
  const img = event.target as HTMLImageElement
  if (img.dataset.fallback === '1') return
  img.dataset.fallback = '1'
  img.src = FALLBACK
}

export function imageList(primary?: string | null, gallery?: string[] | null): string[] {
  const list = (gallery || []).map((item) => resolveImage(item)).filter(Boolean)
  const first = resolveImage(primary)
  if (list.length === 0) return [first]
  if (!list.includes(first)) list.unshift(first)
  return list
}
