<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { api } from '@/api'
import { useAuthStore } from '@/stores/auth'
import { useToastStore } from '@/stores/toast'
import AppIcon from '@/components/common/AppIcon.vue'

const route = useRoute()
const router = useRouter()
const auth = useAuthStore()
const toast = useToastStore()

type Mode = 'login' | 'register' | 'forgot'

const mode = ref<Mode>(route.query.mode === 'register' ? 'register' : 'login')
const loading = ref(false)
const errors = reactive<Record<string, string>>({})

const loginForm = reactive({
  username: '',
  password: '',
})

const registerForm = reactive({
  username: '',
  phone: '',
  password: '',
  confirmPassword: '',
})

const forgotForm = reactive({
  username: '',
  phone: '',
  passwordNew: '',
  confirmPassword: '',
})

const titles: Record<Mode, { eyebrow: string; title: string; desc: string }> = {
  login: {
    eyebrow: 'WELCOME BACK',
    title: '欢迎回来。',
    desc: '登录后，可以查看订单、收藏与专属优惠券。',
  },
  register: {
    eyebrow: 'JOIN STAR SHOP',
    title: '第一次见面。',
    desc: '创建账户，收藏喜欢的好物，也收藏此刻的心意。',
  },
  forgot: {
    eyebrow: 'RESET PASSWORD',
    title: '找回密码。',
    desc: '输入注册时使用的用户名与手机号，设置一个新密码。',
  },
}

const currentTitle = computed(() => titles[mode.value])

function clearErrors() {
  Object.keys(errors).forEach((key) => delete errors[key])
}

function switchMode(next: Mode) {
  clearErrors()
  mode.value = next
}

function safeRedirect(): string {
  const redirect = String(route.query.redirect || '/')
  return redirect.startsWith('/') && !redirect.startsWith('//') ? redirect : '/'
}

async function submitLogin() {
  clearErrors()
  if (!loginForm.username.trim()) errors.username = '请输入用户名'
  if (!loginForm.password) errors.password = '请输入密码'
  if (Object.keys(errors).length) return

  loading.value = true
  try {
    await auth.login({
      username: loginForm.username.trim(),
      password: loginForm.password,
    })
    toast.success('欢迎回来')
    await router.replace(safeRedirect())
  } catch (error) {
    toast.error((error as Error).message || '登录失败')
  } finally {
    loading.value = false
  }
}

async function submitRegister() {
  clearErrors()
  if (!registerForm.username.trim()) errors.username = '请输入用户名'
  if (!/^1[3-9]\d{9}$/.test(registerForm.phone.trim())) errors.phone = '请输入正确的手机号'
  if (registerForm.password.length < 6) errors.password = '密码至少 6 位'
  if (registerForm.password !== registerForm.confirmPassword) {
    errors.confirmPassword = '两次输入的密码不一致'
  }
  if (Object.keys(errors).length) return

  loading.value = true
  try {
    await auth.register({
      username: registerForm.username.trim(),
      phone: registerForm.phone.trim(),
      password: registerForm.password,
    })
    toast.success('账户已创建，欢迎加入')
    await router.replace(safeRedirect())
  } catch (error) {
    toast.error((error as Error).message || '注册失败')
  } finally {
    loading.value = false
  }
}

async function submitForgot() {
  clearErrors()
  if (!forgotForm.username.trim()) errors.username = '请输入用户名'
  if (!/^1[3-9]\d{9}$/.test(forgotForm.phone.trim())) errors.phone = '请输入正确的手机号'
  if (forgotForm.passwordNew.length < 6) errors.passwordNew = '密码至少 6 位'
  if (forgotForm.passwordNew !== forgotForm.confirmPassword) {
    errors.confirmPassword = '两次输入的密码不一致'
  }
  if (Object.keys(errors).length) return

  loading.value = true
  try {
    await api.auth.forgetPassword(
      forgotForm.username.trim(),
      forgotForm.phone.trim(),
      forgotForm.passwordNew,
    )
    toast.success('密码已重置，请使用新密码登录')
    loginForm.username = forgotForm.username.trim()
    loginForm.password = ''
    switchMode('login')
  } catch (error) {
    toast.error((error as Error).message || '重置失败')
  } finally {
    loading.value = false
  }
}

function submit() {
  if (mode.value === 'login') submitLogin()
  else if (mode.value === 'register') submitRegister()
  else submitForgot()
}
</script>

<template>
  <div class="login">
    <div class="login__visual">
      <img src="/mock/hero.svg" alt="STAR SHOP 静物" />
      <div class="login__visual-overlay" />
      <div class="login__quote">
        <span class="login__quote-mark" aria-hidden="true">✦</span>
        <p class="serif">好物不喧哗，<br />但会慢慢成为生活的一部分。</p>
        <span class="eyebrow">STAR SHOP · EST. 2026</span>
      </div>
    </div>

    <div class="login__panel">
      <div class="login__form-wrap">
        <p class="eyebrow">{{ currentTitle.eyebrow }}</p>
        <h1 class="login__title serif">{{ currentTitle.title }}</h1>
        <p class="login__desc">{{ currentTitle.desc }}</p>

        <div v-if="mode !== 'forgot'" class="login__tabs">
          <button :class="{ 'is-active': mode === 'login' }" @click="switchMode('login')">
            登录
          </button>
          <button :class="{ 'is-active': mode === 'register' }" @click="switchMode('register')">
            注册
          </button>
        </div>

        <form class="login__form" @submit.prevent="submit">
          <template v-if="mode === 'login'">
            <label class="field">
              <span class="field__label">用户名</span>
              <input
                v-model="loginForm.username"
                type="text"
                autocomplete="username"
                placeholder="请输入用户名"
              />
              <span v-if="errors.username" class="field__error">{{ errors.username }}</span>
            </label>
            <label class="field">
              <span class="field__label">密码</span>
              <input
                v-model="loginForm.password"
                type="password"
                autocomplete="current-password"
                placeholder="请输入密码"
              />
              <span v-if="errors.password" class="field__error">{{ errors.password }}</span>
            </label>
          </template>

          <template v-else-if="mode === 'register'">
            <label class="field">
              <span class="field__label">用户名</span>
              <input
                v-model="registerForm.username"
                type="text"
                autocomplete="username"
                placeholder="给自己取一个名字"
              />
              <span v-if="errors.username" class="field__error">{{ errors.username }}</span>
            </label>
            <label class="field">
              <span class="field__label">手机号</span>
              <input
                v-model="registerForm.phone"
                type="tel"
                autocomplete="tel"
                placeholder="11 位手机号"
              />
              <span v-if="errors.phone" class="field__error">{{ errors.phone }}</span>
            </label>
            <label class="field">
              <span class="field__label">密码</span>
              <input
                v-model="registerForm.password"
                type="password"
                autocomplete="new-password"
                placeholder="至少 6 位"
              />
              <span v-if="errors.password" class="field__error">{{ errors.password }}</span>
            </label>
            <label class="field">
              <span class="field__label">确认密码</span>
              <input
                v-model="registerForm.confirmPassword"
                type="password"
                autocomplete="new-password"
                placeholder="再次输入密码"
              />
              <span v-if="errors.confirmPassword" class="field__error">
                {{ errors.confirmPassword }}
              </span>
            </label>
          </template>

          <template v-else>
            <label class="field">
              <span class="field__label">用户名</span>
              <input
                v-model="forgotForm.username"
                type="text"
                autocomplete="username"
                placeholder="注册时使用的用户名"
              />
              <span v-if="errors.username" class="field__error">{{ errors.username }}</span>
            </label>
            <label class="field">
              <span class="field__label">手机号</span>
              <input
                v-model="forgotForm.phone"
                type="tel"
                autocomplete="tel"
                placeholder="注册时使用的手机号"
              />
              <span v-if="errors.phone" class="field__error">{{ errors.phone }}</span>
            </label>
            <label class="field">
              <span class="field__label">新密码</span>
              <input
                v-model="forgotForm.passwordNew"
                type="password"
                autocomplete="new-password"
                placeholder="至少 6 位"
              />
              <span v-if="errors.passwordNew" class="field__error">{{ errors.passwordNew }}</span>
            </label>
            <label class="field">
              <span class="field__label">确认新密码</span>
              <input
                v-model="forgotForm.confirmPassword"
                type="password"
                autocomplete="new-password"
                placeholder="再次输入新密码"
              />
              <span v-if="errors.confirmPassword" class="field__error">
                {{ errors.confirmPassword }}
              </span>
            </label>
          </template>

          <button class="btn btn--primary btn--block login__submit" type="submit" :disabled="loading">
            {{ loading ? '请稍候…' : mode === 'login' ? '登录' : mode === 'register' ? '创建账户' : '重置密码' }}
            <AppIcon name="arrow-right" :size="16" />
          </button>
        </form>

        <div class="login__links">
          <template v-if="mode === 'login'">
            <button @click="switchMode('forgot')">忘记密码？</button>
            <button @click="switchMode('register')">还没有账户？注册</button>
          </template>
          <template v-else-if="mode === 'register'">
            <button @click="switchMode('login')">已有账户？去登录</button>
          </template>
          <template v-else>
            <button @click="switchMode('login')">返回登录</button>
          </template>
        </div>

        <p class="login__terms">
          登录或注册即表示你同意本站的服务条款与隐私说明。<br />
          我们只会使用你的信息来完成订单与账户服务。
        </p>
      </div>
    </div>
  </div>
</template>

<style scoped>
.login {
  display: grid;
  grid-template-columns: minmax(0, 1.05fr) minmax(0, 0.95fr);
  min-height: calc(100vh - var(--header-h) - 34px);
}

.login__visual {
  position: relative;
  overflow: hidden;
  min-height: 560px;
  background: var(--paper-deep);
}

.login__visual img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.login__visual-overlay {
  position: absolute;
  inset: 0;
  background: linear-gradient(180deg, rgba(23, 22, 19, 0.04) 0%, rgba(23, 22, 19, 0.35) 100%);
}

.login__quote {
  position: absolute;
  left: clamp(28px, 5vw, 72px);
  bottom: clamp(28px, 5vw, 64px);
  right: clamp(28px, 5vw, 72px);
  color: var(--paper-soft);
}

.login__quote-mark {
  display: inline-block;
  margin-bottom: 18px;
  color: var(--accent-soft);
  font-size: 16px;
}

.login__quote p {
  font-size: clamp(26px, 3.2vw, 44px);
  line-height: 1.25;
  letter-spacing: -0.01em;
}

.login__quote .eyebrow {
  margin-top: 22px;
  color: rgba(250, 247, 240, 0.55);
}

.login__panel {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: clamp(36px, 6vw, 80px) var(--gutter);
  background: var(--paper-soft);
}

.login__form-wrap {
  width: min(100%, 380px);
}

.login__title {
  margin-top: 14px;
  font-size: clamp(38px, 4.6vw, 56px);
  line-height: 1.05;
  letter-spacing: -0.03em;
}

.login__desc {
  margin-top: 16px;
  color: var(--muted);
  font-size: 12.5px;
  line-height: 1.8;
}

.login__tabs {
  display: flex;
  gap: 28px;
  margin-top: 36px;
  border-bottom: 1px solid var(--line);
}

.login__tabs button {
  position: relative;
  padding-bottom: 10px;
  color: var(--muted);
  font-size: 11px;
  letter-spacing: 0.14em;
  transition: color 0.25s var(--ease);
}

.login__tabs button.is-active {
  color: var(--ink);
}

.login__tabs button.is-active::after {
  content: "";
  position: absolute;
  left: 0;
  right: 0;
  bottom: -1px;
  height: 1px;
  background: var(--ink);
}

.login__form {
  display: flex;
  flex-direction: column;
  gap: 22px;
  margin-top: 30px;
}

.login__submit {
  margin-top: 10px;
}

.login__links {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  margin-top: 20px;
}

.login__links button {
  color: var(--muted);
  font-size: 10.5px;
  letter-spacing: 0.04em;
  text-decoration: underline;
  text-underline-offset: 4px;
  transition: color 0.25s var(--ease);
}

.login__links button:hover {
  color: var(--ink);
}

.login__terms {
  margin-top: 40px;
  padding-top: 18px;
  border-top: 1px solid var(--line);
  color: var(--muted-light);
  font-size: 9.5px;
  line-height: 1.8;
}

@media (max-width: 960px) {
  .login {
    grid-template-columns: 1fr;
    min-height: 0;
  }

  .login__visual {
    display: none;
  }

  .login__panel {
    padding-top: 54px;
    padding-bottom: 80px;
  }
}
</style>
