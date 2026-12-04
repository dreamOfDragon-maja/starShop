<script setup lang="ts">
import AppIcon from './AppIcon.vue'

withDefaults(
  defineProps<{
    index?: string
    kicker?: string
    title: string
    description?: string
    linkText?: string
    linkTo?: string
  }>(),
  { index: '', kicker: '', description: '', linkText: '', linkTo: '' },
)
</script>

<template>
  <header class="section-heading">
    <div class="section-heading__main">
      <p class="eyebrow">
        <span v-if="index" class="section-heading__index">{{ index }}</span>
        <span v-if="kicker">{{ kicker }}</span>
      </p>
      <h2 class="section-heading__title serif">{{ title }}</h2>
      <p v-if="description" class="section-heading__desc">{{ description }}</p>
    </div>
    <div class="section-heading__aside">
      <slot name="aside" />
      <RouterLink v-if="linkTo" :to="linkTo" class="section-heading__link">
        {{ linkText || '查看全部' }}
        <AppIcon name="arrow-right" :size="15" />
      </RouterLink>
    </div>
  </header>
</template>

<style scoped>
.section-heading {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 32px;
  margin-bottom: clamp(30px, 4vw, 52px);
}

.section-heading__main {
  max-width: 720px;
}

.section-heading__index {
  margin-right: 14px;
  color: var(--accent);
}

.section-heading__title {
  margin-top: 12px;
  font-size: clamp(30px, 4.4vw, 54px);
  line-height: 1.06;
  letter-spacing: -0.02em;
}

.section-heading__desc {
  margin-top: 14px;
  max-width: 520px;
  color: var(--muted);
  font-size: 13.5px;
  line-height: 1.8;
}

.section-heading__aside {
  display: flex;
  align-items: center;
  gap: 24px;
  padding-bottom: 4px;
  flex: 0 0 auto;
}

.section-heading__link {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  padding-bottom: 4px;
  border-bottom: 1px solid var(--ink);
  font-size: 10.5px;
  letter-spacing: 0.18em;
  text-transform: uppercase;
  transition: gap 0.3s var(--ease);
}

.section-heading__link:hover {
  gap: 15px;
}

@media (max-width: 700px) {
  .section-heading {
    align-items: flex-start;
    flex-direction: column;
    gap: 18px;
  }

  .section-heading__aside {
    width: 100%;
    justify-content: space-between;
  }
}
</style>
