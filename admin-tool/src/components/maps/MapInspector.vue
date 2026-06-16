<script setup lang="ts">
import { ref, watch, onMounted } from 'vue'
import { useConnectionStore } from '@/stores/connection'
import { useWorldStore } from '@/stores/world'
import { makeAdminListMaps } from '@/protocol/messages'
import MapNpcList from '@/components/maps/MapNpcList.vue'
import MapGroundItems from '@/components/maps/MapGroundItems.vue'
import MapSpawnPoints from '@/components/maps/MapSpawnPoints.vue'

interface MapInfo {
    name: string
    npcCount: number
    playerCount: number
}

type Tab = 'npcs' | 'items' | 'spawns'
const activeTab = ref<Tab>('npcs')
const maps = ref<MapInfo[]>([])
const world = useWorldStore()
const connection = useConnectionStore()

async function refreshMapList() {
    if (!connection.isConnected) return
    try {
        const msg = makeAdminListMaps()
        const resp = await connection.sendRequest(msg.type, msg.data)
        const data = resp.data as { maps?: { name: string; npc_count: number; player_count: number }[] }
        if (data.maps) {
            maps.value = data.maps
                .map(m => ({ name: m.name, npcCount: m.npc_count ?? 0, playerCount: m.player_count ?? 0 }))
                .sort((a, b) => a.name.localeCompare(b.name))
            if (maps.value.length > 0 && !world.selectedMap) {
                world.selectedMap = maps.value[0].name
            }
        }
    } catch {
        // ignore
    }
}

onMounted(refreshMapList)

watch(() => world.selectedMap, (mapName) => {
    if (!mapName) return
    fetchCurrentTab()
})

watch(activeTab, () => {
    if (world.selectedMap) fetchCurrentTab()
})

async function fetchCurrentTab() {
    if (!world.selectedMap) return
    if (activeTab.value === 'npcs') {
        await world.fetchNpcs(world.selectedMap)
    } else if (activeTab.value === 'items') {
        await world.fetchGroundItems(world.selectedMap)
    } else {
        await world.fetchSpawnPoints(world.selectedMap)
    }
    refreshMapList()
}
</script>

<template>
    <div class="flex h-full flex-col">
        <!-- Map selector + tabs -->
        <div class="flex items-center gap-2 border-b border-border px-3 py-2">
            <label class="text-xs text-text-dim">Map:</label>
            <select
                v-model="world.selectedMap"
                class="rounded border border-border bg-bg-primary px-2 py-0.5 text-xs text-text-primary outline-none focus:border-accent"
            >
                <option value="" disabled>Select map...</option>
                <option v-for="m in maps" :key="m.name" :value="m.name">
                    {{ m.name }} ({{ m.npcCount }} NPCs, {{ m.playerCount }} players)
                </option>
            </select>
            <div class="ml-4 flex items-center gap-1">
                <button
                    :class="[
                        'rounded px-3 py-1 text-xs font-bold transition-colors',
                        activeTab === 'npcs' ? 'bg-accent text-white' : 'text-text-secondary hover:bg-bg-hover',
                    ]"
                    @click="activeTab = 'npcs'"
                >
                    NPCs
                </button>
                <button
                    :class="[
                        'rounded px-3 py-1 text-xs font-bold transition-colors',
                        activeTab === 'items' ? 'bg-accent text-white' : 'text-text-secondary hover:bg-bg-hover',
                    ]"
                    @click="activeTab = 'items'"
                >
                    Ground Items
                </button>
                <button
                    :class="[
                        'rounded px-3 py-1 text-xs font-bold transition-colors',
                        activeTab === 'spawns' ? 'bg-accent text-white' : 'text-text-secondary hover:bg-bg-hover',
                    ]"
                    @click="activeTab = 'spawns'"
                >
                    Spawn Points
                </button>
            </div>
        </div>

        <!-- Tab content -->
        <MapNpcList
            v-if="activeTab === 'npcs'"
            :map-name="world.selectedMap"
            @refresh="fetchCurrentTab"
        />
        <MapGroundItems
            v-else-if="activeTab === 'items'"
            :map-name="world.selectedMap"
            @refresh="fetchCurrentTab"
        />
        <MapSpawnPoints
            v-else
            :map-name="world.selectedMap"
            @refresh="fetchCurrentTab"
        />
    </div>
</template>
