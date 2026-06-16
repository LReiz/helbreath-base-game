<script setup lang="ts">
import { onMounted } from 'vue'
import { useSchedulerStore } from '@/stores/scheduler'

const scheduler = useSchedulerStore()

onMounted(() => {
    scheduler.fetchTasks()
})

function formatMs(ms: number): string {
    if (ms <= 0) return 'now'
    const seconds = ms / 1000
    if (seconds < 60) return `${seconds.toFixed(1)}s`
    if (seconds < 3600) return `${(seconds / 60).toFixed(1)}m`
    return `${(seconds / 3600).toFixed(1)}h`
}

async function handleCancel(tag: string) {
    if (!confirm(`Cancel task "${tag}"?`)) return
    await scheduler.cancelTask(tag)
}
</script>

<template>
    <div class="flex min-h-0 flex-1 flex-col">
        <!-- Toolbar -->
        <div class="flex items-center gap-2 border-b border-border px-3 py-2">
            <span class="text-xs text-text-dim">{{ scheduler.tasks.length }} task(s)</span>
            <div class="flex-1" />
            <button
                class="rounded bg-bg-hover px-2 py-0.5 text-xs text-text-secondary hover:bg-accent hover:text-white transition-colors"
                @click="scheduler.fetchTasks()"
            >
                Refresh
            </button>
        </div>

        <!-- Loading -->
        <div v-if="scheduler.loading" class="flex-1 flex items-center justify-center text-text-dim text-xs">
            Loading...
        </div>

        <!-- Tasks table -->
        <div v-else class="flex-1 overflow-auto">
            <table class="w-full text-xs">
                <thead class="sticky top-0 bg-bg-secondary">
                    <tr class="border-b border-border text-left text-text-dim">
                        <th class="px-3 py-1.5">Tag</th>
                        <th class="px-3 py-1.5">Next Fire</th>
                        <th class="px-3 py-1.5">Interval</th>
                        <th class="px-3 py-1.5">Repeating</th>
                        <th class="px-3 py-1.5 w-20"></th>
                    </tr>
                </thead>
                <tbody>
                    <tr
                        v-for="task in scheduler.tasks"
                        :key="task.id"
                        class="border-b border-border/50 text-text-primary hover:bg-bg-hover transition-colors"
                    >
                        <td class="px-3 py-1 font-mono">{{ task.tag }}</td>
                        <td class="px-3 py-1 text-text-secondary">{{ formatMs(task.nextFireMs) }}</td>
                        <td class="px-3 py-1 text-text-secondary">{{ task.intervalMs > 0 ? formatMs(task.intervalMs) : '-' }}</td>
                        <td class="px-3 py-1 text-text-secondary">{{ task.repeating ? 'Yes' : 'No' }}</td>
                        <td class="px-3 py-1">
                            <button
                                class="rounded bg-error/20 px-1.5 py-0.5 text-error text-xs hover:bg-error/30 transition-colors"
                                @click="handleCancel(task.tag)"
                            >
                                Cancel
                            </button>
                        </td>
                    </tr>
                    <tr v-if="scheduler.tasks.length === 0">
                        <td colspan="5" class="px-3 py-4 text-center text-text-dim">
                            No scheduled tasks
                        </td>
                    </tr>
                </tbody>
            </table>
        </div>
    </div>
</template>
