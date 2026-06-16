<script setup lang="ts">
import { useSpectatorStore } from '@/stores/spectator'

defineProps<{
    mouseX: number
    mouseY: number
}>()

const spectatorStore = useSpectatorStore()
</script>

<template>
    <div
        v-if="spectatorStore.hoveredEntity && !spectatorStore.selectedEntityIds.has(spectatorStore.hoveredEntity.entityId)"
        class="pointer-events-none fixed z-50 -translate-x-1/2"
        :style="{ left: mouseX + 'px', top: (mouseY - 48) + 'px' }"
    >
        <div class="rounded border border-border bg-bg-secondary/95 px-2.5 py-1.5 shadow-lg backdrop-blur-sm">
            <div class="flex items-center gap-2">
                <span
                    class="inline-block h-2 w-2 rounded-full"
                    :class="{
                        'bg-green-400': spectatorStore.hoveredEntity.type === 'player' && spectatorStore.hoveredEntity.isAlive,
                        'bg-blue-400': spectatorStore.hoveredEntity.type === 'npc' && spectatorStore.hoveredEntity.isAlive,
                        'bg-red-400': spectatorStore.hoveredEntity.type === 'monster' && spectatorStore.hoveredEntity.isAlive,
                        'bg-gray-500': !spectatorStore.hoveredEntity.isAlive,
                    }"
                />
                <span class="font-mono text-xs font-bold text-text-primary">{{ spectatorStore.hoveredEntity.name }}</span>
                <span class="text-xs text-text-dim">Lv{{ spectatorStore.hoveredEntity.level }}</span>
            </div>
            <div class="mt-1 flex items-center gap-1.5">
                <div class="h-1 flex-1 overflow-hidden rounded-full bg-bg-primary">
                    <div
                        class="h-full rounded-full transition-all"
                        :class="{
                            'bg-green-500': spectatorStore.hoveredEntity.hp / spectatorStore.hoveredEntity.maxHp > 0.5,
                            'bg-yellow-500': spectatorStore.hoveredEntity.hp / spectatorStore.hoveredEntity.maxHp > 0.2 && spectatorStore.hoveredEntity.hp / spectatorStore.hoveredEntity.maxHp <= 0.5,
                            'bg-red-500': spectatorStore.hoveredEntity.hp / spectatorStore.hoveredEntity.maxHp <= 0.2,
                        }"
                        :style="{ width: (spectatorStore.hoveredEntity.maxHp > 0 ? (spectatorStore.hoveredEntity.hp / spectatorStore.hoveredEntity.maxHp * 100) : 0) + '%' }"
                    />
                </div>
                <span class="whitespace-nowrap font-mono text-[10px] text-text-secondary">
                    {{ spectatorStore.hoveredEntity.hp }}/{{ spectatorStore.hoveredEntity.maxHp }}
                </span>
            </div>
        </div>
    </div>
</template>
