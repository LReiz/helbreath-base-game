<script setup lang="ts">
import { computed } from 'vue'
import { useSpectatorStore } from '@/stores/spectator'

const spectatorStore = useSpectatorStore()

const mapDimensions = computed(() => {
    if (!spectatorStore.mapData) return null
    return `${spectatorStore.mapData.width} x ${spectatorStore.mapData.height}`
})

const weatherLabel = computed(() => {
    const w = spectatorStore.environment.weather
    if (w === 0) return 'Clear'
    if (w === 1) return 'Snowing'
    if (w === 2) return 'Raining'
    return `Unknown (${w})`
})

const timeLabel = computed(() => {
    const h = String(spectatorStore.environment.hour).padStart(2, '0')
    const m = String(spectatorStore.environment.minute).padStart(2, '0')
    return `${h}:${m}`
})
</script>

<template>
    <div
        class="pointer-events-auto absolute bottom-3 left-3 z-30 w-[220px] rounded-lg border border-border bg-bg-secondary/95 shadow-lg backdrop-blur-sm"
    >
        <!-- Header -->
        <div class="border-b border-border px-3 py-2">
            <div class="font-mono text-sm font-bold text-text-primary">{{ spectatorStore.subscribedMap }}</div>
            <div v-if="mapDimensions" class="text-xs text-text-dim">{{ mapDimensions }} tiles</div>
        </div>

        <!-- Stats -->
        <div class="space-y-2 px-3 py-2.5">
            <!-- Entities -->
            <div>
                <div class="mb-1 text-[10px] font-semibold uppercase tracking-wider text-text-dim">Entities</div>
                <div class="grid grid-cols-2 gap-x-3 gap-y-1">
                    <div class="flex items-center gap-1.5">
                        <span class="h-1.5 w-1.5 rounded-full bg-green-400" />
                        <span class="text-xs text-text-secondary">Players</span>
                        <span class="ml-auto font-mono text-xs text-text-primary">{{ spectatorStore.entityCounts.players }}</span>
                    </div>
                    <div class="flex items-center gap-1.5">
                        <span class="h-1.5 w-1.5 rounded-full bg-blue-400" />
                        <span class="text-xs text-text-secondary">NPCs</span>
                        <span class="ml-auto font-mono text-xs text-text-primary">{{ spectatorStore.entityCounts.npcs }}</span>
                    </div>
                    <div class="flex items-center gap-1.5">
                        <span class="h-1.5 w-1.5 rounded-full bg-red-400" />
                        <span class="text-xs text-text-secondary">Monsters</span>
                        <span class="ml-auto font-mono text-xs text-text-primary">{{ spectatorStore.entityCounts.monsters }}</span>
                    </div>
                    <div class="flex items-center gap-1.5">
                        <span class="h-1.5 w-1.5 rounded-full bg-gray-500" />
                        <span class="text-xs text-text-secondary">Dead</span>
                        <span class="ml-auto font-mono text-xs text-text-primary">{{ spectatorStore.entityCounts.dead }}</span>
                    </div>
                </div>
                <div class="mt-1 flex items-center justify-between border-t border-border/50 pt-1">
                    <span class="text-xs text-text-secondary">Total</span>
                    <span class="font-mono text-xs font-bold text-text-primary">{{ spectatorStore.entityCounts.total }}</span>
                </div>
            </div>

            <!-- Environment -->
            <div class="border-t border-border pt-2">
                <div class="mb-1 text-[10px] font-semibold uppercase tracking-wider text-text-dim">Environment</div>
                <div class="grid grid-cols-2 gap-x-3 gap-y-1">
                    <div class="flex justify-between">
                        <span class="text-xs text-text-secondary">Time</span>
                        <span class="font-mono text-xs text-text-primary">{{ timeLabel }}</span>
                    </div>
                    <div class="flex justify-between">
                        <span class="text-xs text-text-secondary">{{ spectatorStore.environment.isDay ? 'Day' : 'Night' }}</span>
                    </div>
                    <div class="col-span-2 flex justify-between">
                        <span class="text-xs text-text-secondary">Weather</span>
                        <span class="font-mono text-xs text-text-primary">{{ weatherLabel }}</span>
                    </div>
                </div>
            </div>
        </div>
    </div>
</template>
