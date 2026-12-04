<script setup lang="ts">
import { computed } from 'vue'

const props = withDefaults(
  defineProps<{
    name: string
    size?: number | string
    strokeWidth?: number
  }>(),
  { size: 20, strokeWidth: 1.5 },
)

const ICONS: Record<string, string> = {
  search: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14|M16.5 16.5 21 21',
  bag: 'M6 8h12l-1 12H7L6 8z|M9 8V6a3 3 0 0 1 6 0v2',
  user: 'M12 4.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7|M5 20c1.2-3.8 3.7-5.5 7-5.5s5.8 1.7 7 5.5',
  heart:
    'M12 20s-7-4.35-7-9a4 4 0 0 1 7-2.65A4 4 0 0 1 19 11c0 4.65-7 9-7 9z',
  'heart-filled':
    'M12 20s-7-4.35-7-9a4 4 0 0 1 7-2.65A4 4 0 0 1 19 11c0 4.65-7 9-7 9z',
  star: 'M12 3l2.7 6 6.3.6-4.8 4.3 1.4 6.1L12 16.7 6.4 20l1.4-6.1L3 9.6 9.3 9 12 3z',
  'arrow-right': 'M4 12h15|M13 6l6 6-6 6',
  'arrow-left': 'M20 12H5|M11 6l-6 6 6 6',
  'chevron-down': 'm6 9 6 6 6-6',
  'chevron-right': 'm9 6 6 6-6 6',
  'chevron-left': 'm15 6-6 6 6 6',
  close: 'M6 6l12 12|M18 6 6 18',
  plus: 'M12 5v14|M5 12h14',
  minus: 'M5 12h14',
  check: 'm5 12 5 5L20 7',
  trash: 'M4 7h16|M9 7V5h6v2|M7 7l1 13h8l1-13|M10 11v5|M14 11v5',
  edit: 'M4 20h4L20 8l-4-4L4 16v4z|M14 6l4 4',
  menu: 'M3 7h18|M3 12h18|M3 17h18',
  ticket: 'M4 7h16v4a2 2 0 0 0 0 4v4H4v-4a2 2 0 0 0 0-4V7z|M13 7v12',
  truck:
    'M3 7h11v10H3z|M14 10h4l3 3v4h-7|M7 21a2 2 0 1 0 0-4 2 2 0 0 0 0 4|M18 21a2 2 0 1 0 0-4 2 2 0 0 0 0 4',
  location:
    'M12 21s-6-5.1-6-10a6 6 0 1 1 12 0c0 4.9-6 10-6 10z|M12 8a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5',
  clock: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18|M12 7v5l3 2',
  box: 'M4 8l8-4 8 4v8l-8 4-8-4V8z|M4 8l8 4 8-4|M12 12v8',
  logout: 'M14 4h5v16h-5|M10 8l-4 4 4 4|M6 12h9',
  upload: 'M12 16V4|M7 9l5-5 5 5|M4 16v4h16v-4',
  phone:
    'M7 3h3l1.5 4-2 1.5a12 12 0 0 0 6 6L17 12.5 21 14v3a3 3 0 0 1-3 3A15 15 0 0 1 3 6a3 3 0 0 1 3-3z',
  wechat:
    'M9.5 4C5.9 4 3 6.3 3 9.2c0 1.7 1 3.2 2.5 4.1l-.6 2 2.2-1.1c.7.2 1.5.3 2.4.3h.6|M14.5 8C10.9 8 8 10.3 8 13.2s2.9 5.2 6.5 5.2c.8 0 1.6-.1 2.3-.3l2.2 1.1-.6-2C20 16.3 21 14.9 21 13.2 21 10.3 18.1 8 14.5 8z',
}

const paths = computed(() => (ICONS[props.name] || '').split('|').filter(Boolean))
const filled = computed(() => props.name.endsWith('-filled') || props.name === 'star')
</script>

<template>
  <svg
    :width="size"
    :height="size"
    viewBox="0 0 24 24"
    :fill="filled ? 'currentColor' : 'none'"
    stroke="currentColor"
    :stroke-width="strokeWidth"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
  >
    <path v-for="(path, index) in paths" :key="index" :d="path" />
  </svg>
</template>
