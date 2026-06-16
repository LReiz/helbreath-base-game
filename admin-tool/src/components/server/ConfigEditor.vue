<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useConfigStore } from '@/stores/config'
import type { SetConfigResult, ReloadConfigResult } from '@/stores/config'

const configStore = useConfigStore()
const searchQuery = ref('')
const editingKey = ref<string | null>(null)
const editValue = ref('')
const toast = ref<string | null>(null)

onMounted(() => {
    if (!configStore.config) configStore.fetchConfig()
})

function filteredEntries() {
    if (!searchQuery.value) return configStore.flatEntries
    const q = searchQuery.value.toLowerCase()
    return configStore.flatEntries.filter(e => e.key.toLowerCase().includes(q))
}

function startEdit(key: string, value: unknown) {
    if (value === '***') return
    editingKey.value = key
    editValue.value = typeof value === 'string' ? value : JSON.stringify(value)
}

function cancelEdit() {
    editingKey.value = null
    editValue.value = ''
}

async function saveEdit() {
    if (!editingKey.value) return
    const key = editingKey.value
    let value: unknown = editValue.value
    try { value = JSON.parse(value as string) } catch { /* keep as string */ }

    try {
        const result: SetConfigResult = await configStore.setConfig({ [key]: value })
        const parts: string[] = []
        if (result.applied.length) parts.push(`Applied: ${result.applied.join(', ')}`)
        if (result.skipped.length) parts.push(`Skipped: ${result.skipped.join(', ')}`)
        if (result.restartRequiredFor.length) parts.push(`Restart required: ${result.restartRequiredFor.join(', ')}`)
        showToast(parts.join(' | ') || 'No changes')
    } catch (err) {
        showToast(err instanceof Error ? err.message : 'Failed to set config')
    }

    cancelEdit()
}

async function handleReload() {
    try {
        const result: ReloadConfigResult = await configStore.reloadConfig()
        if (!result.reloaded) {
            showToast('Reload failed')
            return
        }
        const parts = ['Config reloaded']
        if (result.hotApplied.length) parts.push(`Hot-applied: ${result.hotApplied.join(', ')}`)
        if (result.restartRequiredFor.length) parts.push(`Restart required: ${result.restartRequiredFor.join(', ')}`)
        showToast(parts.join(' | '))
    } catch (err) {
        showToast(err instanceof Error ? err.message : 'Reload failed')
    }
}

function showToast(msg: string) {
    toast.value = msg
    setTimeout(() => { toast.value = null }, 4000)
}

function formatValue(value: unknown): string {
    if (value === '***') return '***'
    if (typeof value === 'string') return value
    return JSON.stringify(value)
}
</script>

<template>
    <div class="flex min-h-0 flex-1 flex-col">
        <!-- Toolbar -->
        <div class="flex items-center gap-2 border-b border-border px-3 py-2">
            <input
                v-model="searchQuery"
                type="text"
                placeholder="Search config keys..."
                data-1p-ignore
                class="w-56 rounded border border-border bg-bg-primary px-2 py-0.5 text-xs text-text-primary placeholder-text-dim outline-none focus:border-accent"
            />
            <div class="flex-1" />
            <button
                class="rounded bg-bg-hover px-2 py-0.5 text-xs text-text-secondary hover:bg-accent hover:text-white transition-colors"
                @click="handleReload"
            >
                Reload from Disk
            </button>
            <button
                class="rounded bg-bg-hover px-2 py-0.5 text-xs text-text-secondary hover:bg-accent hover:text-white transition-colors"
                @click="configStore.fetchConfig()"
            >
                Refresh
            </button>
        </div>

        <!-- Toast -->
        <div
            v-if="toast"
            class="mx-3 mt-2 rounded border border-border bg-bg-hover px-3 py-1.5 text-xs text-text-primary"
        >
            {{ toast }}
        </div>

        <!-- Loading -->
        <div v-if="configStore.loading" class="flex-1 flex items-center justify-center text-text-dim text-xs">
            Loading...
        </div>

        <!-- Config table -->
        <div v-else class="flex-1 overflow-auto">
            <table class="w-full text-xs">
                <thead class="sticky top-0 bg-bg-secondary">
                    <tr class="border-b border-border text-left text-text-dim">
                        <th class="px-3 py-1.5 w-1/2">Key</th>
                        <th class="px-3 py-1.5 w-1/2">Value</th>
                    </tr>
                </thead>
                <tbody>
                    <tr
                        v-for="entry in filteredEntries()"
                        :key="entry.key"
                        class="border-b border-border/50 text-text-primary hover:bg-bg-hover transition-colors"
                    >
                        <td class="px-3 py-1 font-mono text-text-secondary">{{ entry.key }}</td>
                        <td class="px-3 py-1">
                            <!-- Editing mode -->
                            <div v-if="editingKey === entry.key" class="flex items-center gap-1">
                                <input
                                    v-model="editValue"
                                    type="text"
                                    class="flex-1 rounded border border-accent bg-bg-primary px-1.5 py-0.5 text-xs text-text-primary outline-none"
                                    @keydown.enter="saveEdit"
                                    @keydown.escape="cancelEdit"
                                />
                                <button
                                    class="rounded bg-accent px-1.5 py-0.5 text-white text-xs"
                                    @click="saveEdit"
                                >
                                    Save
                                </button>
                                <button
                                    class="rounded bg-bg-hover px-1.5 py-0.5 text-text-secondary text-xs"
                                    @click="cancelEdit"
                                >
                                    Esc
                                </button>
                            </div>
                            <!-- Display mode -->
                            <span
                                v-else
                                :class="[
                                    'cursor-pointer',
                                    entry.value === '***' ? 'text-text-dim italic cursor-default' : 'hover:text-accent',
                                ]"
                                @click="startEdit(entry.key, entry.value)"
                            >
                                {{ formatValue(entry.value) }}
                            </span>
                        </td>
                    </tr>
                    <tr v-if="filteredEntries().length === 0">
                        <td colspan="2" class="px-3 py-4 text-center text-text-dim">
                            {{ configStore.config ? 'No matching entries' : 'No config loaded' }}
                        </td>
                    </tr>
                </tbody>
            </table>
        </div>
    </div>
</template>
