<script setup lang="ts">
import type { ViewName } from '@/components/layout/AppLayout.vue'

defineProps<{
    currentView: ViewName
}>()

const emit = defineEmits<{
    navigate: [view: ViewName]
}>()

interface NavItem {
    id: ViewName | string
    label: string
    icon: string
    enabled: boolean
}

const navItems: NavItem[] = [
    { id: 'dashboard', label: 'Dashboard', icon: '~', enabled: true },
    { id: 'chat', label: 'Chat Monitor', icon: '#', enabled: true },
    { id: 'templates', label: 'Templates', icon: 'T', enabled: true },
    { id: 'players', label: 'Players', icon: '@', enabled: true },
    { id: 'maps', label: 'Maps', icon: 'M', enabled: true },
    { id: 'events', label: 'Events', icon: '!', enabled: true },
    { id: 'config', label: 'Config', icon: '*', enabled: true },
    { id: 'data', label: 'Data', icon: '?', enabled: true },
    { id: 'performance', label: 'Performance', icon: '%', enabled: true },
    { id: 'tasks', label: 'Tasks', icon: 'S', enabled: true },
    { id: 'spectator', label: 'Spectator', icon: '>', enabled: true },
    { id: 'game-configs', label: 'Game Configs', icon: 'Y', enabled: true },
]

function handleClick(item: NavItem) {
    if (item.enabled) {
        emit('navigate', item.id as ViewName)
    }
}
</script>

<template>
    <nav class="flex w-48 flex-col items-stretch border-r border-border bg-bg-secondary py-3 px-2 gap-1">
        <button
            v-for="item in navItems"
            :key="item.id"
            :title="item.label"
            :disabled="!item.enabled"
            :class="[
                'flex h-10 w-full items-center justify-start gap-3 rounded-lg px-3 text-sm font-semibold transition-colors',
                currentView === item.id
                    ? 'bg-accent text-white'
                    : item.enabled
                        ? 'text-text-secondary hover:bg-bg-hover hover:text-text-primary'
                        : 'text-text-dim cursor-not-allowed opacity-40',
            ]"
            @click="handleClick(item)"
        >
            <span class="font-mono font-bold w-4 text-center shrink-0">{{ item.icon }}</span>
            <span class="truncate">{{ item.label }}</span>
        </button>
    </nav>
</template>
