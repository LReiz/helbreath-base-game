<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue'
import { useTasksStore } from '@/stores/tasks'
import RunningTasks from './RunningTasks.vue'
import AvailableTasks from './AvailableTasks.vue'
import RefreshIntervalSelector from '@/components/common/RefreshIntervalSelector.vue'

const tasksStore = useTasksStore()
const selectedTag = ref<string | null>(null)
const customInterval = ref<number | null>(null)
const dialogOpen = ref(false)

onMounted(() => {
    tasksStore.startAutoRefresh()
})

onUnmounted(() => {
    tasksStore.stopAutoRefresh()
})

async function handleStartClick(tag: string) {
    selectedTag.value = tag
    const def = tasksStore.definitions.find(d => d.tag === tag)
    customInterval.value = def?.defaultIntervalMs ?? null
    dialogOpen.value = true
}

async function handleStartConfirm() {
    if (selectedTag.value) {
        const interval = customInterval.value || undefined
        await tasksStore.startTask(selectedTag.value, interval)
        dialogOpen.value = false
        selectedTag.value = null
        customInterval.value = null
    }
}

function handleStartCancel() {
    dialogOpen.value = false
    selectedTag.value = null
    customInterval.value = null
}

async function handleCancelTask(tag: string) {
    await tasksStore.cancelTask(tag)
}
</script>

<template>
    <div class="flex h-full flex-col gap-3 overflow-y-auto p-3">
        <!-- Header -->
        <div class="flex items-center justify-between gap-3">
            <div>
                <h2 class="text-lg font-bold text-text-primary">Scheduled Tasks</h2>
                <p class="text-xs text-text-secondary">Manage server background tasks</p>
            </div>
            <div class="flex items-center gap-3">
                <RefreshIntervalSelector
                    :current-interval="tasksStore.refreshInterval"
                    @change="tasksStore.setRefreshInterval"
                />
                <button
                    class="rounded border border-border bg-bg-secondary px-3 py-1.5 text-xs text-text-secondary hover:bg-bg-hover hover:text-text-primary transition-colors"
                    @click="tasksStore.refresh()"
                >
                    Refresh Now
                </button>
            </div>
        </div>

        <!-- Running Tasks -->
        <RunningTasks
            :tasks="tasksStore.tasks"
            :loading="tasksStore.loading"
            @cancel="handleCancelTask"
        />

        <!-- Available Tasks -->
        <AvailableTasks
            :definitions="tasksStore.definitions"
            :loading="tasksStore.loading"
            @start="handleStartClick"
        />
    </div>

    <!-- Start Task Dialog -->
    <teleport to="body" v-if="dialogOpen">
        <div class="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
            <div class="rounded-lg border border-border bg-bg-primary p-4 max-w-sm w-full mx-4">
                <h3 class="text-sm font-bold text-text-primary mb-3">
                    Start Task: <span class="font-mono">{{ selectedTag }}</span>
                </h3>

                <div class="mb-4">
                    <label class="block text-xs font-semibold text-text-secondary mb-1">
                        Interval (milliseconds)
                    </label>
                    <input
                        v-model.number="customInterval"
                        type="number"
                        class="w-full rounded border border-border bg-bg-secondary px-2 py-1.5 text-sm text-text-primary placeholder-text-dim focus:border-accent focus:outline-none"
                        min="100"
                    />
                    <p class="text-[11px] text-text-dim mt-1">
                        Leave empty to use default interval
                    </p>
                </div>

                <div class="flex gap-2 justify-end">
                    <button
                        class="rounded border border-border bg-bg-secondary px-3 py-1.5 text-xs font-semibold text-text-secondary hover:bg-bg-hover transition-colors"
                        @click="handleStartCancel"
                    >
                        Cancel
                    </button>
                    <button
                        class="rounded border border-success/50 bg-success/10 px-3 py-1.5 text-xs font-semibold text-success hover:bg-success/20 transition-colors"
                        @click="handleStartConfirm"
                    >
                        Start Task
                    </button>
                </div>
            </div>
        </div>
    </teleport>
</template>
