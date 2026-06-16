<script setup lang="ts">
import { ref } from 'vue'
import { useServerStore } from '@/stores/server'

const server = useServerStore()
const message = ref('')
const loading = ref(false)
const feedback = ref('')

async function toggle(enabled: boolean) {
    loading.value = true
    feedback.value = ''
    try {
        const result = await server.setMaintenanceMode(enabled, message.value || undefined)
        feedback.value = result
    } catch (err) {
        feedback.value = err instanceof Error ? err.message : 'Failed'
    } finally {
        loading.value = false
    }
}
</script>

<template>
    <div class="flex-1 p-4 space-y-4">
        <!-- Status -->
        <div class="flex items-center gap-3">
            <span class="text-xs text-text-dim">Status:</span>
            <span
                v-if="server.maintenanceMode"
                :class="[
                    'rounded px-2 py-0.5 text-xs font-bold',
                    server.maintenanceMode.enabled
                        ? 'bg-warning/20 text-warning'
                        : 'bg-success/20 text-success',
                ]"
            >
                {{ server.maintenanceMode.enabled ? 'MAINTENANCE' : 'NORMAL' }}
            </span>
            <span v-else class="text-xs text-text-dim">Unknown</span>
        </div>

        <div v-if="server.maintenanceMode?.enabled && server.maintenanceMode.message" class="text-xs text-text-secondary">
            Message: {{ server.maintenanceMode.message }}
        </div>

        <!-- Controls -->
        <div class="space-y-2">
            <label class="block text-xs text-text-dim">Maintenance message (optional):</label>
            <input
                v-model="message"
                type="text"
                placeholder="Server under maintenance..."
                data-1p-ignore
                class="w-full max-w-md rounded border border-border bg-bg-primary px-2 py-1 text-xs text-text-primary placeholder-text-dim outline-none focus:border-accent"
            />
        </div>

        <div class="flex gap-2">
            <button
                :disabled="loading"
                class="rounded bg-warning/20 px-3 py-1 text-xs font-bold text-warning hover:bg-warning/30 transition-colors disabled:opacity-50"
                @click="toggle(true)"
            >
                Enable Maintenance
            </button>
            <button
                :disabled="loading"
                class="rounded bg-success/20 px-3 py-1 text-xs font-bold text-success hover:bg-success/30 transition-colors disabled:opacity-50"
                @click="toggle(false)"
            >
                Disable Maintenance
            </button>
        </div>

        <div v-if="feedback" class="text-xs text-text-secondary">{{ feedback }}</div>
    </div>
</template>
