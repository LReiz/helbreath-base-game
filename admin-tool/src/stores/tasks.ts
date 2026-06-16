import { defineStore } from 'pinia'
import { ref } from 'vue'
import { useConnectionStore } from '@/stores/connection'
import { makeAdminListScheduledTasks, makeAdminStartTask, makeAdminCancelScheduledTask } from '@/protocol/messages'
import type { ScheduledTask, TaskDefinition } from '@/types/tasks'
import type { AdminListScheduledTasksData, AdminStartTaskData, AdminCancelScheduledTaskData } from '@/types/protocol'

export const useTasksStore = defineStore('tasks', () => {
    const tasks = ref<ScheduledTask[]>([])
    const definitions = ref<TaskDefinition[]>([])
    const lastUpdated = ref<Date | null>(null)
    const loading = ref(false)
    const refreshInterval = ref(5000) // milliseconds

    let refreshTimer: ReturnType<typeof setInterval> | null = null

    async function refresh(): Promise<void> {
        const connection = useConnectionStore()
        if (!connection.isConnected) return

        loading.value = true
        try {
            const msg = makeAdminListScheduledTasks()
            const resp = await connection.sendRequest(msg.type, msg.data)
            const data = resp.data as unknown as AdminListScheduledTasksData

            tasks.value = (data.tasks ?? []).map((t): ScheduledTask => ({
                id: t.id,
                tag: t.tag,
                nextFireMs: t.next_fire_ms,
                intervalMs: t.interval_ms,
                repeating: t.repeating,
            }))

            definitions.value = (data.definitions ?? []).map((d): TaskDefinition => ({
                tag: d.tag,
                description: d.description,
                defaultIntervalMs: d.default_interval_ms,
                repeating: d.repeating,
                running: d.running,
            }))

            lastUpdated.value = new Date()
        } catch {
            // ignore - will retry on next interval
        }
        loading.value = false
    }

    async function startTask(tag: string, intervalMs?: number): Promise<boolean> {
        const connection = useConnectionStore()
        try {
            const msg = makeAdminStartTask(tag, intervalMs)
            const resp = await connection.sendRequest(msg.type, msg.data)
            const data = resp.data as unknown as AdminStartTaskData
            if (data.success) {
                await refresh()
                return true
            }
        } catch {
            // ignore
        }
        return false
    }

    async function cancelTask(tag: string): Promise<boolean> {
        const connection = useConnectionStore()
        try {
            const msg = makeAdminCancelScheduledTask(tag)
            const resp = await connection.sendRequest(msg.type, msg.data)
            const data = resp.data as unknown as AdminCancelScheduledTaskData
            if (data.success && data.cancelled) {
                await refresh()
                return true
            }
        } catch {
            // ignore
        }
        return false
    }

    function setRefreshInterval(ms: number): void {
        refreshInterval.value = ms
        if (refreshTimer) {
            stopAutoRefresh()
            startAutoRefresh()
        }
    }

    function startAutoRefresh(): void {
        stopAutoRefresh()
        refresh()
        refreshTimer = setInterval(refresh, refreshInterval.value)
    }

    function stopAutoRefresh(): void {
        if (refreshTimer) {
            clearInterval(refreshTimer)
            refreshTimer = null
        }
    }

    return {
        tasks,
        definitions,
        lastUpdated,
        loading,
        refreshInterval,
        refresh,
        startTask,
        cancelTask,
        setRefreshInterval,
        startAutoRefresh,
        stopAutoRefresh,
    }
})
