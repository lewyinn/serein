<script setup lang="ts">
import ProfileCard from '@/components/domain/settings/ProfileCard.vue'
import SessionsCard from '@/components/domain/settings/SessionsCard.vue'
import SettingsShell from '@/components/layout/SettingsShell.vue'
import { usePageHeader } from '@/composables/common/usePageHeader'
import { useAuthStore } from '@/stores/auth'

const auth = useAuthStore()

usePageHeader('Pengaturan', 'Profil & keamanan')
</script>

<template>
  <SettingsShell>
    <ProfileCard />
    <SessionsCard v-if="auth.isDeveloper" />
  </SettingsShell>
</template>
