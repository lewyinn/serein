<script setup lang="ts">
import { PhBell, PhList, PhMagnifyingGlass, PhPlus, PhRepeat, PhSealWarning, PhShieldWarning, PhTimer, PhUsers, PhWarning } from '@phosphor-icons/vue'
import Button from 'primevue/button'
import OverlayBadge from 'primevue/overlaybadge'
import Popover from 'primevue/popover'
import Tag from 'primevue/tag'
import Toolbar from 'primevue/toolbar'
import { computed, useTemplateRef } from 'vue'
import { useRoute } from 'vue-router'

import { useActionBadges } from '@/composables/common/useActionBadges'
import { usePermission } from '@/composables/common/usePermission'
import { useAuthStore } from '@/stores/auth'
import { useUiStore } from '@/stores/ui'

const route = useRoute()
const ui = useUiStore()
const auth = useAuthStore()
const { can } = usePermission()
const {
  personalPendingCount,
  businessPendingCount,
  overdueCount,
  dueBillsCount,
  warningBudgetCount,
  exceededBudgetCount,
  aiDangerCount,
  aiOverdueSeatCount,
  totalNotifCount,
} = useActionBadges()

const title = computed(() => ui.pageTitle || route.meta.title || 'Serein')
const notifCount = totalNotifCount
const notifPopover = useTemplateRef<InstanceType<typeof Popover>>('notifPopover')
</script>

<template>
  <Toolbar
    :pt="{
      root: { class: 'gap-3 rounded-none border-0 bg-transparent px-4 pt-4 pb-2 md:px-6 md:pt-5' },
      start: { class: 'min-w-0 flex-1' },
      end: { class: 'shrink-0' },
    }"
  >
    <template #start>
      <div class="flex min-w-0 items-center gap-3">
        <Button text severity="secondary" class="lg:hidden" aria-label="Buka navigasi" @click="ui.mobileNavOpen = true">
          <template #icon><PhList class="size-5" aria-hidden="true" /></template>
        </Button>
        <div class="flex min-w-0 flex-col">
          <h1 class="truncate text-h2 font-bold md:text-h1">{{ title }}</h1>
          <p v-if="ui.pageSubtitle" class="truncate text-label text-secondary">{{ ui.pageSubtitle }}</p>
        </div>
      </div>
    </template>

    <template #end>
      <div class="flex items-center gap-2">
        <Button severity="secondary" outlined class="hidden h-10 gap-2 bg-surface px-3 md:inline-flex" aria-label="Cari dan perintah" aria-keyshortcuts="/ Control+K" @click="ui.commandPaletteOpen = true">
          <PhMagnifyingGlass class="size-4 shrink-0 text-tertiary" aria-hidden="true" />
          <span class="text-label text-tertiary">Cari transaksi...</span>
          <kbd class="ml-2 rounded-md bg-surface-muted px-1.5 py-0.5 font-mono text-caption text-secondary">Ctrl K</kbd>
        </Button>
        <Button severity="secondary" text rounded class="md:hidden" aria-label="Cari" @click="ui.commandPaletteOpen = true">
          <template #icon><PhMagnifyingGlass class="size-5" aria-hidden="true" /></template>
        </Button>

        <Tag
          v-if="auth.isDemo"
          v-tooltip.bottom="`Akun demo: maksimal ${auth.demoRowLimit} data baru per modul. Data dikembalikan ke awal setiap hari.`"
          value="Mode demo"
          severity="warn"
          class="hidden shrink-0 sm:inline-flex"
          tabindex="0"
        />

        <OverlayBadge v-if="notifCount > 0" :value="notifCount" size="small">
          <Button severity="secondary" outlined class="size-10 bg-surface" :aria-label="`Notifikasi, ${notifCount} perlu tindakan`" @click="notifPopover?.toggle($event)">
            <template #icon><PhBell weight="fill" class="size-5" aria-hidden="true" /></template>
          </Button>
        </OverlayBadge>
        <Button v-else severity="secondary" outlined class="size-10 bg-surface" aria-label="Notifikasi" @click="notifPopover?.toggle($event)">
          <template #icon><PhBell class="size-5" aria-hidden="true" /></template>
        </Button>

        <Button v-if="can('finance.write')" label="Catat Transaksi" class="h-10 px-4" aria-keyshortcuts="N" @click="ui.openQuickAdd()">
          <template #icon><PhPlus class="size-4" aria-hidden="true" /></template>
        </Button>
      </div>
    </template>
  </Toolbar>

  <Popover ref="notifPopover">
    <div class="flex w-72 flex-col gap-1">
      <p class="px-2 pb-1 text-label font-semibold">Notifikasi</p>
      <RouterLink
        v-if="personalPendingCount > 0"
        to="/dashboard/transactions/pending"
        class="flex items-center gap-3 rounded-control px-2 py-2 hover:bg-surface-muted"
        @click="notifPopover?.hide()"
      >
        <PhTimer class="size-4 text-warning" aria-hidden="true" />
        <span class="text-label">{{ personalPendingCount }} transaksi pribadi menunggu konfirmasi</span>
      </RouterLink>
      <RouterLink
        v-if="businessPendingCount > 0"
        to="/dashboard/business/transactions/pending"
        class="flex items-center gap-3 rounded-control px-2 py-2 hover:bg-surface-muted"
        @click="notifPopover?.hide()"
      >
        <PhTimer class="size-4 text-warning" aria-hidden="true" />
        <span class="text-label">{{ businessPendingCount }} transaksi bisnis menunggu konfirmasi</span>
      </RouterLink>
      <RouterLink
        v-if="overdueCount > 0"
        to="/dashboard/invoices?status=overdue"
        class="flex items-center gap-3 rounded-control px-2 py-2 hover:bg-surface-muted"
        @click="notifPopover?.hide()"
      >
        <PhSealWarning class="size-4 text-expense" aria-hidden="true" />
        <span class="text-label">{{ overdueCount }} invoice lewat jatuh tempo</span>
      </RouterLink>
      <RouterLink
        v-if="dueBillsCount > 0"
        to="/dashboard/subscriptions"
        class="flex items-center gap-3 rounded-control px-2 py-2 hover:bg-surface-muted"
        @click="notifPopover?.hide()"
      >
        <PhRepeat class="size-4 text-warning" aria-hidden="true" />
        <span class="text-label">{{ dueBillsCount }} tagihan langganan klien perlu ditagih</span>
      </RouterLink>
      <RouterLink
        v-if="exceededBudgetCount > 0"
        to="/dashboard/categories"
        class="flex items-center gap-3 rounded-control px-2 py-2 hover:bg-surface-muted"
        @click="notifPopover?.hide()"
      >
        <PhWarning class="size-4 text-expense" aria-hidden="true" />
        <span class="text-label">{{ exceededBudgetCount }} kategori melewati budget bulanan</span>
      </RouterLink>
      <RouterLink
        v-if="warningBudgetCount > 0"
        to="/dashboard/categories"
        class="flex items-center gap-3 rounded-control px-2 py-2 hover:bg-surface-muted"
        @click="notifPopover?.hide()"
      >
        <PhWarning class="size-4 text-warning" aria-hidden="true" />
        <span class="text-label">{{ warningBudgetCount }} kategori mendekati batas budget</span>
      </RouterLink>
      <RouterLink
        v-if="aiDangerCount > 0"
        to="/dashboard/claude-audit/conversations?risk=DANGER&reviewed=unreviewed"
        class="flex items-center gap-3 rounded-control px-2 py-2 hover:bg-surface-muted"
        @click="notifPopover?.hide()"
      >
        <PhShieldWarning class="size-4 text-expense" aria-hidden="true" />
        <span class="text-label">{{ aiDangerCount }} insiden Danger Audit AI belum ditinjau</span>
      </RouterLink>
      <RouterLink
        v-if="aiOverdueSeatCount > 0"
        to="/dashboard/claude-audit/members"
        class="flex items-center gap-3 rounded-control px-2 py-2 hover:bg-surface-muted"
        @click="notifPopover?.hide()"
      >
        <PhUsers class="size-4 text-warning" aria-hidden="true" />
        <span class="text-label">{{ aiOverdueSeatCount }} member Claude aktif belum lunas seat</span>
      </RouterLink>
      <p v-if="notifCount === 0" class="px-2 py-2 text-label text-tertiary">Belum ada notifikasi.</p>
    </div>
  </Popover>
</template>
