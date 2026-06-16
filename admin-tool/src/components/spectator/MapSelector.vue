<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useConnectionStore } from '@/stores/connection'
import { useSpectatorStore } from '@/stores/spectator'
import { makeAdminListMaps } from '@/protocol/messages'
import type { AdminListMapsData, AdminMapEntry } from '@/types/protocol'

const connection = useConnectionStore()
const spectatorStore = useSpectatorStore()

const maps = ref<AdminMapEntry[]>([])
const selectedMap = ref('')
const query = ref('')
const isOpen = ref(false)
const inputRef = ref<HTMLInputElement | null>(null)

const filteredMaps = computed(() => {
    const q = query.value.toLowerCase()
    if (!q) return maps.value
    return maps.value.filter(m => m.name.toLowerCase().includes(q))
})

const selectedLabel = computed(() => {
    const m = maps.value.find(m => m.name === selectedMap.value)
    if (!m) return 'Select map...'
    return `${m.name} (${m.player_count}p / ${m.npc_count}n)`
})

onMounted(async () => {
    if (!connection.isConnected) return
    const msg = makeAdminListMaps()
    const resp = await connection.sendRequest(msg.type, msg.data)
    const data = resp.data as unknown as AdminListMapsData
    maps.value = data.maps
    if (data.maps.length > 0) {
        selectedMap.value = data.maps[0].name
    }
})

function openDropdown() {
    isOpen.value = true
    query.value = ''
    setTimeout(() => inputRef.value?.focus(), 0)
}

function selectMap(name: string) {
    selectedMap.value = name
    isOpen.value = false
    query.value = ''
}

function handleBlur() {
    // Delay to allow click on option to fire first
    setTimeout(() => { isOpen.value = false }, 150)
}

async function subscribe() {
    if (!selectedMap.value) return
    await spectatorStore.subscribeToMap(selectedMap.value)
}
</script>

<template>
    <div class="flex items-center gap-2">
        <div class="relative">
            <button
                class="flex min-w-[200px] items-center justify-between rounded border border-border bg-bg-primary px-2 py-1 text-left text-sm text-text-primary hover:border-text-secondary"
                @click="openDropdown"
            >
                <span class="truncate">{{ selectedLabel }}</span>
                <span class="ml-2 text-text-secondary">&#9662;</span>
            </button>

            <div
                v-if="isOpen"
                class="absolute left-0 top-full z-50 mt-1 w-[300px] rounded border border-border bg-bg-primary shadow-lg"
            >
                <div class="border-b border-border p-1">
                    <input
                        ref="inputRef"
                        v-model="query"
                        type="text"
                        placeholder="Search maps..."
                        class="w-full rounded bg-bg-secondary px-2 py-1 text-sm text-text-primary outline-none placeholder:text-text-secondary"
                        @blur="handleBlur"
                    />
                </div>
                <div class="max-h-[300px] overflow-y-auto">
                    <button
                        v-for="m in filteredMaps"
                        :key="m.name"
                        class="flex w-full items-center justify-between px-2 py-1.5 text-left text-sm hover:bg-bg-secondary"
                        :class="m.name === selectedMap ? 'text-accent' : 'text-text-primary'"
                        @mousedown.prevent="selectMap(m.name)"
                    >
                        <span>{{ m.name }}</span>
                        <span class="text-xs text-text-secondary">{{ m.player_count }}p / {{ m.npc_count }}n</span>
                    </button>
                    <div v-if="filteredMaps.length === 0" class="px-2 py-3 text-center text-sm text-text-secondary">
                        No maps found
                    </div>
                </div>
            </div>
        </div>

        <button
            class="rounded bg-accent px-3 py-1 text-sm text-white hover:bg-accent/80 disabled:opacity-40"
            :disabled="!selectedMap || spectatorStore.loading"
            @click="subscribe"
        >
            {{ spectatorStore.subscribedMap === selectedMap ? 'Refresh' : 'Observe' }}
        </button>
        <button
            v-if="spectatorStore.subscribedMap"
            class="rounded border border-border px-2 py-1 text-sm text-text-secondary hover:text-text-primary"
            @click="spectatorStore.unsubscribe()"
        >
            Disconnect
        </button>
    </div>
</template>
