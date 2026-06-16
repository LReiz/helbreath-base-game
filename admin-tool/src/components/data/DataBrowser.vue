<script setup lang="ts">
import { ref } from 'vue'
import AuditLog from '@/components/data/AuditLog.vue'
import QueryBrowser from '@/components/data/QueryBrowser.vue'
import AccountManager from '@/components/data/AccountManager.vue'
import IpBanManager from '@/components/data/IpBanManager.vue'

type Tab = 'audit' | 'queries' | 'accounts' | 'ipbans'
const activeTab = ref<Tab>('audit')

const tabs: { id: Tab; label: string }[] = [
    { id: 'audit', label: 'Audit Log' },
    { id: 'queries', label: 'Queries' },
    { id: 'accounts', label: 'Accounts' },
    { id: 'ipbans', label: 'IP Bans' },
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
        <AuditLog v-if="activeTab === 'audit'" />
        <QueryBrowser v-else-if="activeTab === 'queries'" />
        <AccountManager v-else-if="activeTab === 'accounts'" />
        <IpBanManager v-else-if="activeTab === 'ipbans'" />
    </div>
</template>
