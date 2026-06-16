<script setup lang="ts">
import { useWorldStore } from '@/stores/world'

const world = useWorldStore()

defineProps<{
    mapName: string
}>()

const emit = defineEmits<{
    refresh: []
}>()

function formatRespawn(ms: number): string {
    if (ms < 1000) return `${ms}ms`
    return `${(ms / 1000).toFixed(1)}s`
}
</script>

<template>
    <div class="flex min-h-0 flex-1 flex-col">
        <!-- Toolbar -->
        <div class="flex items-center gap-2 border-b border-border px-3 py-2">
            <span class="text-xs text-text-dim">{{ world.spawnPoints.length }} spawn point(s)</span>
            <div class="flex-1" />
            <button
                class="rounded bg-bg-hover px-2 py-0.5 text-xs text-text-secondary hover:bg-accent hover:text-white transition-colors"
                @click="emit('refresh')"
            >
                Refresh
            </button>
        </div>

        <!-- Loading -->
        <div v-if="world.loading" class="flex-1 flex items-center justify-center text-text-dim text-xs">
            Loading...
        </div>

        <!-- Spawn points table -->
        <div v-else class="flex-1 overflow-auto">
            <table class="w-full text-xs">
                <thead class="sticky top-0 bg-bg-secondary">
                    <tr class="border-b border-border text-left text-text-dim">
                        <th class="px-3 py-1.5">NPC Name</th>
                        <th class="px-3 py-1.5">Type</th>
                        <th class="px-3 py-1.5">Position</th>
                        <th class="px-3 py-1.5">Radius</th>
                        <th class="px-3 py-1.5">Count</th>
                        <th class="px-3 py-1.5">Respawn</th>
                    </tr>
                </thead>
                <tbody>
                    <tr
                        v-for="(sp, i) in world.spawnPoints"
                        :key="i"
                        class="border-b border-border/50 text-text-primary hover:bg-bg-hover transition-colors"
                    >
                        <td class="px-3 py-1">{{ sp.npcName }}</td>
                        <td class="px-3 py-1 font-mono text-text-dim">{{ sp.npcType }}</td>
                        <td class="px-3 py-1 font-mono text-text-secondary">{{ sp.centerX }},{{ sp.centerY }}</td>
                        <td class="px-3 py-1 text-text-secondary">{{ sp.radius }}</td>
                        <td class="px-3 py-1 text-text-secondary">{{ sp.currentCount }}/{{ sp.maxCount }}</td>
                        <td class="px-3 py-1 text-text-secondary">{{ formatRespawn(sp.respawnTimeMs) }}</td>
                    </tr>
                    <tr v-if="world.spawnPoints.length === 0">
                        <td colspan="6" class="px-3 py-4 text-center text-text-dim">
                            {{ mapName ? 'No spawn points on this map' : 'Select a map' }}
                        </td>
                    </tr>
                </tbody>
            </table>
        </div>
    </div>
</template>
