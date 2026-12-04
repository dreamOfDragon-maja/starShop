<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { api } from '@/api'
import type { FactoryInfo } from '@/api/types'
import { mockAbout } from '@/mocks/data'
import { useAuthStore } from '@/stores/auth'
import { useToastStore } from '@/stores/toast'
import { resolveImage } from '@/utils/image'
import AppIcon from '@/components/common/AppIcon.vue'

const router = useRouter()
const auth = useAuthStore()
const toast = useToastStore()

const info = ref<FactoryInfo | null>(null)
const mocked = ref(false)
const loading = ref(true)
const heroImageFailed = ref(false)
const feedbackForm = reactive({ content: '', contact: '' })
const feedbackSending = ref(false)

const heroImage = computed(() => {
  if (heroImageFailed.value) return '/mock/story.svg'
  return resolveImage(info.value?.image || mockAbout.image)
})

function onHeroImageError() {
  heroImageFailed.value = true
}

const paragraphs = computed(() => {
  const text = info.value?.introduction || mockAbout.introduction || ''
  return text
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
})

const hasContact = computed(
  () =>
    Boolean(info.value?.serviceHotline) ||
    Boolean(info.value?.officialWechat) ||
    Boolean(info.value?.address),
)

async function loadAbout() {
  loading.value = true
  heroImageFailed.value = false
  try {
    const data = await api.about.info()
    if (data) {
      info.value = data
    } else {
      info.value = mockAbout
      mocked.value = true
    }
  } catch {
    info.value = mockAbout
    mocked.value = true
  } finally {
    loading.value = false
  }
}

async function submitFeedback() {
  if (!auth.isAuthed) {
    toast.info('登录后即可留下反馈')
    router.push({ path: '/login', query: { redirect: '/about#feedback' } })
    return
  }
  if (!feedbackForm.content.trim()) {
    toast.info('请先写下你的想法')
    return
  }
  feedbackSending.value = true
  try {
    await api.feedback.add({
      content: feedbackForm.content.trim(),
      contact: feedbackForm.contact.trim() || undefined,
    })
    toast.success('感谢你的反馈，我们会认真阅读')
    feedbackForm.content = ''
    feedbackForm.contact = ''
  } catch (error) {
    toast.error((error as Error).message || '提交失败')
  } finally {
    feedbackSending.value = false
  }
}

onMounted(loadAbout)
</script>

<template>
  <div class="about">
    <section class="about-hero">
      <div class="about-hero__media">
        <img :src="heroImage" alt="STAR SHOP 品牌" @error="onHeroImageError" />
      </div>
      <div class="about-hero__shade" aria-hidden="true" />
      <div class="container about-hero__inner">
        <p class="eyebrow">
          <span class="about-hero__index">STAR SHOP</span>
          OUR STORY
        </p>
        <h1 class="about-hero__title display">
          关于
          <br />
          <em>STAR SHOP</em>
        </h1>
        <p class="about-hero__sub">
          为安静的日常，挑选经得起时间的好物。
          <span v-if="mocked" class="about-hero__demo">演示内容</span>
        </p>
      </div>
    </section>

    <section class="section about-intro">
      <div class="container about-intro__inner">
        <div class="about-intro__statement">
          <p class="eyebrow">01 / WHY WE STARTED</p>
          <h2 class="serif">
            好物有温度，<br />
            生活才有回声。
          </h2>
        </div>
        <div class="about-intro__text">
          <p v-if="loading" class="muted">正在读取店铺故事…</p>
          <p v-for="(paragraph, index) in paragraphs" :key="index">{{ paragraph }}</p>
          <p>
            我们不追求把货架填满，只在意每一件东西是否值得被留下。希望你在使用它们的时候，
            能感受到一点被认真对待的日常。
          </p>
        </div>
      </div>
    </section>

    <section class="values">
      <div class="container">
        <div class="values__grid">
          <article>
            <span>01</span>
            <h3 class="serif">亲手挑选</h3>
            <p>每一件上架的商品，我们都亲自使用过。不完美可以，但必须诚实。</p>
          </article>
          <article>
            <span>02</span>
            <h3 class="serif">品质优先</h3>
            <p>与认真做产品的品牌和工厂合作，关注材质、做工与耐用性。</p>
          </article>
          <article>
            <span>03</span>
            <h3 class="serif">长期使用</h3>
            <p>选择耐用的材质与克制的设计，让好物陪你走过更长的时间。</p>
          </article>
        </div>
      </div>
    </section>

    <section class="section about-craft">
      <div class="container about-craft__inner">
        <div class="about-craft__media">
          <img src="/mock/story.svg" alt="工作台上的好物与工具" loading="lazy" />
        </div>
        <div class="about-craft__content">
          <p class="eyebrow">02 / FROM THE WORKSHOP</p>
          <h2 class="serif">
            从生产到日常，
            <br />
            中间只隔着一双认真挑选的手。
          </h2>
          <p>
            我们与认真做产品的品牌和工厂保持长期合作，关注材质、做工与耐用性。
            订单不会催促他们赶工，因为好东西本来就需要时间。
          </p>
          <p>
            包装使用可回收纸材与植物基缓冲材料。我们希望打开的瞬间是克制的，
            留下的东西也是。
          </p>
        </div>
      </div>
    </section>

    <section v-if="hasContact" class="section section--tight contact">
      <div class="container contact__inner">
        <div>
          <p class="eyebrow">03 / FIND US</p>
          <h2 class="serif">如果路过，欢迎来看看。</h2>
        </div>
        <dl class="contact__list">
          <div v-if="info?.address">
            <dt>地址</dt>
            <dd>{{ info.address }}</dd>
          </div>
          <div v-if="info?.serviceHotline">
            <dt>服务热线</dt>
            <dd>{{ info.serviceHotline }}</dd>
          </div>
          <div v-if="info?.officialWechat">
            <dt>官方微信</dt>
            <dd>{{ info.officialWechat }}</dd>
          </div>
        </dl>
      </div>
    </section>

    <section id="care" class="section section--tight policy">
      <div class="container policy__inner">
        <div class="policy__block">
          <p class="eyebrow">04 / SHIPPING & RETURNS</p>
          <h2 class="serif">配送与退换</h2>
          <p>
            订单会在付款后 1—3 个工作日内从仓库发出。每一件商品都会在发货前检查，
            并使用可回收材料仔细包装。
          </p>
          <p>
            若收到时有破损或遗漏，请在签收后 48 小时内联系我们，并保留原包装与快递面单，
            我们会尽快为你处理。
          </p>
        </div>
        <div id="privacy" class="policy__block">
          <p class="eyebrow">05 / PRIVACY</p>
          <h2 class="serif">隐私说明</h2>
          <p>
            我们只收集完成订单与账户服务所必需的信息，包括手机号、收货地址与订单记录。
            这些信息不会被出售给任何第三方。
          </p>
          <p>
            你可以随时在「我的账户」中修改个人资料。如需进一步处理账户信息，请联系我们。
          </p>
        </div>
      </div>
    </section>

    <section id="feedback" class="section feedback">
      <div class="container feedback__inner">
        <div class="feedback__head">
          <p class="eyebrow">06 / WRITE TO US</p>
          <h2 class="serif">想说点什么？</h2>
          <p>
            对商品、订单或页面有任何想法，都欢迎写下来。每一条留言我们都会认真阅读。
          </p>
        </div>

        <form class="feedback__form" @submit.prevent="submitFeedback">
          <label class="field">
            <span class="field__label">留言</span>
            <textarea
              v-model="feedbackForm.content"
              maxlength="500"
              placeholder="写下你的想法、建议或遇到的问题"
            />
          </label>
          <label class="field">
            <span class="field__label">联系方式（选填）</span>
            <input
              v-model="feedbackForm.contact"
              type="text"
              placeholder="手机号或常用邮箱，方便我们回复你"
            />
          </label>
          <div class="feedback__actions">
            <button class="btn btn--primary btn--sm" type="submit" :disabled="feedbackSending">
              {{ feedbackSending ? '发送中…' : '发送留言' }}
              <AppIcon name="arrow-right" :size="15" />
            </button>
            <span v-if="!auth.isAuthed">登录后即可提交，我们会为你保密。</span>
          </div>
        </form>
      </div>
    </section>
  </div>
</template>

<style scoped>
/* Hero */

.about-hero {
  position: relative;
  min-height: clamp(480px, 66vh, 700px);
  overflow: hidden;
  background: var(--paper-deep);
}

.about-hero__media,
.about-hero__shade {
  position: absolute;
  inset: 0;
}

.about-hero__media img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.about-hero__shade {
  background: linear-gradient(
    90deg,
    rgba(23, 22, 19, 0.68) 0%,
    rgba(23, 22, 19, 0.42) 40%,
    rgba(23, 22, 19, 0.12) 72%,
    transparent 100%
  );
}

.about-hero__inner {
  position: relative;
  display: flex;
  flex-direction: column;
  justify-content: center;
  min-height: clamp(480px, 66vh, 700px);
  padding-top: 60px;
  padding-bottom: 60px;
  color: var(--paper-soft);
}

.about-hero .eyebrow {
  color: rgba(250, 247, 240, 0.55);
}

.about-hero__index {
  margin-right: 14px;
  color: var(--accent-soft);
}

.about-hero__title {
  margin-top: 22px;
  font-size: clamp(56px, 9vw, 128px);
  line-height: 0.95;
  letter-spacing: -0.035em;
}

.about-hero__title em {
  color: var(--accent-soft);
  font-style: italic;
}

.about-hero__sub {
  margin-top: 24px;
  color: rgba(250, 247, 240, 0.7);
  font-size: 13.5px;
  letter-spacing: 0.04em;
}

.about-hero__demo {
  margin-left: 12px;
  padding: 2px 7px;
  border: 1px solid rgba(250, 247, 240, 0.35);
  font-size: 8.5px;
  letter-spacing: 0.1em;
}

/* Intro */

.about-intro__inner {
  display: grid;
  grid-template-columns: 0.9fr 1.1fr;
  gap: clamp(36px, 6vw, 110px);
  align-items: start;
}

.about-intro__statement h2 {
  margin-top: 16px;
  font-size: clamp(34px, 4.6vw, 58px);
  line-height: 1.12;
  letter-spacing: -0.02em;
}

.about-intro__text {
  display: flex;
  flex-direction: column;
  gap: 16px;
  padding-top: 44px;
  color: var(--muted);
  font-size: 13.5px;
  line-height: 1.95;
}

/* Values */

.values {
  padding: clamp(50px, 7vw, 90px) 0;
  background: var(--paper-soft);
}

.values__grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 1px;
  border: 1px solid var(--line);
  background: var(--line);
}

.values__grid article {
  padding: clamp(24px, 3.4vw, 42px);
  background: var(--paper-soft);
}

.values__grid span {
  color: var(--accent);
  font-family: var(--font-serif);
  font-size: 11px;
  letter-spacing: 0.1em;
}

.values__grid h3 {
  margin-top: 40px;
  font-size: clamp(22px, 2.4vw, 30px);
  font-weight: 400;
}

.values__grid p {
  margin-top: 12px;
  color: var(--muted);
  font-size: 12px;
  line-height: 1.85;
}

/* Craft */

.about-craft__inner {
  display: grid;
  grid-template-columns: 1.05fr 0.95fr;
  gap: clamp(36px, 6vw, 100px);
  align-items: center;
}

.about-craft__media {
  aspect-ratio: 7 / 5;
  overflow: hidden;
  background: var(--paper-deep);
}

.about-craft__media img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: transform 1.2s var(--ease-slow);
}

.about-craft__media:hover img {
  transform: scale(1.03);
}

.about-craft__content h2 {
  margin-top: 16px;
  font-size: clamp(30px, 4vw, 50px);
  line-height: 1.14;
  letter-spacing: -0.02em;
}

.about-craft__content p:not(.eyebrow) {
  margin-top: 16px;
  color: var(--muted);
  font-size: 13px;
  line-height: 1.9;
}

/* Contact */

.contact {
  background: var(--ink);
  color: var(--paper-soft);
}

.contact .eyebrow {
  color: rgba(250, 247, 240, 0.45);
}

.contact__inner {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: clamp(32px, 6vw, 100px);
}

.contact__inner h2 {
  margin-top: 14px;
  font-size: clamp(28px, 3.6vw, 44px);
  line-height: 1.15;
}

.contact__list {
  display: flex;
  flex-direction: column;
  gap: 14px;
  min-width: 260px;
  margin: 0;
}

.contact__list > div {
  display: flex;
  justify-content: space-between;
  gap: 24px;
  padding-bottom: 12px;
  border-bottom: 1px solid rgba(250, 247, 240, 0.14);
  font-size: 12px;
}

.contact__list dt {
  color: rgba(250, 247, 240, 0.45);
}

.contact__list dd {
  margin: 0;
  color: rgba(250, 247, 240, 0.85);
  text-align: right;
}

/* Policy */

.policy__inner {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: clamp(32px, 6vw, 90px);
}

.policy__block {
  scroll-margin-top: calc(var(--header-h) + 30px);
  padding-top: 24px;
  border-top: 1px solid var(--line);
}

.policy__block h2 {
  margin-top: 12px;
  font-size: clamp(24px, 3vw, 34px);
}

.policy__block p:not(.eyebrow) {
  margin-top: 12px;
  color: var(--muted);
  font-size: 12.5px;
  line-height: 1.9;
}

/* Feedback */

.feedback {
  background: var(--paper-soft);
}

.feedback__inner {
  display: grid;
  grid-template-columns: 0.8fr 1.2fr;
  gap: clamp(36px, 6vw, 100px);
}

.feedback__head h2 {
  margin-top: 14px;
  font-size: clamp(30px, 4vw, 48px);
}

.feedback__head p:not(.eyebrow) {
  margin-top: 14px;
  color: var(--muted);
  font-size: 12.5px;
  line-height: 1.85;
}

.feedback__form {
  display: flex;
  flex-direction: column;
  gap: 22px;
  scroll-margin-top: calc(var(--header-h) + 30px);
}

.feedback__actions {
  display: flex;
  align-items: center;
  gap: 18px;
}

.feedback__actions span {
  color: var(--muted-light);
  font-size: 9.5px;
}

@media (max-width: 960px) {
  .about-intro__inner,
  .about-craft__inner,
  .policy__inner,
  .feedback__inner {
    grid-template-columns: 1fr;
  }

  .about-intro__text {
    padding-top: 0;
  }

  .values__grid {
    grid-template-columns: 1fr;
  }

  .contact__inner {
    flex-direction: column;
  }

  .contact__list {
    width: 100%;
  }
}

@media (max-width: 600px) {
  .about-hero {
    min-height: 62vh;
  }

  .about-hero__inner {
    min-height: 62vh;
  }

  .about-hero__shade {
    background: linear-gradient(
      180deg,
      rgba(23, 22, 19, 0.42) 0%,
      rgba(23, 22, 19, 0.66) 100%
    );
  }

  .values__grid h3 {
    margin-top: 24px;
  }

  .feedback__actions {
    align-items: flex-start;
    flex-direction: column;
  }
}
</style>
