<script setup lang="ts">
import { useRouter } from 'vue-router'
import AppIcon from '@/components/common/AppIcon.vue'

const router = useRouter()
</script>

<template>
  <div class="not-found">
    <div class="container not-found__inner">
      <p class="eyebrow">STAR SHOP · LOST PAGE</p>
      <p class="not-found__code serif">404</p>
      <h1 class="not-found__title serif">这一页，暂时不在。</h1>
      <p class="not-found__desc">
        可能它已经被收进了别处，或者链接少了一个字符。<br />
        回到商店，慢一点也没关系。
      </p>
      <div class="not-found__actions">
        <RouterLink to="/" class="btn btn--primary">回到首页</RouterLink>
        <RouterLink to="/shop" class="btn btn--text">
          浏览全部商品
          <AppIcon name="arrow-right" :size="15" />
        </RouterLink>
      </div>
      <button class="not-found__back" @click="router.back()">返回上一页</button>
    </div>
  </div>
</template>

<style scoped>
.not-found {
  display: flex;
  align-items: center;
  min-height: 62vh;
  padding: clamp(60px, 9vw, 110px) 0;
}

.not-found__inner {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  max-width: 620px;
}

.not-found__code {
  margin-top: 24px;
  color: var(--accent-soft);
  font-size: clamp(110px, 20vw, 220px);
  line-height: 0.8;
  letter-spacing: -0.04em;
}

.not-found__title {
  margin-top: 26px;
  font-size: clamp(32px, 4.4vw, 52px);
  line-height: 1.1;
}

.not-found__desc {
  margin-top: 16px;
  color: var(--muted);
  font-size: 13.5px;
  line-height: 1.9;
}

.not-found__actions {
  display: flex;
  align-items: center;
  gap: 28px;
  margin-top: 34px;
}

.not-found__back {
  margin-top: 30px;
  color: var(--muted);
  font-size: 10px;
  letter-spacing: 0.1em;
  text-decoration: underline;
  text-underline-offset: 4px;
}

.not-found__back:hover {
  color: var(--ink);
}

@media (max-width: 600px) {
  .not-found__actions {
    flex-direction: column;
    align-items: flex-start;
    gap: 18px;
  }
}
</style>
