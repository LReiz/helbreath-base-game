import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { useConnectionStore } from '@/stores/connection'
import { makeAdminGetConfig, makeAdminSetConfig, makeAdminReloadConfig } from '@/protocol/messages'
import type { AdminSetConfigData, AdminReloadConfigData } from '@/types/protocol'

export interface ConfigFlatEntry {
    key: string
    value: unknown
}

export interface SetConfigResult {
    applied: string[]
    skipped: string[]
    restartRequiredFor: string[]
}

export interface ReloadConfigResult {
    reloaded: boolean
    hotApplied: string[]
    restartRequiredFor: string[]
}

function flattenObject(obj: Record<string, unknown>, prefix = ''): ConfigFlatEntry[] {
    const entries: ConfigFlatEntry[] = []
    for (const [k, v] of Object.entries(obj)) {
        const key = prefix ? `${prefix}.${k}` : k
        if (v !== null && typeof v === 'object' && !Array.isArray(v)) {
            entries.push(...flattenObject(v as Record<string, unknown>, key))
        } else {
            entries.push({ key, value: v })
        }
    }
    return entries
}

export const useConfigStore = defineStore('config', () => {
    const config = ref<Record<string, unknown> | null>(null)
    const loading = ref(false)

    const flatEntries = computed<ConfigFlatEntry[]>(() => {
        if (!config.value) return []
        return flattenObject(config.value)
    })

    async function fetchConfig(): Promise<void> {
        const connection = useConnectionStore()
        if (!connection.isConnected) return

        loading.value = true
        try {
            const msg = makeAdminGetConfig()
            const resp = await connection.sendRequest(msg.type, msg.data)
            // Server sends config sections flat in data (e.g., data.database, data.network)
            // NOT nested under a `config` key — strip `success` and use the rest
            const raw = { ...resp.data } as Record<string, unknown>
            delete raw.success
            config.value = raw
        } finally {
            loading.value = false
        }
    }

    async function setConfig(values: Record<string, unknown>): Promise<SetConfigResult> {
        const connection = useConnectionStore()
        const msg = makeAdminSetConfig(values)
        const resp = await connection.sendRequest(msg.type, msg.data)
        const data = resp.data as unknown as AdminSetConfigData

        // Refresh config after successful set
        await fetchConfig()

        return {
            applied: data.applied,
            skipped: data.skipped,
            restartRequiredFor: data.restart_required_for,
        }
    }

    async function reloadConfig(): Promise<ReloadConfigResult> {
        const connection = useConnectionStore()
        const msg = makeAdminReloadConfig()
        const resp = await connection.sendRequest(msg.type, msg.data)
        const data = resp.data as unknown as AdminReloadConfigData

        // Refresh config after reload
        await fetchConfig()

        return {
            reloaded: data.reloaded,
            hotApplied: data.hot_applied ?? [],
            restartRequiredFor: data.restart_required_for ?? [],
        }
    }

    return {
        config,
        loading,
        flatEntries,
        fetchConfig,
        setConfig,
        reloadConfig,
    }
})
