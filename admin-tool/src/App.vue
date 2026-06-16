<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useConnectionStore } from '@/stores/connection'
import LoginScreen from '@/components/login/LoginScreen.vue'
import AppLayout from '@/components/layout/AppLayout.vue'

const connection = useConnectionStore()
const restoring = ref(false)

onMounted(async () => {
    if (connection.status === 'disconnected') {
        restoring.value = true
        await connection.reconnectFromSession()
        restoring.value = false
    }
})
</script>

<template>
    <div v-if="restoring" class="flex h-screen w-screen items-center justify-center bg-bg-primary">
        <span class="text-sm text-text-dim">Reconnecting...</span>
    </div>
    <LoginScreen v-else-if="connection.status !== 'admin_dashboard'" />
    <AppLayout v-else />
</template>
