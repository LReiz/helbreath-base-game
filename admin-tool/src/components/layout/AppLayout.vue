<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue'
import { useServerStore } from '@/stores/server'
import { usePlayersStore } from '@/stores/players'
import Sidebar from '@/components/layout/Sidebar.vue'
import Topbar from '@/components/layout/Topbar.vue'
import DashboardView from '@/components/dashboard/DashboardView.vue'
import ChatMonitor from '@/components/chat/ChatMonitor.vue'
import TemplateBrowser from '@/components/dashboard/TemplateBrowser.vue'
import EventLog from '@/components/events/EventLog.vue'
import ServerPanel from '@/components/server/ServerPanel.vue'
import MapInspector from '@/components/maps/MapInspector.vue'
import DataBrowser from '@/components/data/DataBrowser.vue'
import PlayerManager from '@/components/players/PlayerManager.vue'
import PerformanceView from '@/components/performance/PerformanceView.vue'
import TasksView from '@/components/tasks/TasksView.vue'
import SpectatorView from '@/components/spectator/SpectatorView.vue'
import GameConfigsView from '@/components/game-configs/GameConfigsView.vue'

export type ViewName = 'dashboard' | 'chat' | 'templates' | 'events' | 'config' | 'maps' | 'data' | 'players' | 'performance' | 'tasks' | 'spectator' | 'game-configs'

const currentView = ref<ViewName>('dashboard')
const serverStore = useServerStore()
const playersStore = usePlayersStore()

onMounted(() => {
    serverStore.startAutoRefresh()
    playersStore.startAutoRefresh()
})

onUnmounted(() => {
    serverStore.stopAutoRefresh()
    playersStore.stopAutoRefresh()
})
</script>

<template>
    <div class="flex h-screen w-screen bg-bg-primary">
        <Sidebar :current-view="currentView" @navigate="currentView = $event" />
        <div class="flex flex-1 flex-col overflow-hidden">
            <Topbar />
            <main class="flex-1 overflow-hidden">
                <DashboardView v-if="currentView === 'dashboard'" />
                <ChatMonitor v-else-if="currentView === 'chat'" />
                <TemplateBrowser v-else-if="currentView === 'templates'" />
                <EventLog v-else-if="currentView === 'events'" />
                <ServerPanel v-else-if="currentView === 'config'" />
                <MapInspector v-else-if="currentView === 'maps'" />
                <DataBrowser v-else-if="currentView === 'data'" />
                <PlayerManager v-else-if="currentView === 'players'" />
                <PerformanceView v-else-if="currentView === 'performance'" />
                <TasksView v-else-if="currentView === 'tasks'" />
                <SpectatorView v-else-if="currentView === 'spectator'" />
                <GameConfigsView v-else-if="currentView === 'game-configs'" />
            </main>
        </div>
    </div>
</template>
