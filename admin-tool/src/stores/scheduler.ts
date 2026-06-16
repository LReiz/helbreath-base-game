import { defineStore } from 'pinia'
import { ref } from 'vue'
import { useConnectionStore } from '@/stores/connection'
import { makeAdminListScheduledTasks, makeAdminCancelScheduledTask, makeAdminStartTask } from '@/protocol/messages'
import type { ScheduledTask, TaskDefinition } from '@/types/admin'
import type { AdminListScheduledTasksData, AdminCancelScheduledTaskData, AdminStartTaskData, AdminScheduledTaskEntry } from '@/types/protocol'

function mapTask(t: AdminScheduledTaskEntry): ScheduledTask {
    return {
        id: t.id,
        tag: t.tag,
        nextFireMs: t.next_fire_ms,
        intervalMs: t.interval_ms,
        repeating: t.repeating,
    }
}

export const useSchedulerStore = defineStore('scheduler', () => {
    const tasks = ref<ScheduledTask[]>([])
    const definitions = ref<TaskDefinition[]>([])
    const loading = ref(false)

    async function fetchTasks(): Promise<void> {
        const connection = useConnectionStore()
        if (!connection.isConnected) return

        loading.value = true
        try {
            const msg = makeAdminListScheduledTasks()
            const resp = await connection.sendRequest(msg.type, msg.data)
            const data = resp.data as unknown as AdminListScheduledTasksData
            tasks.value = data.tasks.map(mapTask)
            definitions.value = (data.definitions ?? []).map(d => ({
                tag: d.tag,
                description: d.description,
                defaultIntervalMs: d.default_interval_ms,
                repeating: d.repeating,
                running: d.running,
            }))
        } finally {
            loading.value = false
        }
    }

    async function cancelTask(tag: string): Promise<boolean> {
        const connection = useConnectionStore()
        const msg = makeAdminCancelScheduledTask(tag)
        const resp = await connection.sendRequest(msg.type, msg.data)
        const data = resp.data as unknown as AdminCancelScheduledTaskData

        if (data.cancelled) {
            await fetchTasks()
        }

        return data.cancelled
    }

    async function startTask(tag: string, intervalMs?: number): Promise<string> {
        const connection = useConnectionStore()
        const msg = makeAdminStartTask(tag, intervalMs)
        const resp = await connection.sendRequest(msg.type, msg.data)
        const data = resp.data as unknown as AdminStartTaskData

        if (data.started) {
            await fetchTasks()
        }

        return data.started
            ? `Task "${data.tag}" started (interval: ${data.interval_ms}ms)`
            : `Failed to start task "${data.tag}"`
    }

    return {
        tasks,
        definitions,
        loading,
        fetchTasks,
        cancelTask,
        startTask,
    }
})
