<script setup lang="ts">
import ApiTokensCard from '@/components/domain/settings/ApiTokensCard.vue'
import ProfileCard from '@/components/domain/settings/ProfileCard.vue'
import SessionsCard from '@/components/domain/settings/SessionsCard.vue'
import WhatsAppBotCard from '@/components/domain/settings/WhatsAppBotCard.vue'
import SettingsShell from '@/components/layout/SettingsShell.vue'
import { usePageHeader } from '@/composables/common/usePageHeader'
import { useAuthStore } from '@/stores/auth'

const auth = useAuthStore()

usePageHeader('Pengaturan', 'Profil & keamanan')
</script>

<template>
  <SettingsShell>
    <ProfileCard />
    <ApiTokensCard v-if="auth.isDeveloper" />
    <WhatsAppBotCard v-if="auth.isDeveloper" />
    <SessionsCard v-if="auth.isDeveloper" />
  </SettingsShell>
</template>
