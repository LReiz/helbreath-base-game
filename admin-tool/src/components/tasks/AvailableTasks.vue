<script setup lang="ts">
import { formatDuration } from '@/utils/formatting'

defineProps<{
    definitions: Array<{
        tag: string
        description: string
        defaultIntervalMs: number
        repeating: boolean
        running: boolean
    }>
    loading: boolean
}>()

const emit = defineEmits<{
    start: [tag: string]
}>()

function formatInterval(ms: number): string {
    return formatDuration(Math.round(ms / 1000))
}
</script>

<template>
    <div class="rounded border border-border p-3">
        <h3 class="mb-2 text-sm font-semibold text-text-primary">Available Tasks</h3>
        <div v-if="definitions.length === 0" class="text-xs text-text-dim py-4 text-center">
            No tasks available
        </div>
        <div v-else class="space-y-1">
            <div
                v-for="def in definitions"
                :key="def.tag"
                class="flex items-center justify-between rounded bg-bg-secondary p-2 text-xs"
            >
                <div class="flex-1 min-w-0">
                    <div class="flex items-center gap-1">
                        <div class="font-mono text-text-primary truncate">{{ def.tag }}</div>
                        <span
                            :class="[
                                'shrink-0 inline-block w-1.5 h-1.5 rounded-full',
                                def.running ? 'bg-success' : 'bg-text-dim',
                            ]"
                        />
                    </div>
                    <div class="text-text-dim mt-0.5 truncate">
                        {{ def.description }} · {{ formatInterval(def.defaultIntervalMs) }}
                    </div>
                </div>
                <button
                    v-if="!def.running"
                    :disabled="loading"
                    class="ml-2 shrink-0 rounded border border-success/50 bg-success/10 px-2 py-1 text-[11px] font-semibold text-success hover:bg-success/20 disabled:opacity-50 transition-colors"
                    @click="emit('start', def.tag)"
                >
                    Start
                </button>
                <span v-else class="ml-2 shrink-0 text-text-dim">Running</span>
            </div>
        </div>
    </div>
</template>
