import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { useConnectionStore } from '@/stores/connection'
import { makeAdminSubscribeMap, makeAdminUnsubscribe, makeAdminGetMapData } from '@/protocol/messages'
import { parseAmd, base64ToArrayBuffer } from '@/formats/amd'
import type { MapData } from '@/formats/types'
import type {
    SpectatorEntity,
    SpectatorEnvironment,
    SpectatorInitData,
    PositionUpdateData,
    NpcSpawnData,
    NpcMoveData,
    EntityDeathData,
    EntityHpUpdateData,
} from '@/types/spectator'
import type { AdminGetMapDataData } from '@/types/protocol'

export const useSpectatorStore = defineStore('spectator', () => {
    const connection = useConnectionStore()

    const subscribedMap = ref<string | null>(null)
    const mapData = ref<MapData | null>(null)
    const entities = ref<Map<number, SpectatorEntity>>(new Map())
    const environment = ref<SpectatorEnvironment>({ hour: 0, minute: 0, isDay: true, weather: 0 })
    const selectedEntityIds = ref<Set<number>>(new Set())
    const hoveredEntityId = ref<number | null>(null)
    const loading = ref(false)
    const error = ref<string | null>(null)

    const selectedEntities = computed(() => {
        const result: SpectatorEntity[] = []
        for (const id of selectedEntityIds.value) {
            const e = entities.value.get(id)
            if (e) result.push(e)
        }
        return result
    })

    const hoveredEntity = computed(() => {
        if (hoveredEntityId.value === null) return null
        return entities.value.get(hoveredEntityId.value) ?? null
    })

    const entityList = computed(() => Array.from(entities.value.values()))

    const entityCounts = computed(() => {
        let players = 0, npcs = 0, monsters = 0, alive = 0, dead = 0
        for (const e of entities.value.values()) {
            if (e.type === 'player') players++
            else if (e.type === 'npc') npcs++
            else if (e.type === 'monster') monsters++
            if (e.isAlive) alive++
            else dead++
        }
        return { total: entities.value.size, players, npcs, monsters, alive, dead }
    })

    async function subscribeToMap(mapName: string): Promise<void> {
        loading.value = true
        error.value = null

        try {
            if (subscribedMap.value) {
                await unsubscribe()
            }

            const subMsg = makeAdminSubscribeMap(mapName)
            await connection.sendRequest(subMsg.type, subMsg.data)

            const dataMsg = makeAdminGetMapData(mapName)
            const resp = await connection.sendRequest(dataMsg.type, dataMsg.data)
            const respData = resp.data as unknown as AdminGetMapDataData

            const buffer = base64ToArrayBuffer(respData.data)
            mapData.value = parseAmd(buffer)
            subscribedMap.value = mapName
        } catch (err) {
            error.value = err instanceof Error ? err.message : 'Failed to subscribe'
            throw err
        } finally {
            loading.value = false
        }
    }

    async function unsubscribe(): Promise<void> {
        if (!subscribedMap.value) return

        try {
            const msg = makeAdminUnsubscribe()
            await connection.sendRequest(msg.type, msg.data)
        } catch {
            // ignore errors on unsubscribe
        }

        stopClock()
        subscribedMap.value = null
        mapData.value = null
        entities.value = new Map()
        selectedEntityIds.value = new Set()
        hoveredEntityId.value = null
    }

    // Game clock timer — advances 1 game minute per real second
    let clockTimer: ReturnType<typeof setInterval> | null = null

    function startClock(): void {
        stopClock()
        clockTimer = setInterval(() => {
            const env = environment.value
            let minute = env.minute + 1
            let hour = env.hour
            if (minute >= 60) {
                minute = 0
                hour = (hour + 1) % 24
            }
            const isDay = hour >= 6 && hour < 20
            environment.value = { ...env, hour, minute, isDay }
        }, 1000)
    }

    function stopClock(): void {
        if (clockTimer !== null) {
            clearInterval(clockTimer)
            clockTimer = null
        }
    }

    function handleSpectatorInit(data: SpectatorInitData): void {
        const newEntities = new Map<number, SpectatorEntity>()

        for (const p of data.players) {
            newEntities.set(p.entity_id, {
                entityId: p.entity_id,
                type: 'player',
                name: p.name,
                x: p.x,
                y: p.y,
                direction: 0,
                level: p.level,
                hp: p.hp,
                maxHp: p.max_hp,
                isAlive: p.hp > 0,
            })
        }

        for (const n of data.npcs) {
            newEntities.set(n.entity_id, {
                entityId: n.entity_id,
                type: 'npc',
                name: n.name,
                x: n.x,
                y: n.y,
                direction: 0,
                level: n.level,
                hp: n.hp,
                maxHp: n.max_hp,
                isAlive: n.hp > 0,
            })
        }

        entities.value = newEntities

        environment.value = {
            hour: data.hour ?? 0,
            minute: data.minute ?? 0,
            isDay: data.is_day ?? true,
            weather: data.weather ?? 0,
        }

        startClock()
    }

    function handlePositionUpdate(data: PositionUpdateData): void {
        const entity = entities.value.get(data.entity_id)
        if (entity) {
            entity.x = data.x
            entity.y = data.y
            entity.direction = data.direction
        }
    }

    function handleNpcSpawn(data: NpcSpawnData): void {
        entities.value.set(data.entity_id, {
            entityId: data.entity_id,
            type: 'npc',
            name: data.name,
            x: data.x,
            y: data.y,
            direction: data.direction,
            level: data.level,
            hp: data.hp,
            maxHp: data.max_hp,
            isAlive: true,
        })
    }

    function handleNpcMove(data: NpcMoveData): void {
        const entity = entities.value.get(data.entity_id)
        if (entity) {
            entity.x = data.x
            entity.y = data.y
            entity.direction = data.direction
        }
    }

    function handleEntityDeath(data: EntityDeathData): void {
        const entity = entities.value.get(data.victim_id)
        if (entity) {
            entity.isAlive = false
            entity.hp = 0
            entity.x = data.x
            entity.y = data.y
        }
    }

    function handleEntityHpUpdate(data: EntityHpUpdateData): void {
        const entity = entities.value.get(data.entity_id)
        if (entity) {
            entity.hp = data.hp
            entity.maxHp = data.hp_max
            entity.isAlive = data.hp > 0
        }
    }

    function handleNpcDespawn(entityId: number): void {
        entities.value.delete(entityId)
        selectedEntityIds.value.delete(entityId)
        if (hoveredEntityId.value === entityId) hoveredEntityId.value = null
    }

    function selectEntity(entityId: number): void {
        const newSet = new Set(selectedEntityIds.value)
        if (newSet.has(entityId)) {
            newSet.delete(entityId)
        } else {
            newSet.add(entityId)
        }
        selectedEntityIds.value = newSet
    }

    function deselectEntity(entityId: number): void {
        const newSet = new Set(selectedEntityIds.value)
        newSet.delete(entityId)
        selectedEntityIds.value = newSet
    }

    function deselectAll(): void {
        selectedEntityIds.value = new Set()
    }

    function hoverEntity(entityId: number | null): void {
        hoveredEntityId.value = entityId
    }

    return {
        subscribedMap,
        mapData,
        entities,
        environment,
        selectedEntityIds,
        hoveredEntityId,
        selectedEntities,
        hoveredEntity,
        entityList,
        entityCounts,
        loading,
        error,
        subscribeToMap,
        unsubscribe,
        handleSpectatorInit,
        handlePositionUpdate,
        handleNpcSpawn,
        handleNpcMove,
        handleEntityDeath,
        handleEntityHpUpdate,
        handleNpcDespawn,
        selectEntity,
        deselectEntity,
        deselectAll,
        hoverEntity,
    }
})
