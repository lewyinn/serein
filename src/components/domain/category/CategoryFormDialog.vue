<script setup lang="ts">
import { PhCheck } from '@phosphor-icons/vue'
import Button from 'primevue/button'
import Dialog from 'primevue/dialog'
import InputNumber from 'primevue/inputnumber'
import InputText from 'primevue/inputtext'
import Message from 'primevue/message'
import Select from 'primevue/select'
import SelectButton from 'primevue/selectbutton'
import { computed, ref, watch } from 'vue'

import { useCreateCategoryMutation, useUpdateCategoryMutation } from '@/composables/category/useCategoryMutations'
import { CATEGORY_ICON_OPTIONS, categoryIcon } from '@/lib/category-icons'
import { entityColors } from '@/lib/chart'
import type { Category, CategoryForm, CategoryKind } from '@/types/category'

const props = defineProps<{
  visible: boolean
  kind: CategoryKind
  category: Category | null
  all: Category[]
  defaultParentId?: string | null
}>()
const emit = defineEmits<{ 'update:visible': [value: boolean]; saved: [category: Category] }>()

const createMut = useCreateCategoryMutation()
const updateMut = useUpdateCategoryMutation()
const palette = entityColors()
const colorOptions = palette.map((c, i) => ({ value: c, label: `Warna ${i + 1}` }))
const scopeOptions = [
  { label: 'Personal', value: 'personal' },
  { label: 'Bisnis', value: 'business' },
  { label: 'Keduanya', value: 'both' },
]

const form = ref<CategoryForm>({ name: '', scope: 'both', parentId: null, icon: 'tag', color: palette[0] ?? '', monthlyBudget: null })
const submitted = ref(false)
const errors = computed(() => ({
  name: form.value.name?.trim() && form.value.name.trim().length <= 60 ? undefined : 'Nama kategori wajib diisi (maks 60 karakter)',
  parentId: undefined,
  monthlyBudget:
    form.value.monthlyBudget !== null && form.value.monthlyBudget < 0
      ? 'Budget tidak boleh negatif'
      : undefined,
}))

const formError = ref<string | null>(null)
const isEdit = computed(() => !!props.category)
const saving = computed(() => createMut.isPending.value || updateMut.isPending.value)
const show = (msg: string | undefined) => (submitted.value ? msg : undefined)

const hasChildren = computed(() => !!props.category && props.all.some((c) => c.parent_id === props.category!.id))
const parentOptions = computed(() =>
  props.all
    .filter((c) => c.kind === props.kind && !c.parent_id && c.id !== props.category?.id)
    .map((c) => ({ label: c.name, value: c.id })),
)

watch(
  () => props.visible,
  (open) => {
    if (!open) return
    formError.value = null
    submitted.value = false
    const c = props.category
    form.value = c
      ? {
          name: c.name,
          scope: c.scope,
          parentId: c.parent_id ?? null,
          icon: c.icon || 'tag',
          color: c.color || palette[0] || '',
          monthlyBudget: c.monthly_budget ?? null,
        }
      : {
          name: '',
          scope: 'both',
          parentId: props.defaultParentId ?? null,
          icon: 'tag',
          color: palette[0] ?? '',
          monthlyBudget: null,
        }
  },
  { immediate: true },
)

async function submit() {
  submitted.value = true
  if (errors.value.name || errors.value.monthlyBudget) return
  const v = form.value
  formError.value = null
  const c = props.category
  const budgetVal =
    props.kind === 'expense' && v.monthlyBudget !== null && Math.trunc(v.monthlyBudget) > 0
      ? Math.trunc(v.monthlyBudget)
      : null
  try {
    const saved = c
      ? await updateMut.mutateAsync({
          id: c.id,
          body: {
            name: v.name.trim(),
            scope: v.scope,
            parent_id: v.parentId ?? undefined,
            clear_parent: !!c.parent_id && !v.parentId ? true : undefined,
            icon: v.icon,
            color: v.color,
            monthly_budget: props.kind === 'expense' && budgetVal !== null ? budgetVal : undefined,
            clear_budget: props.kind === 'expense' && !!c.monthly_budget && budgetVal === null ? true : undefined,
          },
        })
      : await createMut.mutateAsync({
          name: v.name.trim(),
          kind: props.kind,
          scope: v.scope,
          parent_id: v.parentId ?? undefined,
          icon: v.icon,
          color: v.color,
          monthly_budget: budgetVal ?? undefined,
        })
    emit('saved', saved)
    emit('update:visible', false)
  } catch (err) {
    formError.value = err instanceof Error ? err.message : 'Gagal menyimpan kategori'
  }
}

const title = computed(() =>
  isEdit.value ? 'Ubah kategori' : props.kind === 'income' ? 'Kategori pemasukan baru' : 'Kategori pengeluaran baru',
)
</script>

<template>
  <Dialog :visible="visible" modal dismissable-mask :header="title" class="w-full max-w-md" @update:visible="emit('update:visible', $event)">
    <form class="flex flex-col gap-5 pt-1" novalidate @submit.prevent="submit">
      <Message v-if="formError" severity="error" size="small">{{ formError }}</Message>

      <div class="flex flex-col gap-1.5">
        <label for="cf-name" class="text-label text-secondary">Nama</label>
        <InputText id="cf-name" v-model="form.name" placeholder="mis. Makan & minum" autofocus fluid :invalid="!!show(errors.name)" />
        <Message v-if="show(errors.name)" severity="error" size="small" variant="simple">{{ show(errors.name) }}</Message>
      </div>

      <div class="flex flex-col gap-1.5">
        <span id="cf-scope" class="text-label text-secondary">Berlaku untuk</span>
        <SelectButton
          v-model="form.scope"
          :options="scopeOptions"
          option-label="label"
          option-value="value"
          :allow-empty="false"
          aria-labelledby="cf-scope"
          class="w-full"
          :pt="{ pcToggleButton: { root: { class: 'flex-1' } } }"
        />
      </div>

      <div class="flex flex-col gap-1.5">
        <label for="cf-parent" class="text-label text-secondary">Induk (opsional)</label>
        <Select
          v-model="form.parentId"
          input-id="cf-parent"
          :options="parentOptions"
          option-label="label"
          option-value="value"
          placeholder="Kategori utama"
          show-clear
          fluid
          :disabled="hasChildren"
          :invalid="!!show(errors.parentId)"
        />
        <small v-if="hasChildren" class="text-caption text-tertiary">Kategori ini punya subkategori, jadi tetap di tingkat atas.</small>
        <Message v-if="show(errors.parentId)" severity="error" size="small" variant="simple">{{ show(errors.parentId) }}</Message>
      </div>

      <div v-if="kind === 'expense'" class="flex flex-col gap-1.5">
        <label for="cf-budget" class="text-label text-secondary">Budget bulanan (opsional)</label>
        <InputNumber
          v-model="form.monthlyBudget"
          input-id="cf-budget"
          locale="id-ID"
          prefix="Rp "
          :min="0"
          :max-fraction-digits="0"
          placeholder="Tanpa batas"
          input-class="num"
          fluid
          :invalid="!!show(errors.monthlyBudget)"
        />
        <small class="text-caption text-tertiary">Kosongkan bila tidak perlu batas pengeluaran. Peringatan muncul saat mencapai 80% dan 100%.</small>
        <Message v-if="show(errors.monthlyBudget)" severity="error" size="small" variant="simple">{{ show(errors.monthlyBudget) }}</Message>
      </div>

      <div class="flex flex-col gap-1.5">
        <label for="cf-icon" class="text-label text-secondary">Ikon</label>
        <Select v-model="form.icon" input-id="cf-icon" :options="CATEGORY_ICON_OPTIONS" option-label="label" option-value="value" filter filter-placeholder="Cari ikon" fluid>
          <template #value="{ value }">
            <span class="flex items-center gap-2">
              <component :is="categoryIcon(value)" class="size-4 shrink-0" :style="{ color: form.color }" aria-hidden="true" />
              <span>{{ CATEGORY_ICON_OPTIONS.find((o) => o.value === value)?.label ?? 'Pilih ikon' }}</span>
            </span>
          </template>
          <template #option="{ option }">
            <span class="flex items-center gap-2">
              <component :is="categoryIcon(option.value)" class="size-4 shrink-0" aria-hidden="true" />
              <span>{{ option.label }}</span>
            </span>
          </template>
        </Select>
      </div>

      <div class="flex flex-col gap-1.5">
        <span id="cf-color" class="text-label text-secondary">Warna</span>
        <div role="group" aria-labelledby="cf-color" class="grid grid-cols-6 gap-2">
          <Button
            v-for="option in colorOptions"
            :key="option.value"
            type="button"
            severity="secondary"
            outlined
            :aria-label="option.label"
            :aria-pressed="form.color === option.value"
            :class="['w-full justify-center px-0', form.color === option.value && 'border-ink bg-surface-muted']"
            @click="form.color = option.value"
          >
            <span
              class="flex size-5 items-center justify-center rounded-full transition-transform"
              :class="form.color === option.value && 'scale-110 ring-2 ring-ink ring-offset-2 ring-offset-surface'"
              :style="{ backgroundColor: option.value }"
            >
              <PhCheck v-if="form.color === option.value" class="size-3 text-on-ink" aria-hidden="true" />
            </span>
          </Button>
        </div>
      </div>

      <div class="mt-1 flex justify-end gap-2.5 border-t border-border pt-4">
        <Button label="Batal" severity="secondary" outlined :disabled="saving" @click="emit('update:visible', false)" />
        <Button type="submit" :label="isEdit ? 'Simpan' : 'Tambah'" :loading="saving" />
      </div>
    </form>
  </Dialog>
</template>
