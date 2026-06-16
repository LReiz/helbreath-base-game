<script setup lang="ts">
import { computed } from 'vue'
import { useConnectionStore } from '@/stores/connection'
import { adminLevelLabel, adminAccessType } from '@/utils/formatting'

const connection = useConnectionStore()

const access = computed(() => adminAccessType(connection.adminLevel))

const accessBadge = computed(() => {
    switch (access.value) {
        case 'full': return { label: 'Full Access', class: 'bg-success/20 text-success' }
        case 'read-only': return { label: 'Read Only', class: 'bg-warning/20 text-warning' }
        default: return { label: 'No Access', class: 'bg-error/20 text-error' }
    }
})
</script>

<template>
    <header class="flex h-10 items-center justify-between border-b border-border bg-bg-secondary px-4">
        <div class="flex items-center gap-3">
            <span class="font-mono text-sm font-bold text-text-primary">HB Admin</span>
            <div class="flex items-center gap-1.5">
                <span
                    :class="[
                        'inline-block h-2 w-2 rounded-full',
                        connection.isConnected ? 'bg-success' : 'bg-error',
                    ]"
                />
                <span class="text-xs text-text-secondary">{{ connection.statusText }}</span>
            </div>
        </div>

        <div class="flex items-center gap-4">
            <span class="text-xs text-text-dim">{{ connection.latency }}ms</span>
            <span class="text-xs text-text-secondary">
                {{ connection.username }}
                <span class="ml-1 rounded bg-accent/20 px-1.5 py-0.5 text-accent">
                    {{ adminLevelLabel(connection.adminLevel) }}
                </span>
                <span :class="['ml-1 rounded px-1.5 py-0.5 text-xs font-bold', accessBadge.class]">
                    {{ accessBadge.label }}
                </span>
            </span>
            <button
                class="rounded px-2 py-0.5 text-xs text-text-secondary hover:bg-error/20 hover:text-error transition-colors"
                @click="connection.disconnect()"
            >
                Disconnect
            </button>
        </div>
    </header>
</template>
