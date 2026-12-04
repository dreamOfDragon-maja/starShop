<script setup lang="ts">
import { reactive, ref, watch } from 'vue'
import { api } from '@/api'
import type { Address, AddressPayload } from '@/api/types'
import { useToastStore } from '@/stores/toast'
import AppModal from '@/components/common/AppModal.vue'

const props = defineProps<{
  open: boolean
  address?: Address | null
}>()

const emit = defineEmits<{ close: []; saved: [address: Address] }>()
const toast = useToastStore()

const form = reactive({
  receiver: '',
  phone: '',
  province: '',
  city: '',
  district: '',
  detailAddress: '',
  isDefault: false,
})

const errors = reactive<Record<string, string>>({})
const saving = ref(false)

function resetForm() {
  const source = props.address
  form.receiver = source?.receiver || ''
  form.phone = source?.phone || ''
  form.province = source?.province || ''
  form.city = source?.city || ''
  form.district = source?.district || ''
  form.detailAddress = source?.detailAddress || ''
  form.isDefault = Boolean(source?.isDefault)
  Object.keys(errors).forEach((key) => delete errors[key])
}

watch(
  () => [props.open, props.address],
  () => {
    if (props.open) resetForm()
  },
  { immediate: true },
)

function validate() {
  Object.keys(errors).forEach((key) => delete errors[key])
  if (!form.receiver.trim()) errors.receiver = '请填写收件人'
  if (!/^1[3-9]\d{9}$/.test(form.phone.trim())) errors.phone = '请输入正确的手机号'
  if (!form.province.trim()) errors.province = '请填写省份'
  if (!form.city.trim()) errors.city = '请填写城市'
  if (!form.district.trim()) errors.district = '请填写区县'
  if (!form.detailAddress.trim()) errors.detailAddress = '请填写详细地址'
  return Object.keys(errors).length === 0
}

async function save() {
  if (!validate()) return
  saving.value = true
  try {
    const payload: AddressPayload = {
      id: props.address?.id != null ? String(props.address.id) : undefined,
      receiver: form.receiver.trim(),
      phone: form.phone.trim(),
      province: form.province.trim(),
      city: form.city.trim(),
      district: form.district.trim(),
      detailAddress: form.detailAddress.trim(),
      isDefault: form.isDefault,
    }
    const saved = props.address?.id
      ? await api.address.update(payload)
      : await api.address.add(payload)
    toast.success(props.address?.id ? '地址已更新' : '地址已添加')
    emit('saved', saved)
    emit('close')
  } catch (error) {
    toast.error((error as Error).message || '保存失败')
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <AppModal
    :open="open"
    :title="address ? '编辑收货地址' : '新增收货地址'"
    eyebrow="ADDRESS"
    size="md"
    @close="emit('close')"
  >
    <form class="address-form" @submit.prevent="save">
      <div class="address-form__grid">
        <label class="field address-form__cell-3">
          <span class="field__label">收件人</span>
          <input v-model="form.receiver" type="text" placeholder="姓名" autocomplete="name" />
          <span v-if="errors.receiver" class="field__error">{{ errors.receiver }}</span>
        </label>
        <label class="field address-form__cell-3">
          <span class="field__label">手机号</span>
          <input v-model="form.phone" type="tel" placeholder="11 位手机号" autocomplete="tel" />
          <span v-if="errors.phone" class="field__error">{{ errors.phone }}</span>
        </label>
        <label class="field address-form__cell-2">
          <span class="field__label">省份</span>
          <input v-model="form.province" type="text" placeholder="如：浙江省" />
          <span v-if="errors.province" class="field__error">{{ errors.province }}</span>
        </label>
        <label class="field address-form__cell-2">
          <span class="field__label">城市</span>
          <input v-model="form.city" type="text" placeholder="如：杭州市" />
          <span v-if="errors.city" class="field__error">{{ errors.city }}</span>
        </label>
        <label class="field address-form__cell-2">
          <span class="field__label">区县</span>
          <input v-model="form.district" type="text" placeholder="如：西湖区" />
          <span v-if="errors.district" class="field__error">{{ errors.district }}</span>
        </label>
        <label class="field address-form__full">
          <span class="field__label">详细地址</span>
          <input
            v-model="form.detailAddress"
            type="text"
            placeholder="街道、门牌号、楼层与房间号"
            autocomplete="street-address"
          />
          <span v-if="errors.detailAddress" class="field__error">{{ errors.detailAddress }}</span>
        </label>
      </div>

      <label class="checkbox address-form__default">
        <input v-model="form.isDefault" type="checkbox" />
        <span class="checkbox__box">
          <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="m5 12 5 5L20 7" />
          </svg>
        </span>
        <span>设为默认收货地址</span>
      </label>
    </form>

    <template #footer>
      <button class="btn btn--text" type="button" @click="emit('close')">取消</button>
      <button class="btn btn--sm" type="button" :disabled="saving" @click="save">
        {{ saving ? '保存中…' : '保存地址' }}
      </button>
    </template>
  </AppModal>
</template>

<style scoped>
.address-form__grid {
  display: grid;
  grid-template-columns: repeat(6, minmax(0, 1fr));
  gap: 22px 28px;
}

.address-form__cell-3 {
  grid-column: span 3;
}

.address-form__cell-2 {
  grid-column: span 2;
}

.address-form__full {
  grid-column: 1 / -1;
}

.address-form__default {
  margin-top: 26px;
  padding-top: 18px;
  border-top: 1px solid var(--line);
}

@media (max-width: 560px) {
  .address-form__grid {
    grid-template-columns: 1fr;
    gap: 18px;
  }

  .address-form__cell-3,
  .address-form__cell-2,
  .address-form__full {
    grid-column: auto;
  }
}
</style>
