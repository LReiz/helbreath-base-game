import { defineStore } from 'pinia'
import { ref } from 'vue'
import { useConnectionStore } from '@/stores/connection'
import { makeAdminRunQuery } from '@/protocol/messages'
import { nationName } from '@/types/player'
import type { QueryResult } from '@/types/admin'
import type { AdminRunQueryData } from '@/types/protocol'

export interface QueryParamDef {
    name: string
    type: 'string' | 'number'
    required: boolean
    description: string
}

export interface QueryDef {
    name: string
    description: string
    params: QueryParamDef[]
}

export const AVAILABLE_QUERIES: QueryDef[] = [
    {
        name: 'top_players_by_level',
        description: 'Characters ordered by level descending',
        params: [{ name: 'limit', type: 'number', required: false, description: 'Max results (default 20)' }],
    },
    {
        name: 'top_players_by_gold',
        description: 'Characters ordered by gold descending',
        params: [{ name: 'limit', type: 'number', required: false, description: 'Max results (default 20)' }],
    },
    {
        name: 'recent_logins',
        description: 'Accounts ordered by last login descending',
        params: [{ name: 'limit', type: 'number', required: false, description: 'Max results (default 20)' }],
    },
    {
        name: 'account_search',
        description: 'Search accounts by username (ILIKE)',
        params: [
            { name: 'query', type: 'string', required: true, description: 'Username to search' },
            { name: 'limit', type: 'number', required: false, description: 'Max results (default 20)' },
        ],
    },
    {
        name: 'character_search',
        description: 'Search characters by name (ILIKE)',
        params: [
            { name: 'query', type: 'string', required: true, description: 'Character name to search' },
            { name: 'limit', type: 'number', required: false, description: 'Max results (default 20)' },
        ],
    },
    {
        name: 'ban_list',
        description: 'All banned accounts',
        params: [],
    },
    {
        name: 'guild_rankings',
        description: 'Guilds ordered by member count descending',
        params: [{ name: 'limit', type: 'number', required: false, description: 'Max results (default 20)' }],
    },
    {
        name: 'faction_distribution',
        description: 'Character count grouped by faction',
        params: [],
    },
    {
        name: 'recent_characters',
        description: 'Characters ordered by creation date descending',
        params: [{ name: 'limit', type: 'number', required: false, description: 'Max results (default 20)' }],
    },
]

export const useDatabaseStore = defineStore('database', () => {
    const result = ref<QueryResult | null>(null)
    const loading = ref(false)

    async function runQuery(queryName: string, params?: Record<string, unknown>): Promise<void> {
        const connection = useConnectionStore()
        if (!connection.isConnected) return

        loading.value = true
        try {
            const msg = makeAdminRunQuery(queryName, params)
            const resp = await connection.sendRequest(msg.type, msg.data)
            const data = resp.data as unknown as AdminRunQueryData
            let rows = data.rows
            if (data.query_name === 'faction_distribution') {
                const factionCol = data.columns.indexOf('faction')
                if (factionCol !== -1) {
                    rows = rows.map(row => {
                        const copy = [...row]
                        copy[factionCol] = nationName(Number(copy[factionCol]))
                        return copy
                    })
                }
            }
            result.value = {
                queryName: data.query_name,
                columns: data.columns,
                rows,
                rowCount: data.row_count,
            }
        } finally {
            loading.value = false
        }
    }

    return {
        result,
        loading,
        runQuery,
    }
})
