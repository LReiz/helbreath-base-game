import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { useConnectionStore } from '@/stores/connection'
import { makeAdminGetAuditLog } from '@/protocol/messages'
import type { AuditLogEntry } from '@/types/admin'
import type { AdminGetAuditLogData, AdminAuditLogEntry } from '@/types/protocol'

function mapEntry(e: AdminAuditLogEntry): AuditLogEntry {
    return {
        timestamp: e.timestamp,
        executor: e.executor_name,
        executorLevel: e.executor_level,
        command: e.command,
        fullCommand: e.full_command,
        success: e.success,
        result: e.result,
    }
}

export const useAuditStore = defineStore('audit', () => {
    const entries = ref<AuditLogEntry[]>([])
    const loading = ref(false)
    const searchText = ref('')

    const filteredEntries = computed(() => {
        if (!searchText.value) return entries.value
        const q = searchText.value.toLowerCase()
        return entries.value.filter(e =>
            e.executor.toLowerCase().includes(q) ||
            e.command.toLowerCase().includes(q) ||
            e.fullCommand.toLowerCase().includes(q) ||
            e.result.toLowerCase().includes(q)
        )
    })

    async function fetch(count?: number, executorName?: string): Promise<void> {
        const connection = useConnectionStore()
        if (!connection.isConnected) return

        loading.value = true
        try {
            const msg = makeAdminGetAuditLog(count, executorName)
            const resp = await connection.sendRequest(msg.type, msg.data)
            const data = resp.data as unknown as AdminGetAuditLogData
            entries.value = data.entries.map(mapEntry)
        } finally {
            loading.value = false
        }
    }

    return {
        entries,
        loading,
        searchText,
        filteredEntries,
        fetch,
    }
})
