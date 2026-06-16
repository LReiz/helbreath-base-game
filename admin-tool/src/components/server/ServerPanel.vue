<script setup lang="ts">
import { ref } from 'vue'
import ConfigEditor from '@/components/server/ConfigEditor.vue'
import SchedulerPanel from '@/components/server/SchedulerPanel.vue'
import ShutdownPanel from '@/components/server/ShutdownPanel.vue'
import MaintenancePanel from '@/components/server/MaintenancePanel.vue'

type Tab = 'config' | 'tasks' | 'shutdown' | 'maintenance'
const activeTab = ref<Tab>('config')

const tabs: { id: Tab; label: string }[] = [
    { id: 'config', label: 'Config' },
    { id: 'tasks', label: 'Tasks' },
    { id: 'shutdown', label: 'Shutdown' },
    { id: 'maintenance', label: 'Maintenance' },
]
</script>

<template>
    <div class="flex h-full flex-col">
        <!-- Tab bar -->
        <div class="flex items-center gap-1 border-b border-border px-3 py-2">
            <button
                v-for="tab in tabs"
                :key="tab.id"
                :class="[
                    'rounded px-3 py-1 text-xs font-bold transition-colors',
                    activeTab === tab.id ? 'bg-accent text-white' : 'text-text-secondary hover:bg-bg-hover',
                ]"
                @click="activeTab = tab.id"
            >
                {{ tab.label }}
            </button>
        </div>

        <!-- Tab content -->
        <ConfigEditor v-if="activeTab === 'config'" />
        <SchedulerPanel v-else-if="activeTab === 'tasks'" />
        <ShutdownPanel v-else-if="activeTab === 'shutdown'" />
        <MaintenancePanel v-else-if="activeTab === 'maintenance'" />
    </div>
</template>
