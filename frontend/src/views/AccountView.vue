<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { api } from '@/api'
import type { Address, SimpleProduct, UserDetail } from '@/api/types'
import { useAuthStore } from '@/stores/auth'
import { useToastStore } from '@/stores/toast'
import { maskPhone } from '@/utils/format'
import { resolveImage } from '@/utils/image'
import AppIcon from '@/components/common/AppIcon.vue'
import AppModal from '@/components/common/AppModal.vue'
import EmptyState from '@/components/common/EmptyState.vue'
import AddressModal from '@/components/account/AddressModal.vue'
import ProductCard from '@/components/product/ProductCard.vue'

const route = useRoute()
const router = useRouter()
const auth = useAuthStore()
const toast = useToastStore()

type TabKey = 'profile' | 'addresses' | 'collections' | 'security'

const tabs: { key: TabKey; label: string; note: string }[] = [
  { key: 'profile', label: '个人资料', note: 'PROFILE' },
  { key: 'addresses', label: '收货地址', note: 'ADDRESS' },
  { key: 'collections', label: '我的收藏', note: 'COLLECTION' },
  { key: 'security', label: '账户安全', note: 'SECURITY' },
]

const activeTab = computed<TabKey>(() => {
  const tab = String(route.query.tab || '')
  return tabs.some((item) => item.key === tab) ? (tab as TabKey) : 'profile'
})

function switchTab(key: TabKey) {
  router.replace({ path: '/account', query: key === 'profile' ? {} : { tab: key } })
}

/* ---------- Profile ---------- */

const detail = ref<UserDetail | null>(null)
const profileLoading = ref(true)
const savingProfile = ref(false)
const uploadingAvatar = ref(false)
const avatarInput = ref<HTMLInputElement | null>(null)

const profileForm = reactive({
  nickname: '',
  phone: '',
  avatar: '',
})
const profileErrors = reactive<Record<string, string>>({})

const avatarFailed = ref(false)
const avatarPreview = computed(() => {
  if (avatarFailed.value) return ''
  const source = profileForm.avatar || auth.avatar
  return source ? resolveImage(source) : ''
})

watch(
  () => profileForm.avatar,
  () => {
    avatarFailed.value = false
  },
)

function onAvatarError() {
  avatarFailed.value = true
}

async function loadProfile() {
  profileLoading.value = true
  try {
    const data = await api.user.detail()
    detail.value = data || null
    profileForm.nickname = data?.nickname || auth.user?.nickname || ''
    profileForm.phone = data?.phone || auth.user?.phone || ''
    profileForm.avatar = data?.avatar || auth.user?.avatar || ''
    avatarFailed.value = false
  } catch (error) {
    toast.error((error as Error).message || '资料加载失败')
  } finally {
    profileLoading.value = false
  }
}

function triggerAvatarUpload() {
  avatarInput.value?.click()
}

async function onAvatarSelected(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  input.value = ''
  if (!file) return
  if (!file.type.startsWith('image/')) {
    toast.info('请选择图片文件')
    return
  }
  if (file.size > 5 * 1024 * 1024) {
    toast.info('图片大小请控制在 5MB 以内')
    return
  }
  uploadingAvatar.value = true
  try {
    const url = await api.upload.image(file)
    profileForm.avatar = url
    avatarFailed.value = false
    toast.success('头像已上传，保存后生效')
  } catch (error) {
    toast.error((error as Error).message || '头像上传失败')
  } finally {
    uploadingAvatar.value = false
  }
}

async function saveProfile() {
  Object.keys(profileErrors).forEach((key) => delete profileErrors[key])
  if (!/^1[3-9]\d{9}$/.test(profileForm.phone.trim())) {
    profileErrors.phone = '请输入正确的手机号'
  }
  if (Object.keys(profileErrors).length) return

  savingProfile.value = true
  try {
    await api.user.update({
      nickname: profileForm.nickname.trim() || undefined,
      avatar: profileForm.avatar.trim() || undefined,
      phone: profileForm.phone.trim(),
    })
    auth.setUser({
      id: detail.value?.id || auth.user?.id || '',
      nickname: profileForm.nickname.trim() || auth.user?.nickname,
      avatar: profileForm.avatar.trim() || null,
      phone: profileForm.phone.trim(),
      openid: auth.user?.openid,
    })
    toast.success('资料已保存')
  } catch (error) {
    toast.error((error as Error).message || '保存失败')
  } finally {
    savingProfile.value = false
  }
}

/* ---------- Addresses ---------- */

const addresses = ref<Address[]>([])
const addressesLoading = ref(false)
const addressModalOpen = ref(false)
const editingAddress = ref<Address | null>(null)

async function loadAddresses() {
  addressesLoading.value = true
  try {
    const data = await api.address.list()
    addresses.value = data || []
  } catch (error) {
    toast.error((error as Error).message || '地址加载失败')
  } finally {
    addressesLoading.value = false
  }
}

function openAddressModal(address: Address | null) {
  editingAddress.value = address
  addressModalOpen.value = true
}

async function onAddressSaved() {
  addressModalOpen.value = false
  editingAddress.value = null
  await loadAddresses()
}

function askDeleteAddress(address: Address) {
  confirmState.value = {
    title: '删除收货地址',
    description: `确定要删除「${address.receiver}」的收货地址吗？`,
    actionLabel: '删除',
    run: async () => {
      await api.address.remove(address.id)
      toast.success('地址已删除')
      await loadAddresses()
    },
  }
}

async function setDefaultAddress(address: Address) {
  try {
    await api.address.update({
      id: String(address.id),
      receiver: address.receiver,
      phone: address.phone,
      province: address.province,
      city: address.city,
      district: address.district,
      detailAddress: address.detailAddress,
      isDefault: true,
    })
    toast.success('已设为默认地址')
    await loadAddresses()
  } catch (error) {
    toast.error((error as Error).message || '设置失败')
  }
}

/* ---------- Collections ---------- */

const collections = ref<SimpleProduct[]>([])
const collectionsLoading = ref(false)
const collectionsEnd = ref(false)
const collectionSortValue = ref<string | undefined>()
const collectionSortId = ref<number | undefined>()

async function loadCollections(reset = true) {
  collectionsLoading.value = true
  if (reset) {
    collections.value = []
    collectionsEnd.value = false
    collectionSortValue.value = undefined
    collectionSortId.value = undefined
  }
  try {
    const data = await api.user.collections({
      sortValue: reset ? undefined : collectionSortValue.value,
      sortId: reset ? undefined : collectionSortId.value,
      querySize: 9,
    })
    collections.value = reset
      ? data.list || []
      : [...collections.value, ...(data.list || [])]
    collectionSortValue.value = data.simpleCursorCommonEntity?.sortValue || undefined
    collectionSortId.value = data.simpleCursorCommonEntity?.sortId || undefined
    collectionsEnd.value = Boolean(data.isEnd)
  } catch (error) {
    if (reset) toast.error((error as Error).message || '收藏加载失败')
  } finally {
    collectionsLoading.value = false
  }
}

function askRemoveCollection(product: SimpleProduct) {
  confirmState.value = {
    title: '取消收藏',
    description: `确定要将「${product.name}」从收藏中移除吗？`,
    actionLabel: '移除',
    run: async () => {
      await api.user.removeCollection(String(product.id))
      collections.value = collections.value.filter((item) => item.id !== product.id)
      toast.success('已取消收藏')
    },
  }
}

/* ---------- Security ---------- */

const passwordForm = reactive({
  username: auth.username || '',
  passwordOld: '',
  passwordNew: '',
  confirm: '',
})
const passwordErrors = reactive<Record<string, string>>({})
const changingPassword = ref(false)

async function changePassword() {
  Object.keys(passwordErrors).forEach((key) => delete passwordErrors[key])
  if (!passwordForm.username.trim()) passwordErrors.username = '请输入用户名'
  if (!passwordForm.passwordOld) passwordErrors.passwordOld = '请输入当前密码'
  if (passwordForm.passwordNew.length < 6) passwordErrors.passwordNew = '新密码至少 6 位'
  if (passwordForm.passwordNew !== passwordForm.confirm) {
    passwordErrors.confirm = '两次输入的新密码不一致'
  }
  if (Object.keys(passwordErrors).length) return

  changingPassword.value = true
  try {
    await api.auth.changePassword(
      passwordForm.username.trim(),
      passwordForm.passwordOld,
      passwordForm.passwordNew,
    )
    toast.success('密码已修改，请重新登录')
    await auth.logout(false)
    router.replace('/login')
  } catch (error) {
    toast.error((error as Error).message || '密码修改失败')
  } finally {
    changingPassword.value = false
  }
}

/* ---------- Shared ---------- */

const confirmState = ref<{
  title: string
  description: string
  actionLabel: string
  run: () => Promise<void>
} | null>(null)
const confirmLoading = ref(false)

async function runConfirm() {
  if (!confirmState.value) return
  confirmLoading.value = true
  try {
    await confirmState.value.run()
    confirmState.value = null
  } catch (error) {
    toast.error((error as Error).message || '操作失败')
  } finally {
    confirmLoading.value = false
  }
}

async function logout() {
  await auth.logout()
  toast.success('已退出登录')
  router.replace('/')
}

onMounted(async () => {
  await loadProfile()
  if (activeTab.value === 'addresses') await loadAddresses()
  if (activeTab.value === 'collections') await loadCollections(true)
})
</script>

<template>
  <div class="account">
    <header class="account__head">
      <div class="container">
        <p class="eyebrow">
          <span class="account__head-index">STAR SHOP</span>
          MY ACCOUNT
        </p>
        <div class="account__head-row">
          <div class="account__identity">
            <div class="account__avatar">
              <img
                v-if="avatarPreview"
                :src="avatarPreview"
                :alt="auth.displayName"
                @error="onAvatarError"
              />
              <span v-else>{{ auth.displayName.slice(0, 1) }}</span>
            </div>
            <div>
              <h1 class="account__title serif">{{ auth.displayName }}</h1>
              <p class="account__meta">
                <span v-if="auth.user?.phone">{{ maskPhone(auth.user.phone) }}</span>
                <span v-if="auth.username">@{{ auth.username }}</span>
              </p>
            </div>
          </div>
          <button class="account__logout" @click="logout">
            <AppIcon name="logout" :size="15" />
            退出登录
          </button>
        </div>
      </div>
    </header>

    <div class="container account__layout">
      <aside class="account__aside">
        <p class="eyebrow">ACCOUNT MENU</p>
        <nav class="account__nav" aria-label="账户菜单">
          <button
            v-for="tab in tabs"
            :key="tab.key"
            class="account__nav-item"
            :class="{ 'is-active': activeTab === tab.key }"
            @click="switchTab(tab.key)"
          >
            <span class="account__nav-note">{{ tab.note }}</span>
            <span class="account__nav-label">{{ tab.label }}</span>
            <AppIcon name="chevron-right" :size="14" />
          </button>
        </nav>
        <RouterLink to="/orders" class="account__orders-link">
          <AppIcon name="box" :size="16" />
          我的订单
          <AppIcon name="arrow-right" :size="14" />
        </RouterLink>
      </aside>

      <main class="account__content">
        <!-- Profile -->
        <section v-if="activeTab === 'profile'" class="account-panel">
          <header class="account-panel__head">
            <div>
              <p class="eyebrow">PROFILE</p>
              <h2 class="account-panel__title serif">个人资料</h2>
            </div>
            <span v-if="profileLoading" class="account-panel__meta">加载中…</span>
          </header>

          <div class="profile">
            <div class="profile__avatar-block">
              <div class="profile__avatar">
                <img
                  v-if="avatarPreview"
                  :src="avatarPreview"
                  :alt="profileForm.nickname || auth.displayName"
                  @error="onAvatarError"
                />
                <span v-else>{{ (profileForm.nickname || auth.displayName).slice(0, 1) }}</span>
              </div>
              <button class="profile__upload" :disabled="uploadingAvatar" @click="triggerAvatarUpload">
                {{ uploadingAvatar ? '上传中…' : '更换头像' }}
              </button>
              <input
                ref="avatarInput"
                type="file"
                accept="image/*"
                class="sr-only"
                @change="onAvatarSelected"
              />
              <p class="profile__avatar-note">支持 JPG / PNG，建议 1:1 比例，5MB 以内。</p>
            </div>

            <form class="profile__form" @submit.prevent="saveProfile">
              <div class="profile__grid">
                <label class="field">
                  <span class="field__label">昵称</span>
                  <input v-model="profileForm.nickname" type="text" placeholder="你的昵称" />
                </label>
                <label class="field">
                  <span class="field__label">手机号</span>
                  <input v-model="profileForm.phone" type="tel" placeholder="11 位手机号" />
                  <span v-if="profileErrors.phone" class="field__error">
                    {{ profileErrors.phone }}
                  </span>
                </label>
                <label class="field profile__full">
                  <span class="field__label">头像地址</span>
                  <input
                    v-model="profileForm.avatar"
                    type="url"
                    placeholder="可粘贴图片链接，或使用上方按钮上传"
                  />
                </label>
                <label class="field profile__full">
                  <span class="field__label">用户名</span>
                  <input
                    :value="auth.username || detail?.id || '—'"
                    type="text"
                    readonly
                    class="profile__readonly"
                  />
                </label>
              </div>
              <div class="profile__actions">
                <button class="btn btn--primary btn--sm" type="submit" :disabled="savingProfile">
                  {{ savingProfile ? '保存中…' : '保存资料' }}
                </button>
              </div>
            </form>
          </div>
        </section>

        <!-- Addresses -->
        <section v-else-if="activeTab === 'addresses'" class="account-panel">
          <header class="account-panel__head">
            <div>
              <p class="eyebrow">ADDRESS</p>
              <h2 class="account-panel__title serif">收货地址</h2>
            </div>
            <button class="account-panel__action" @click="openAddressModal(null)">
              <AppIcon name="plus" :size="14" />
              新增地址
            </button>
          </header>

          <div v-if="addressesLoading" class="address-grid">
            <div v-for="index in 2" :key="index" class="address-skeleton">
              <div class="skeleton" style="height: 14px; width: 40%" />
              <div class="skeleton" style="height: 11px; width: 80%; margin-top: 14px" />
              <div class="skeleton" style="height: 11px; width: 55%; margin-top: 8px" />
            </div>
          </div>

          <EmptyState
            v-else-if="!addresses.length"
            compact
            title="还没有收货地址"
            description="添加一个地址，结算时会更方便。"
            action-label="新增地址"
            @action="openAddressModal(null)"
          />

          <div v-else class="address-grid">
            <article v-for="address in addresses" :key="address.id" class="address-entry">
              <div class="address-entry__head">
                <p class="address-entry__name">
                  {{ address.receiver }}
                  <span>{{ address.phone }}</span>
                </p>
                <span v-if="address.isDefault" class="address-entry__default">默认</span>
              </div>
              <p class="address-entry__line">
                {{ address.province }} {{ address.city }} {{ address.district }}
                {{ address.detailAddress }}
              </p>
              <div class="address-entry__actions">
                <button v-if="!address.isDefault" @click="setDefaultAddress(address)">
                  设为默认
                </button>
                <button @click="openAddressModal(address)">编辑</button>
                <button class="is-danger" @click="askDeleteAddress(address)">删除</button>
              </div>
            </article>
          </div>
        </section>

        <!-- Collections -->
        <section v-else-if="activeTab === 'collections'" class="account-panel">
          <header class="account-panel__head">
            <div>
              <p class="eyebrow">COLLECTION</p>
              <h2 class="account-panel__title serif">我的收藏</h2>
            </div>
            <span class="account-panel__meta">{{ collections.length }} 件</span>
          </header>

          <div v-if="collectionsLoading && !collections.length" class="product-grid product-grid--three">
            <div v-for="index in 6" :key="index" class="collection-skeleton">
              <div class="skeleton" style="aspect-ratio: 4 / 5" />
              <div class="skeleton" style="height: 14px; width: 60%; margin-top: 14px" />
            </div>
          </div>

          <EmptyState
            v-else-if="!collections.length"
            compact
            title="还没有收藏"
            description="遇到喜欢的好物时，点一下心愿收藏，之后再来看看。"
            action-label="去逛逛"
            @action="router.push('/shop')"
          />

          <template v-else>
            <div class="product-grid product-grid--three">
              <div v-for="(product, index) in collections" :key="product.id" v-reveal="index * 40">
                <ProductCard
                  :product="product"
                  action-label="取消收藏"
                  @action="askRemoveCollection"
                />
              </div>
            </div>
            <div v-if="!collectionsEnd" class="collections__more">
              <button
                class="btn btn--ghost btn--sm"
                :disabled="collectionsLoading"
                @click="loadCollections(false)"
              >
                {{ collectionsLoading ? '加载中…' : '加载更多' }}
              </button>
            </div>
          </template>
        </section>

        <!-- Security -->
        <section v-else class="account-panel">
          <header class="account-panel__head">
            <div>
              <p class="eyebrow">SECURITY</p>
              <h2 class="account-panel__title serif">账户安全</h2>
            </div>
          </header>

          <div class="security">
            <form class="security__form" @submit.prevent="changePassword">
              <div class="profile__grid">
                <label class="field">
                  <span class="field__label">用户名</span>
                  <input v-model="passwordForm.username" type="text" autocomplete="username" />
                  <span v-if="passwordErrors.username" class="field__error">
                    {{ passwordErrors.username }}
                  </span>
                </label>
                <label class="field">
                  <span class="field__label">当前密码</span>
                  <input
                    v-model="passwordForm.passwordOld"
                    type="password"
                    autocomplete="current-password"
                  />
                  <span v-if="passwordErrors.passwordOld" class="field__error">
                    {{ passwordErrors.passwordOld }}
                  </span>
                </label>
                <label class="field">
                  <span class="field__label">新密码</span>
                  <input
                    v-model="passwordForm.passwordNew"
                    type="password"
                    autocomplete="new-password"
                    placeholder="至少 6 位"
                  />
                  <span v-if="passwordErrors.passwordNew" class="field__error">
                    {{ passwordErrors.passwordNew }}
                  </span>
                </label>
                <label class="field">
                  <span class="field__label">确认新密码</span>
                  <input
                    v-model="passwordForm.confirm"
                    type="password"
                    autocomplete="new-password"
                  />
                  <span v-if="passwordErrors.confirm" class="field__error">
                    {{ passwordErrors.confirm }}
                  </span>
                </label>
              </div>
              <div class="security__actions">
                <button class="btn btn--primary btn--sm" type="submit" :disabled="changingPassword">
                  {{ changingPassword ? '修改中…' : '修改密码' }}
                </button>
                <p>修改成功后需要重新登录。</p>
              </div>
            </form>

            <div class="security__note">
              <p class="eyebrow">A NOTE ON PRIVACY</p>
              <p>
                我们只会使用你的手机号与收货地址来完成订单配送。不会向第三方出售你的个人信息。
                如对账户安全有任何疑问，欢迎通过「关于我们」页面联系我们。
              </p>
            </div>
          </div>
        </section>
      </main>
    </div>

    <AddressModal
      :open="addressModalOpen"
      :address="editingAddress"
      @close="addressModalOpen = false"
      @saved="onAddressSaved"
    />

    <AppModal
      :open="Boolean(confirmState)"
      :title="confirmState?.title"
      size="sm"
      @close="confirmState = null"
    >
      <p class="confirm-text">{{ confirmState?.description }}</p>
      <template #footer>
        <button class="btn btn--text" @click="confirmState = null">取消</button>
        <button class="btn btn--sm" :disabled="confirmLoading" @click="runConfirm">
          {{ confirmLoading ? '处理中…' : confirmState?.actionLabel }}
        </button>
      </template>
    </AppModal>
  </div>
</template>

<style scoped>
.account {
  padding-bottom: clamp(48px, 7vw, 100px);
}

.account__head {
  padding: clamp(44px, 6vw, 82px) 0 clamp(28px, 4vw, 46px);
}

.account__head-index {
  margin-right: 14px;
  color: var(--accent);
}

.account__head-row {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 28px;
  margin-top: 18px;
}

.account__identity {
  display: flex;
  align-items: center;
  gap: 20px;
}

.account__avatar {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 72px;
  height: 72px;
  flex: 0 0 auto;
  overflow: hidden;
  border-radius: 50%;
  background: var(--paper-deep);
  color: var(--muted);
  font-family: var(--font-serif);
  font-size: 26px;
}

.account__avatar img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.account__title {
  font-size: clamp(36px, 5vw, 62px);
  line-height: 1.05;
  letter-spacing: -0.03em;
}

.account__meta {
  display: flex;
  flex-wrap: wrap;
  gap: 14px;
  margin-top: 7px;
  color: var(--muted);
  font-size: 10.5px;
  letter-spacing: 0.06em;
}

.account__logout {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding-bottom: 4px;
  border-bottom: 1px solid var(--line-strong);
  color: var(--muted);
  font-size: 10px;
  letter-spacing: 0.1em;
  transition:
    color 0.25s var(--ease),
    border-color 0.25s var(--ease);
}

.account__logout:hover {
  border-color: var(--danger);
  color: var(--danger);
}

.account__layout {
  display: grid;
  grid-template-columns: 220px minmax(0, 1fr);
  gap: clamp(32px, 5vw, 76px);
  align-items: start;
}

.account__aside {
  position: sticky;
  top: calc(var(--header-h) + 28px);
}

.account__nav {
  display: flex;
  flex-direction: column;
  margin-top: 14px;
  border-top: 1px solid var(--line);
}

.account__nav-item {
  display: grid;
  grid-template-columns: 1fr auto;
  align-items: center;
  gap: 4px 14px;
  padding: 14px 0;
  border-bottom: 1px solid var(--line);
  color: var(--muted);
  text-align: left;
  transition: color 0.25s var(--ease);
}

.account__nav-item:hover,
.account__nav-item.is-active {
  color: var(--ink);
}

.account__nav-note {
  grid-column: 1 / -1;
  color: var(--muted-light);
  font-size: 8.5px;
  letter-spacing: 0.16em;
}

.account__nav-label {
  font-family: var(--font-serif);
  font-size: 17px;
}

.account__nav-item.is-active .account__nav-note {
  color: var(--accent);
}

.account__nav-item :deep(svg) {
  opacity: 0;
  transition:
    opacity 0.25s var(--ease),
    transform 0.25s var(--ease);
}

.account__nav-item:hover :deep(svg),
.account__nav-item.is-active :deep(svg) {
  opacity: 1;
  transform: translateX(3px);
}

.account__orders-link {
  display: flex;
  align-items: center;
  gap: 9px;
  margin-top: 20px;
  padding: 13px 0;
  border-top: 1px solid var(--line);
  color: var(--muted);
  font-size: 10.5px;
  letter-spacing: 0.08em;
  transition: color 0.25s var(--ease);
}

.account__orders-link :deep(svg:last-child) {
  margin-left: auto;
}

.account__orders-link:hover {
  color: var(--ink);
}

.account__content {
  min-width: 0;
}

.account-panel__head {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 20px;
  padding-bottom: 18px;
  border-bottom: 1px solid var(--line);
}

.account-panel__title {
  margin-top: 8px;
  font-size: clamp(28px, 3.4vw, 40px);
  line-height: 1.15;
}

.account-panel__meta {
  padding-bottom: 4px;
  color: var(--muted);
  font-size: 10.5px;
  letter-spacing: 0.06em;
}

.account-panel__action {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  padding-bottom: 4px;
  border-bottom: 1px solid var(--line-strong);
  color: var(--muted);
  font-size: 10px;
  letter-spacing: 0.1em;
  transition:
    color 0.25s var(--ease),
    border-color 0.25s var(--ease);
}

.account-panel__action:hover {
  border-color: var(--ink);
  color: var(--ink);
}

/* Profile */

.profile {
  display: grid;
  grid-template-columns: 190px minmax(0, 1fr);
  gap: clamp(28px, 4vw, 60px);
  padding-top: 28px;
}

.profile__avatar-block {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
}

.profile__avatar {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 120px;
  height: 120px;
  overflow: hidden;
  border-radius: 50%;
  background: var(--paper-deep);
  color: var(--muted);
  font-family: var(--font-serif);
  font-size: 42px;
}

.profile__avatar img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.profile__upload {
  margin-top: 14px;
  padding-bottom: 3px;
  border-bottom: 1px solid var(--line-strong);
  color: var(--muted);
  font-size: 10px;
  letter-spacing: 0.08em;
  transition: color 0.25s var(--ease);
}

.profile__upload:hover:not(:disabled) {
  color: var(--ink);
}

.profile__avatar-note {
  margin-top: 12px;
  color: var(--muted-light);
  font-size: 9.5px;
  line-height: 1.7;
}

.profile__grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 22px 28px;
}

.profile__full {
  grid-column: 1 / -1;
}

.profile__readonly {
  color: var(--muted) !important;
}

.profile__actions {
  margin-top: 26px;
}

/* Addresses */

.address-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 14px;
  padding-top: 24px;
}

.address-entry {
  display: flex;
  flex-direction: column;
  padding: 20px;
  border: 1px solid var(--line);
  background: var(--paper-soft);
}

.address-entry__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.address-entry__name {
  display: flex;
  align-items: baseline;
  flex-wrap: wrap;
  gap: 9px;
  font-size: 13px;
}

.address-entry__name span {
  color: var(--muted);
  font-size: 10.5px;
}

.address-entry__default {
  padding: 1px 6px;
  border: 1px solid var(--accent-soft);
  color: var(--accent) !important;
  font-size: 8.5px !important;
  letter-spacing: 0.08em;
}

.address-entry__line {
  margin-top: 8px;
  color: var(--muted);
  font-size: 11.5px;
  line-height: 1.75;
}

.address-entry__actions {
  display: flex;
  align-items: center;
  gap: 18px;
  margin-top: 18px;
  padding-top: 12px;
  border-top: 1px solid var(--line);
}

.address-entry__actions button {
  color: var(--muted);
  font-size: 9.5px;
  letter-spacing: 0.05em;
  transition: color 0.25s var(--ease);
}

.address-entry__actions button:hover {
  color: var(--ink);
}

.address-entry__actions button.is-danger:hover {
  color: var(--danger);
}

.address-skeleton {
  padding: 20px;
  border: 1px solid var(--line);
}

/* Collections */

.account-panel .product-grid {
  padding-top: 24px;
}

.collections__more {
  display: flex;
  justify-content: center;
  margin-top: 30px;
}

.collection-skeleton {
  min-width: 0;
}

/* Security */

.security {
  display: grid;
  grid-template-columns: minmax(0, 1.1fr) minmax(0, 0.9fr);
  gap: clamp(28px, 4vw, 64px);
  padding-top: 28px;
}

.security__form .profile__grid {
  gap: 22px 28px;
}

.security__actions {
  display: flex;
  align-items: center;
  gap: 18px;
  margin-top: 26px;
}

.security__actions p {
  color: var(--muted-light);
  font-size: 9.5px;
}

.security__note {
  padding: 22px;
  background: var(--paper-soft);
  color: var(--muted);
  font-size: 11.5px;
  line-height: 1.85;
}

.security__note .eyebrow {
  margin-bottom: 10px;
}

.confirm-text {
  color: var(--muted);
  font-size: 13px;
  line-height: 1.8;
}

@media (max-width: 980px) {
  .account__layout {
    grid-template-columns: 1fr;
  }

  .account__aside {
    position: static;
  }

  .account__nav {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 1px;
    border: 1px solid var(--line);
    background: var(--line);
  }

  .account__nav-item {
    padding: 12px;
    border: 0;
    background: var(--paper);
  }

  .account__nav-note {
    display: none;
  }

  .account__nav-label {
    font-size: 14px;
  }

  .account__nav-item :deep(svg) {
    display: none;
  }

  .account__orders-link {
    justify-content: flex-start;
    border-top: 0;
    padding: 12px 0 0;
  }

  .account__orders-link :deep(svg:last-child) {
    margin-left: 0;
  }
}

@media (max-width: 760px) {
  .account__head-row {
    align-items: flex-start;
    flex-direction: column;
    gap: 16px;
  }

  .profile,
  .security {
    grid-template-columns: 1fr;
  }

  .profile__avatar-block {
    flex-direction: row;
    align-items: center;
    gap: 16px;
    flex-wrap: wrap;
  }

  .profile__avatar {
    width: 84px;
    height: 84px;
    font-size: 30px;
  }

  .profile__upload {
    margin-top: 0;
  }

  .profile__avatar-note {
    width: 100%;
    margin-top: 4px;
  }

  .address-grid {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 520px) {
  .account__nav {
    grid-template-columns: 1fr 1fr;
  }

  .profile__grid {
    grid-template-columns: 1fr;
  }

  .account__identity {
    align-items: flex-start;
    flex-direction: column;
    gap: 14px;
  }
}
</style>
