<script setup lang="ts">
import { formatDuration } from '@/utils/formatting'

defineProps<{
    tasks: Array<{
        id: number
        tag: string
        nextFireMs: number
        intervalMs: number
        repeating: boolean
    }>
    loading: boolean
}>()

const emit = defineEmits<{
    cancel: [tag: string]
}>()

function formatNextFire(ms: number): string {
    const seconds = Math.ceil(ms / 1000)
    return formatDuration(seconds)
}

function formatInterval(ms: number): string {
    return formatDuration(Math.round(ms / 1000))
}
</script>

<template>
    <div class="rounded border border-border p-3">
        <h3 class="mb-2 text-sm font-semibold text-text-primary">Running Tasks</h3>
        <div v-if="tasks.length === 0" class="text-xs text-text-dim py-4 text-center">
            No tasks running
        </div>
        <div v-else class="space-y-1">
            <div
                v-for="task in tasks"
                :key="task.id"
                class="flex items-center justify-between rounded bg-bg-secondary p-2 text-xs"
            >
                <div class="flex-1 min-w-0">
                    <div class="font-mono text-text-primary truncate">{{ task.tag }}</div>
                    <div class="text-text-dim mt-0.5">
                        Next: {{ formatNextFire(task.nextFireMs) }} · Interval: {{ formatInterval(task.intervalMs) }}
                    </div>
                </div>
                <button
                    :disabled="loading"
                    class="ml-2 shrink-0 rounded border border-error/50 bg-error/10 px-2 py-1 text-[11px] font-semibold text-error hover:bg-error/20 disabled:opacity-50 transition-colors"
                    @click="emit('cancel', task.tag)"
                >
                    Cancel
                </button>
            </div>
        </div>
    </div>
</template>
