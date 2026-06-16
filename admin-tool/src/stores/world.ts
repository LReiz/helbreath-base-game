import { defineStore } from 'pinia'
import { ref } from 'vue'
import { useConnectionStore } from '@/stores/connection'
import {
    makeAdminListMapNpcs,
    makeAdminListMapGroundItems,
    makeAdminRemoveGroundItem,
    makeAdminListSpawnPoints,
} from '@/protocol/messages'
import type { MapNpc, MapGroundItem, SpawnPoint } from '@/types/admin'
import type {
    AdminListMapNpcsData,
    AdminListMapGroundItemsData,
    AdminRemoveGroundItemData,
    AdminListSpawnPointsData,
    AdminMapNpcEntry,
    AdminMapGroundItemEntry,
} from '@/types/protocol'

function mapNpc(n: AdminMapNpcEntry): MapNpc {
    return {
        entityId: n.entity_id,
        templateId: n.template_id,
        name: n.name,
        level: n.level,
        hp: n.hp,
        maxHp: n.max_hp,
        x: n.x,
        y: n.y,
        category: n.category,
        isAlive: n.is_alive,
        aiState: n.ai_state,
        facing: n.facing,
    }
}

function mapGroundItem(i: AdminMapGroundItemEntry): MapGroundItem {
    return {
        x: i.x,
        y: i.y,
        itemId: i.item_id,
        templateId: i.template_id,
        name: i.name,
        ageSeconds: i.age_seconds,
    }
}

export const useWorldStore = defineStore('world', () => {
    const npcs = ref<MapNpc[]>([])
    const groundItems = ref<MapGroundItem[]>([])
    const spawnPoints = ref<SpawnPoint[]>([])
    const selectedMap = ref('')
    const loading = ref(false)

    async function fetchNpcs(mapName: string): Promise<void> {
        const connection = useConnectionStore()
        if (!connection.isConnected) return

        loading.value = true
        try {
            const msg = makeAdminListMapNpcs(mapName)
            const resp = await connection.sendRequest(msg.type, msg.data)
            const data = resp.data as unknown as AdminListMapNpcsData
            npcs.value = data.npcs.map(mapNpc)
        } finally {
            loading.value = false
        }
    }

    async function fetchGroundItems(mapName: string): Promise<void> {
        const connection = useConnectionStore()
        if (!connection.isConnected) return

        loading.value = true
        try {
            const msg = makeAdminListMapGroundItems(mapName)
            const resp = await connection.sendRequest(msg.type, msg.data)
            const data = resp.data as unknown as AdminListMapGroundItemsData
            groundItems.value = data.items.map(mapGroundItem)
        } finally {
            loading.value = false
        }
    }

    async function removeGroundItem(mapName: string, x: number, y: number, itemId: number): Promise<boolean> {
        const connection = useConnectionStore()
        const msg = makeAdminRemoveGroundItem(mapName, x, y, itemId)
        const resp = await connection.sendRequest(msg.type, msg.data)
        const data = resp.data as unknown as AdminRemoveGroundItemData

        if (data.removed) {
            await fetchGroundItems(mapName)
        }

        return data.removed
    }

    async function fetchSpawnPoints(mapName: string): Promise<void> {
        const connection = useConnectionStore()
        if (!connection.isConnected) return

        loading.value = true
        try {
            const msg = makeAdminListSpawnPoints(mapName)
            const resp = await connection.sendRequest(msg.type, msg.data)
            const data = resp.data as unknown as AdminListSpawnPointsData
            spawnPoints.value = data.spawn_points.map(s => ({
                npcType: s.npc_type,
                npcName: s.npc_name,
                centerX: s.center_x,
                centerY: s.center_y,
                radius: s.radius,
                maxCount: s.max_count,
                currentCount: s.current_count,
                respawnTimeMs: s.respawn_time_ms,
            }))
        } finally {
            loading.value = false
        }
    }

    return {
        npcs,
        groundItems,
        spawnPoints,
        selectedMap,
        loading,
        fetchNpcs,
        fetchGroundItems,
        removeGroundItem,
        fetchSpawnPoints,
    }
})
