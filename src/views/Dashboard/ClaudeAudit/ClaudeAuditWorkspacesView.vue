<script setup lang="ts">
import { PhFolderLock, PhGlobe, PhLock } from '@phosphor-icons/vue'
import Card from 'primevue/card'
import Column from 'primevue/column'
import DataTable from 'primevue/datatable'
import Skeleton from 'primevue/skeleton'
import Tab from 'primevue/tab'
import TabList from 'primevue/tablist'
import TabPanel from 'primevue/tabpanel'
import TabPanels from 'primevue/tabpanels'
import Tabs from 'primevue/tabs'
import Tag from 'primevue/tag'
import { computed, ref } from 'vue'

import ClaudeRiskTag from '@/components/domain/claude-audit/ClaudeRiskTag.vue'
import { useClaudeAuditOverviewQuery } from '@/composables/claude-audit/useClaudeAuditQueries'
import { usePageHeader } from '@/composables/common/usePageHeader'
import { formatDateTime } from '@/lib/dates'

usePageHeader('Project & Artifact Claude', 'Audit visibilitas Shared Project, pemeriksaan kebocoran rahasia di template prompt, dan daftar artifact')

const overviewQuery = useClaudeAuditOverviewQuery()
const activeTab = ref('projects')

const projects = computed(() => overviewQuery.data.value?.projects ?? [])
const artifacts = computed(() => overviewQuery.data.value?.artifacts ?? [])
</script>

<template>
  <div class="flex flex-col gap-4">
    <div v-if="overviewQuery.isLoading.value" class="flex flex-col gap-3">
      <Skeleton height="3rem" />
      <Skeleton height="12rem" />
    </div>

    <Card v-else>
      <template #content>
        <Tabs v-model:value="activeTab">
          <TabList>
            <Tab value="projects">Projects ({{ projects.length }})</Tab>
            <Tab value="artifacts">Artifacts ({{ artifacts.length }})</Tab>
          </TabList>

          <TabPanels>
            <TabPanel value="projects">
              <div v-if="projects.length === 0" class="flex flex-col items-center gap-2 py-10 text-center">
                <PhFolderLock class="size-7 text-tertiary" aria-hidden="true" />
                <p class="text-label text-tertiary">Tidak ada berkas project yang diimpor pada workspace ini.</p>
              </div>

              <div v-else class="flex flex-col gap-4 pt-2">
                <article
                  v-for="proj in projects"
                  :key="proj.project_uuid"
                  class="flex flex-col gap-3 rounded-card border border-border bg-surface-muted p-4"
                >
                  <div class="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div class="flex flex-wrap items-center gap-2">
                        <h3 class="text-h2 font-semibold text-ink">{{ proj.name }}</h3>
                        <ClaudeRiskTag :risk="proj.risk_level" />
                      </div>
                      <p class="mt-0.5 text-caption text-secondary">
                        Pemilik: <strong class="text-ink">{{ proj.owner_name }}</strong> · Diperbarui
                        {{ formatDateTime(proj.updated_at) }}
                      </p>
                    </div>

                    <Tag :severity="proj.is_private ? 'secondary' : 'warn'">
                      <span class="inline-flex items-center gap-1">
                        <component :is="proj.is_private ? PhLock : PhGlobe" class="size-3" aria-hidden="true" />
                        {{ proj.is_private ? 'Private' : 'Shared ke Organisasi' }}
                      </span>
                    </Tag>
                  </div>

                  <p v-if="proj.description" class="whitespace-pre-wrap text-body text-secondary">{{ proj.description }}</p>

                  <div v-if="proj.findings.length > 0" class="flex flex-col gap-2">
                    <div
                      v-for="f in proj.findings"
                      :key="f.id"
                      :class="[
                        'rounded-control border px-3 py-2 text-caption',
                        f.level === 'DANGER' ? 'border-expense bg-expense-soft' : 'border-warning bg-warning-soft',
                      ]"
                    >
                      <p :class="['font-semibold', f.level === 'DANGER' ? 'text-expense' : 'text-warning']">{{ f.title }}</p>
                      <p class="mt-0.5 text-secondary">{{ f.description }}</p>
                    </div>
                  </div>

                  <div v-if="proj.prompt_template" class="rounded-control border border-border bg-canvas p-3">
                    <p class="mb-1 font-mono text-caption uppercase text-tertiary">Custom Prompt Template</p>
                    <pre class="max-h-56 overflow-auto whitespace-pre-wrap break-words font-mono text-caption text-ink">{{
                      proj.prompt_template
                    }}</pre>
                  </div>
                </article>
              </div>
            </TabPanel>

            <TabPanel value="artifacts">
              <DataTable :value="artifacts" data-key="artifact_id" paginator :rows="20">
                <template #empty>
                  <div class="py-10 text-center text-label text-tertiary">
                    Tidak ada data artifact pada workspace ini.
                  </div>
                </template>

                <Column header="Judul Artifact">
                  <template #body="{ data: art }">
                    <div class="flex flex-col">
                      <span class="font-medium text-ink">{{ art.title }}</span>
                      <span class="font-mono text-caption text-tertiary">ID: {{ art.artifact_id }}</span>
                    </div>
                  </template>
                </Column>

                <Column header="Tipe">
                  <template #body="{ data: art }">
                    <Tag severity="secondary" :value="art.kind.toUpperCase()" class="font-mono" />
                  </template>
                </Column>

                <Column header="Pemilik" field="owner_name" />

                <Column header="Versi">
                  <template #body="{ data: art }">
                    <span class="num font-mono text-label">{{ art.versions_count }} versi</span>
                  </template>
                </Column>

                <Column header="Visibilitas">
                  <template #body="{ data: art }">
                    <Tag :severity="art.visibility === 'private' ? 'secondary' : 'warn'" :value="art.visibility" />
                  </template>
                </Column>

                <Column header="Diperbarui">
                  <template #body="{ data: art }">
                    <span class="num font-mono text-caption text-secondary">{{ formatDateTime(art.updated_at) }}</span>
                  </template>
                </Column>
              </DataTable>
            </TabPanel>
          </TabPanels>
        </Tabs>
      </template>
    </Card>
  </div>
</template>
