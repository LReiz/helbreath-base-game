<script setup lang="ts">
import { useWorldStore } from '@/stores/world'

const world = useWorldStore()

const props = defineProps<{
    mapName: string
}>()

const emit = defineEmits<{
    refresh: []
}>()

async function handleRemove(x: number, y: number, itemId: number) {
    if (!confirm(`Remove item ${itemId} at (${x},${y})?`)) return
    await world.removeGroundItem(props.mapName, x, y, itemId)
}

function formatAge(seconds: number): string {
    if (seconds < 60) return `${seconds}s`
    if (seconds < 3600) return `${Math.floor(seconds / 60)}m`
    return `${(seconds / 3600).toFixed(1)}h`
}
</script>

<template>
    <div class="flex min-h-0 flex-1 flex-col">
        <!-- Toolbar -->
        <div class="flex items-center gap-2 border-b border-border px-3 py-2">
            <span class="text-xs text-text-dim">{{ world.groundItems.length }} item(s)</span>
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

        <!-- Ground items table -->
        <div v-else class="flex-1 overflow-auto">
            <table class="w-full text-xs">
                <thead class="sticky top-0 bg-bg-secondary">
                    <tr class="border-b border-border text-left text-text-dim">
                        <th class="px-3 py-1.5">Item ID</th>
                        <th class="px-3 py-1.5">Name</th>
                        <th class="px-3 py-1.5">Position</th>
                        <th class="px-3 py-1.5">Age</th>
                        <th class="px-3 py-1.5 w-20"></th>
                    </tr>
                </thead>
                <tbody>
                    <tr
                        v-for="(item, index) in world.groundItems"
                        :key="`${item.x}-${item.y}-${item.itemId}-${index}`"
                        class="border-b border-border/50 text-text-primary hover:bg-bg-hover transition-colors"
                    >
                        <td class="px-3 py-1 font-mono text-text-dim">{{ item.itemId }}</td>
                        <td class="px-3 py-1">{{ item.name }}</td>
                        <td class="px-3 py-1 font-mono text-text-secondary">{{ item.x }},{{ item.y }}</td>
                        <td class="px-3 py-1 text-text-secondary">{{ formatAge(item.ageSeconds) }}</td>
                        <td class="px-3 py-1">
                            <button
                                class="rounded bg-error/20 px-1.5 py-0.5 text-error text-xs hover:bg-error/30 transition-colors"
                                @click="handleRemove(item.x, item.y, item.itemId)"
                            >
                                Remove
                            </button>
                        </td>
                    </tr>
                    <tr v-if="world.groundItems.length === 0">
                        <td colspan="5" class="px-3 py-4 text-center text-text-dim">
                            {{ mapName ? 'No ground items on this map' : 'Select a map' }}
                        </td>
                    </tr>
                </tbody>
            </table>
        </div>
    </div>
</template>
