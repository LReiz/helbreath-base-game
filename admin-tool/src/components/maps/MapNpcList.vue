<script setup lang="ts">
import { useWorldStore } from '@/stores/world'

const world = useWorldStore()

defineProps<{
    mapName: string
}>()

const emit = defineEmits<{
    refresh: []
}>()
</script>

<template>
    <div class="flex min-h-0 flex-1 flex-col">
        <!-- Toolbar -->
        <div class="flex items-center gap-2 border-b border-border px-3 py-2">
            <span class="text-xs text-text-dim">{{ world.npcs.length }} NPC(s)</span>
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

        <!-- NPC table -->
        <div v-else class="flex-1 overflow-auto">
            <table class="w-full text-xs">
                <thead class="sticky top-0 bg-bg-secondary">
                    <tr class="border-b border-border text-left text-text-dim">
                        <th class="px-3 py-1.5">ID</th>
                        <th class="px-3 py-1.5">Name</th>
                        <th class="px-3 py-1.5">Level</th>
                        <th class="px-3 py-1.5">HP</th>
                        <th class="px-3 py-1.5">Position</th>
                        <th class="px-3 py-1.5">Category</th>
                        <th class="px-3 py-1.5">AI</th>
                    </tr>
                </thead>
                <tbody>
                    <tr
                        v-for="npc in world.npcs"
                        :key="npc.entityId"
                        :class="[
                            'border-b border-border/50 transition-colors',
                            npc.isAlive
                                ? 'text-text-primary hover:bg-bg-hover'
                                : 'text-text-dim opacity-50',
                        ]"
                    >
                        <td class="px-3 py-1 font-mono text-text-dim">{{ npc.entityId }}</td>
                        <td class="px-3 py-1">
                            {{ npc.name }}
                            <span v-if="!npc.isAlive" class="ml-1 text-error">[DEAD]</span>
                        </td>
                        <td class="px-3 py-1 text-text-secondary">{{ npc.level }}</td>
                        <td class="px-3 py-1 text-text-secondary">{{ npc.hp }}/{{ npc.maxHp }}</td>
                        <td class="px-3 py-1 font-mono text-text-secondary">{{ npc.x }},{{ npc.y }}</td>
                        <td class="px-3 py-1 text-text-secondary">{{ npc.category }}</td>
                        <td class="px-3 py-1 text-text-secondary">{{ npc.aiState }}</td>
                    </tr>
                    <tr v-if="world.npcs.length === 0">
                        <td colspan="7" class="px-3 py-4 text-center text-text-dim">
                            {{ mapName ? 'No NPCs on this map' : 'Select a map' }}
                        </td>
                    </tr>
                </tbody>
            </table>
        </div>
    </div>
</template>
