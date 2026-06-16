<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue'
import { useSpectator } from '@/composables/useSpectator'
import { useSpectatorStore } from '@/stores/spectator'
import MapSelector from './MapSelector.vue'
import EntityInspector from './EntityInspector.vue'
import EntityTooltip from './EntityTooltip.vue'
import MapDetailsPanel from './MapDetailsPanel.vue'

const spectatorStore = useSpectatorStore()
const canvasContainer = ref<HTMLElement | null>(null)
const { cursorTile } = useSpectator(canvasContainer)

const mouseX = ref(0)
const mouseY = ref(0)
const showDetails = ref(true)

function toggleDetails() {
    showDetails.value = !showDetails.value
}

function trackMouse(e: MouseEvent) {
    mouseX.value = e.clientX
    mouseY.value = e.clientY
}

function handleKeyDown(e: KeyboardEvent) {
    if (e.key === 'Escape' && spectatorStore.selectedEntityIds.size > 0) {
        spectatorStore.deselectAll()
    }
}

onMounted(() => {
    window.addEventListener('keydown', handleKeyDown)
})

onUnmounted(() => {
    window.removeEventListener('keydown', handleKeyDown)
})
</script>

<template>
    <div class="flex h-full">
        <!-- Main viewport -->
        <div class="relative flex flex-1 flex-col">
            <!-- Toolbar -->
            <div class="z-10 flex items-center gap-3 border-b border-border bg-bg-secondary px-3 py-2">
                <MapSelector />
                <template v-if="spectatorStore.subscribedMap">
                    <button
                        class="rounded border px-2 py-1 text-xs"
                        :class="showDetails
                            ? 'border-accent/50 bg-accent/10 text-accent'
                            : 'border-border text-text-secondary hover:text-text-primary'"
                        @click="toggleDetails"
                    >
                        Details
                    </button>
                    <div class="ml-auto font-mono text-xs text-text-secondary">
                        {{ cursorTile ? `${cursorTile.x}, ${cursorTile.y}` : '' }}
                    </div>
                </template>
            </div>
            <!-- Canvas -->
            <div
                ref="canvasContainer"
                class="flex-1 overflow-hidden"
                @mousemove="trackMouse"
            >
                <div v-if="spectatorStore.loading" class="absolute inset-0 z-10 flex items-center justify-center bg-bg-primary/80">
                    <span class="text-text-secondary">Loading map...</span>
                </div>
                <div v-if="!spectatorStore.subscribedMap && !spectatorStore.loading" class="absolute inset-0 flex items-center justify-center">
                    <span class="text-text-dim">Select a map to observe</span>
                </div>
            </div>
            <!-- Map details overlay -->
            <MapDetailsPanel v-if="showDetails && spectatorStore.subscribedMap" />
        </div>
        <!-- Floating inspectors (click) -->
        <EntityInspector />
        <!-- Tooltip (hover) -->
        <EntityTooltip :mouse-x="mouseX" :mouse-y="mouseY" />
    </div>
</template>
