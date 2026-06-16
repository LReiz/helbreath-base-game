<script setup lang="ts">
import { ref } from 'vue'
import { GAME_CONFIG_FILES, type GameConfigFile } from '@/stores/gameConfigs'
import ConfigFileEditor from '@/components/game-configs/ConfigFileEditor.vue'

const activeFile = ref<GameConfigFile>('items')
</script>

<template>
    <div class="flex h-full flex-col">
        <!-- File tab bar -->
        <div class="flex items-center gap-0.5 border-b border-border bg-bg-secondary px-3 py-1.5 overflow-x-auto shrink-0">
            <button
                v-for="file in GAME_CONFIG_FILES"
                :key="file"
                :class="[
                    'rounded px-2.5 py-0.5 text-xs font-mono transition-colors whitespace-nowrap',
                    activeFile === file ? 'bg-accent text-white font-bold' : 'text-text-secondary hover:bg-bg-hover',
                ]"
                @click="activeFile = file"
            >
                {{ file }}
            </button>
        </div>

        <!-- Editor for active file — keyed so it remounts on tab switch -->
        <ConfigFileEditor :key="activeFile" :file="activeFile" class="flex-1 overflow-hidden" />
    </div>
</template>
