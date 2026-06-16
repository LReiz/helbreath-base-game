<script setup lang="ts">
import { reactive, watch } from 'vue'
import { useSpectatorStore } from '@/stores/spectator'
import type { SpectatorEntity } from '@/types/spectator'

const spectatorStore = useSpectatorStore()

interface PanelState {
    posX: number
    posY: number
    isDragging: boolean
    dragOffsetX: number
    dragOffsetY: number
}

const panels = reactive<Map<number, PanelState>>(new Map())
let nextOffset = 0

// Create panel state for newly selected entities
watch(() => spectatorStore.selectedEntityIds, (ids) => {
    // Add panels for new selections
    for (const id of ids) {
        if (!panels.has(id)) {
            panels.set(id, {
                posX: 16 + nextOffset * 20,
                posY: 64 + nextOffset * 20,
                isDragging: false,
                dragOffsetX: 0,
                dragOffsetY: 0,
            })
            nextOffset = (nextOffset + 1) % 10
        }
    }
    // Remove panels for deselected entities
    for (const id of panels.keys()) {
        if (!ids.has(id)) {
            panels.delete(id)
        }
    }
}, { deep: true })

function getPanel(id: number): PanelState {
    return panels.get(id)!
}

function startDrag(e: PointerEvent, id: number) {
    const panel = getPanel(id)
    panel.isDragging = true
    panel.dragOffsetX = e.clientX - panel.posX
    panel.dragOffsetY = e.clientY - panel.posY
    ;(e.target as HTMLElement).setPointerCapture(e.pointerId)
}

function onDrag(e: PointerEvent, id: number) {
    const panel = getPanel(id)
    if (!panel.isDragging) return
    panel.posX = e.clientX - panel.dragOffsetX
    panel.posY = e.clientY - panel.dragOffsetY
}

function endDrag(id: number) {
    const panel = getPanel(id)
    panel.isDragging = false
}

function hpPercent(entity: SpectatorEntity): number {
    if (entity.maxHp === 0) return 0
    return entity.hp / entity.maxHp * 100
}

function hpColor(entity: SpectatorEntity): string {
    const pct = hpPercent(entity)
    if (pct > 50) return 'bg-green-500'
    if (pct > 20) return 'bg-yellow-500'
    return 'bg-red-500'
}

function typeLabel(entity: SpectatorEntity): string {
    return entity.type.charAt(0).toUpperCase() + entity.type.slice(1)
}

function typeColor(entity: SpectatorEntity): string {
    switch (entity.type) {
        case 'player': return 'text-green-400'
        case 'npc': return 'text-blue-400'
        case 'monster': return 'text-red-400'
        default: return 'text-text-secondary'
    }
}

function dotClass(entity: SpectatorEntity): string {
    if (!entity.isAlive) return 'bg-gray-500'
    switch (entity.type) {
        case 'player': return 'bg-green-400'
        case 'npc': return 'bg-blue-400'
        case 'monster': return 'bg-red-400'
        default: return 'bg-gray-500'
    }
}
</script>

<template>
    <div
        v-for="entity in spectatorStore.selectedEntities"
        :key="entity.entityId"
        class="fixed z-40 w-[260px] rounded-lg border border-border bg-bg-secondary/95 shadow-xl backdrop-blur-sm"
        :style="{ left: getPanel(entity.entityId).posX + 'px', top: getPanel(entity.entityId).posY + 'px' }"
    >
        <!-- Header / drag handle -->
        <div
            class="flex cursor-move items-center justify-between rounded-t-lg border-b border-border bg-bg-primary/50 px-3 py-2"
            @pointerdown="startDrag($event, entity.entityId)"
            @pointermove="onDrag($event, entity.entityId)"
            @pointerup="endDrag(entity.entityId)"
            @pointercancel="endDrag(entity.entityId)"
        >
            <div class="flex items-center gap-2">
                <span class="inline-block h-2.5 w-2.5 rounded-full" :class="dotClass(entity)" />
                <span class="font-mono text-sm font-bold text-text-primary">{{ entity.name }}</span>
            </div>
            <button
                class="flex h-5 w-5 items-center justify-center rounded text-text-dim hover:bg-bg-secondary hover:text-text-primary"
                @click="spectatorStore.deselectEntity(entity.entityId)"
            >
                &times;
            </button>
        </div>

        <!-- Body -->
        <div class="space-y-3 p-3">
            <!-- Type & Level -->
            <div class="flex items-center justify-between">
                <span class="text-xs" :class="typeColor(entity)">{{ typeLabel(entity) }}</span>
                <span class="font-mono text-xs text-text-primary">Level {{ entity.level }}</span>
            </div>

            <!-- HP bar -->
            <div>
                <div class="mb-1 flex items-center justify-between">
                    <span class="text-xs text-text-secondary">HP</span>
                    <span class="font-mono text-xs text-text-primary">{{ entity.hp }} / {{ entity.maxHp }}</span>
                </div>
                <div class="h-2 w-full overflow-hidden rounded-full bg-bg-primary">
                    <div
                        class="h-full rounded-full transition-all duration-300"
                        :class="hpColor(entity)"
                        :style="{ width: hpPercent(entity) + '%' }"
                    />
                </div>
            </div>

            <!-- Stats grid -->
            <div class="grid grid-cols-2 gap-x-4 gap-y-1.5 border-t border-border pt-3">
                <div class="flex justify-between">
                    <span class="text-xs text-text-secondary">X</span>
                    <span class="font-mono text-xs text-text-primary">{{ entity.x }}</span>
                </div>
                <div class="flex justify-between">
                    <span class="text-xs text-text-secondary">Y</span>
                    <span class="font-mono text-xs text-text-primary">{{ entity.y }}</span>
                </div>
                <div class="flex justify-between">
                    <span class="text-xs text-text-secondary">Dir</span>
                    <span class="font-mono text-xs text-text-primary">{{ entity.direction }}</span>
                </div>
                <div class="flex justify-between">
                    <span class="text-xs text-text-secondary">ID</span>
                    <span class="font-mono text-xs text-text-primary">{{ entity.entityId }}</span>
                </div>
            </div>

            <!-- Status -->
            <div class="flex items-center justify-between border-t border-border pt-3">
                <span class="text-xs text-text-secondary">Status</span>
                <span
                    class="rounded px-1.5 py-0.5 font-mono text-xs"
                    :class="entity.isAlive ? 'bg-green-500/10 text-green-400' : 'bg-red-500/10 text-red-400'"
                >
                    {{ entity.isAlive ? 'Alive' : 'Dead' }}
                </span>
            </div>
        </div>
    </div>
</template>
