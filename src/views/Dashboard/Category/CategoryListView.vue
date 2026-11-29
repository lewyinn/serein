<script setup lang="ts">
import { PhArchive, PhCaretLeft, PhCaretRight, PhPencilSimple, PhPlus, PhTag, PhTrayArrowUp } from '@phosphor-icons/vue'
import { addMonths, format } from 'date-fns'
import { id as idLocale } from 'date-fns/locale'
import Button from 'primevue/button'
import Column from 'primevue/column'
import Tab from 'primevue/tab'
import TabList from 'primevue/tablist'
import Tabs from 'primevue/tabs'
import Tag from 'primevue/tag'
import ToggleSwitch from 'primevue/toggleswitch'
import TreeTable from 'primevue/treetable'
import type { TreeNode } from 'primevue/treenode'
import { computed, ref, shallowRef } from 'vue'
import { useRouter } from 'vue-router'

import BudgetProgressCard from '@/components/domain/category/BudgetProgressCard.vue'
import CategoryFormDialog from '@/components/domain/category/CategoryFormDialog.vue'
import EmptyState from '@/components/shared/EmptyState.vue'
import { useUpdateCategoryMutation } from '@/composables/category/useCategoryMutations'
import { useCategoriesQuery, useCategoryBudgetsQuery } from '@/composables/category/useCategoryQueries'
import { useAppConfirm } from '@/composables/common/useAppConfirm'
import { useAppToast } from '@/composables/common/useAppToast'
import { usePageHeader } from '@/composables/common/usePageHeader'
import { usePermission } from '@/composables/common/usePermission'
import { categoryIcon } from '@/lib/category-icons'
import { formatRupiah } from '@/lib/money'
import type { Category, CategoryBudgetItem, CategoryKind } from '@/types/category'

usePageHeader('Kategori', 'Kelompokkan pemasukan, pengeluaran & budget bulanan')
const router = useRouter()
const { can } = usePermission()
const canWrite = computed(() => can('finance.write'))
const ask = useAppConfirm()
const toast = useAppToast()

const categoriesQuery = useCategoriesQuery()
const updateMut = useUpdateCategoryMutation()
const categories = computed(() => categoriesQuery.data.value ?? [])

const kind = shallowRef<CategoryKind>('expense')
const showArchived = shallowRef(false)
const budgetMonthDate = shallowRef(new Date(new Date().getFullYear(), new Date().getMonth(), 1))
const budgetMonthKey = computed(() => format(budgetMonthDate.value, 'yyyy-MM'))
const budgetMonthLabel = computed(() => format(budgetMonthDate.value, 'MMMM yyyy', { locale: idLocale }))

const budgetFilters = computed(() => ({
  month: budgetMonthKey.value,
  scope: 'personal' as const,
}))
const budgetsQuery = useCategoryBudgetsQuery(budgetFilters, () => kind.value === 'expense')
const budgetSummary = computed(() => budgetsQuery.data.value ?? null)
const budgetByCategory = computed(() => {
  const map = new Map<string, CategoryBudgetItem>()
  for (const item of budgetSummary.value?.items ?? []) {
    map.set(item.category_id, item)
  }
  return map
})

function shiftMonth(delta: number) {
  budgetMonthDate.value = addMonths(budgetMonthDate.value, delta)
}

function openCategoryTransactions(item: CategoryBudgetItem) {
  const from = budgetSummary.value?.from
  const to = budgetSummary.value?.to
  void router.push({
    path: '/dashboard/transactions',
    query: {
      kind: 'expense',
      category_id: item.category_id,
      ...(from ? { from } : {}),
      ...(to ? { to } : {}),
    },
  })
}

const activeAll = computed(() => categories.value.filter((c) => !c.archived_at))
const source = computed<Category[]>(() => (showArchived.value ? categories.value : activeAll.value))

const SCOPE_LABEL: Record<string, string> = { personal: 'Personal', business: 'Bisnis', both: 'Keduanya' }

const nodes = computed<TreeNode[]>(() => {
  const items = source.value.filter((c) => c.kind === kind.value)
  const byName = (a: Category, b: Category) => a.name.localeCompare(b.name, 'id')
  const parents = items.filter((c) => !c.parent_id || !items.some((p) => p.id === c.parent_id)).sort(byName)
  return parents.map((p) => ({
    key: p.id,
    data: p,
    children: items.filter((c) => c.parent_id === p.id).sort(byName).map((c) => ({ key: c.id, data: c })),
  }))
})
const expandedKeys = computed(() => Object.fromEntries(nodes.value.map((n) => [n.key, true])))

const dialogOpen = shallowRef(false)
const editing = ref<Category | null>(null)
const defaultParentId = shallowRef<string | null>(null)
function openCreate(parentId: string | null = null) {
  editing.value = null
  defaultParentId.value = parentId
  dialogOpen.value = true
}
function openEdit(c: Category) {
  editing.value = c
  defaultParentId.value = null
  dialogOpen.value = true
}
function onSaved(_saved: Category) {}

async function archive(c: Category) {
  const ok = await ask({
    header: `Arsipkan ${c.name}?`,
    message: 'Kategori tidak muncul lagi di form transaksi. Transaksi lama tetap memakai kategori ini.',
    acceptLabel: 'Arsipkan',
  })
  if (!ok) return
  await updateMut.mutateAsync({ id: c.id, body: { archived: true } })
  toast.success(`${c.name} diarsipkan`)
}
async function restore(c: Category) {
  await updateMut.mutateAsync({ id: c.id, body: { archived: false } })
  toast.success(`${c.name} dipulihkan`)
}
</script>

<template>
  <div class="flex flex-col gap-6">
    <div class="flex flex-wrap items-center justify-between gap-3">
      <Tabs v-model:value="kind">
        <TabList>
          <Tab value="expense">Pengeluaran</Tab>
          <Tab value="income">Pemasukan</Tab>
        </TabList>
      </Tabs>
      <div class="flex flex-wrap items-center gap-4">
        <label class="flex items-center gap-2 text-label text-secondary">
          <ToggleSwitch v-model="showArchived" input-id="cat-archived" />
          Tampilkan arsip
        </label>
        <Button v-if="canWrite" label="Tambah kategori" @click="openCreate()">
          <template #icon><PhPlus class="size-4" aria-hidden="true" /></template>
        </Button>
      </div>
    </div>

    <section
      v-if="kind === 'expense'"
      class="flex flex-col gap-4 rounded-card border border-border bg-surface p-5"
      aria-labelledby="budget-section-title"
    >
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 id="budget-section-title" class="text-h2">Budget Bulanan</h2>
          <p class="text-caption text-tertiary">
            Pantau realisasi pengeluaran terhadap batas bulanan tiap kategori.
          </p>
        </div>
        <div class="flex items-center gap-1.5">
          <Button text rounded size="small" severity="secondary" aria-label="Bulan sebelumnya" @click="shiftMonth(-1)">
            <template #icon><PhCaretLeft class="size-4" aria-hidden="true" /></template>
          </Button>
          <span class="min-w-32 text-center text-label font-semibold capitalize text-ink">{{ budgetMonthLabel }}</span>
          <Button text rounded size="small" severity="secondary" aria-label="Bulan berikutnya" @click="shiftMonth(1)">
            <template #icon><PhCaretRight class="size-4" aria-hidden="true" /></template>
          </Button>
        </div>
      </div>

      <template v-if="budgetSummary && budgetSummary.items.length">
        <div class="grid gap-3 sm:grid-cols-3">
          <div class="flex flex-col gap-0.5 rounded-control border border-border bg-surface-muted px-3.5 py-2.5">
            <span class="text-caption text-tertiary">Total budget</span>
            <span class="num text-h2 text-ink">{{ formatRupiah(budgetSummary.total_budget) }}</span>
          </div>
          <div class="flex flex-col gap-0.5 rounded-control border border-border bg-surface-muted px-3.5 py-2.5">
            <span class="text-caption text-tertiary">Terpakai bulan ini</span>
            <span class="num text-h2 text-ink">{{ formatRupiah(budgetSummary.total_spent) }}</span>
          </div>
          <div class="flex flex-col gap-0.5 rounded-control border border-border bg-surface-muted px-3.5 py-2.5">
            <span class="text-caption text-tertiary">Sisa budget</span>
            <span
              :class="[
                'num text-h2',
                budgetSummary.total_budget - budgetSummary.total_spent < 0 ? 'text-expense' : 'text-income',
              ]"
            >
              {{ formatRupiah(budgetSummary.total_budget - budgetSummary.total_spent) }}
            </span>
          </div>
        </div>

        <BudgetProgressCard :items="budgetSummary.items" clickable @select="openCategoryTransactions" />
      </template>

      <p v-else class="text-label text-tertiary">
        Belum ada kategori pengeluaran yang dipasang budget bulanan. Klik ikon ubah pada kategori di bawah untuk menetapkan batas bulanan.
      </p>
    </section>

    <EmptyState
      v-if="!nodes.length"
      :icon="PhTag"
      title="Belum ada kategori"
      :description="kind === 'income' ? 'Tambahkan sumber pemasukan seperti Gaji atau Proyek.' : 'Tambahkan kategori seperti Makan, Transport, atau Tagihan.'"
      :action-label="canWrite ? 'Tambah kategori' : undefined"
      @action="openCreate()"
    />

    <div v-else class="min-w-0 overflow-x-auto">
      <TreeTable :value="nodes" :expanded-keys="expandedKeys" data-key="key">
        <Column header="Nama" expander>
          <template #body="{ node }">
            <span :class="['inline-flex min-w-0 items-center gap-2', node.data.archived_at && 'text-tertiary']">
              <component :is="categoryIcon(node.data.icon)" class="size-4 shrink-0" :style="{ color: node.data.color || undefined }" aria-hidden="true" />
              <span class="truncate">{{ node.data.name }}</span>
              <Tag v-if="node.data.archived_at" severity="secondary" value="Diarsipkan" />
            </span>
          </template>
        </Column>
        <Column header="Berlaku untuk">
          <template #body="{ node }">
            <span class="text-label text-secondary">{{ SCOPE_LABEL[node.data.scope] }}</span>
          </template>
        </Column>
        <Column v-if="kind === 'expense'" header="Budget / bulan" :pt="{ columnHeaderContent: { class: 'justify-end' } }" body-class="text-right">
          <template #body="{ node }">
            <div v-if="node.data.monthly_budget" class="inline-flex items-center justify-end gap-2">
              <span class="num text-label text-ink">{{ formatRupiah(node.data.monthly_budget) }}</span>
              <Tag
                v-if="budgetByCategory.get(node.data.id)"
                :severity="
                  budgetByCategory.get(node.data.id)?.status === 'exceeded'
                    ? 'danger'
                    : budgetByCategory.get(node.data.id)?.status === 'warning'
                      ? 'warn'
                      : 'success'
                "
                :value="`${budgetByCategory.get(node.data.id)?.usage_pct}%`"
              />
            </div>
            <span v-else class="text-label text-tertiary">—</span>
          </template>
        </Column>
        <Column v-if="canWrite" header="Aksi" :pt="{ columnHeaderContent: { class: 'justify-end' } }" body-class="text-right">
          <template #body="{ node }">
            <div class="flex justify-end gap-1">
              <template v-if="node.data.archived_at">
                <Button text rounded size="small" severity="secondary" :aria-label="`Pulihkan ${node.data.name}`" v-tooltip.top="'Pulihkan'" @click="restore(node.data)">
                  <template #icon><PhTrayArrowUp class="size-4" aria-hidden="true" /></template>
                </Button>
              </template>
              <template v-else>
                <Button
                  v-if="!node.data.parent_id"
                  text
                  rounded
                  size="small"
                  severity="secondary"
                  :aria-label="`Tambah subkategori ${node.data.name}`"
                  v-tooltip.top="'Tambah subkategori'"
                  @click="openCreate(node.data.id)"
                >
                  <template #icon><PhPlus class="size-4" aria-hidden="true" /></template>
                </Button>
                <Button text rounded size="small" severity="secondary" :aria-label="`Ubah ${node.data.name}`" v-tooltip.top="'Ubah'" @click="openEdit(node.data)">
                  <template #icon><PhPencilSimple class="size-4" aria-hidden="true" /></template>
                </Button>
                <Button text rounded size="small" severity="secondary" :aria-label="`Arsipkan ${node.data.name}`" v-tooltip.top="'Arsipkan'" @click="archive(node.data)">
                  <template #icon><PhArchive class="size-4" aria-hidden="true" /></template>
                </Button>
              </template>
            </div>
          </template>
        </Column>
      </TreeTable>
    </div>

    <CategoryFormDialog
      v-model:visible="dialogOpen"
      :kind="kind"
      :category="editing"
      :all="activeAll"
      :default-parent-id="defaultParentId"
      @saved="onSaved"
    />
  </div>
</template>
