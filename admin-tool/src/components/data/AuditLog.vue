<script setup lang="ts">
import { ref } from 'vue'
import { useAuditStore } from '@/stores/audit'

const audit = useAuditStore()
const fetchCount = ref(50)
const executorFilter = ref('')

async function handleFetch() {
    await audit.fetch(
        fetchCount.value,
        executorFilter.value || undefined,
    )
}
</script>

<template>
    <div class="flex min-h-0 flex-1 flex-col">
        <!-- Toolbar -->
        <div class="flex items-center gap-2 border-b border-border px-3 py-2">
            <label class="text-xs text-text-dim">Count:</label>
            <input
                v-model.number="fetchCount"
                type="number"
                min="1"
                max="1000"
                class="w-16 rounded border border-border bg-bg-primary px-2 py-0.5 text-xs text-text-primary outline-none focus:border-accent"
            />
            <label class="text-xs text-text-dim ml-2">Executor:</label>
            <input
                v-model="executorFilter"
                type="text"
                placeholder="Filter by player..."
                data-1p-ignore
                class="w-36 rounded border border-border bg-bg-primary px-2 py-0.5 text-xs text-text-primary placeholder-text-dim outline-none focus:border-accent"
            />
            <button
                class="rounded bg-accent px-2 py-0.5 text-xs text-white hover:bg-accent/80 transition-colors"
                @click="handleFetch"
            >
                Fetch
            </button>
            <div class="flex-1" />
            <input
                v-model="audit.searchText"
                type="text"
                placeholder="Search results..."
                data-1p-ignore
                class="w-48 rounded border border-border bg-bg-primary px-2 py-0.5 text-xs text-text-primary placeholder-text-dim outline-none focus:border-accent"
            />
        </div>

        <!-- Loading -->
        <div v-if="audit.loading" class="flex-1 flex items-center justify-center text-text-dim text-xs">
            Loading...
        </div>

        <!-- Audit table -->
        <div v-else class="flex-1 overflow-auto">
            <table class="w-full text-xs">
                <thead class="sticky top-0 bg-bg-secondary">
                    <tr class="border-b border-border text-left text-text-dim">
                        <th class="px-3 py-1.5">Timestamp</th>
                        <th class="px-3 py-1.5">Executor</th>
                        <th class="px-3 py-1.5">Command</th>
                        <th class="px-3 py-1.5">Result</th>
                    </tr>
                </thead>
                <tbody>
                    <tr
                        v-for="(entry, index) in audit.filteredEntries"
                        :key="index"
                        :class="[
                            'border-b border-border/50 transition-colors',
                            entry.success
                                ? 'text-text-primary hover:bg-bg-hover'
                                : 'text-error/80 hover:bg-error/5',
                        ]"
                    >
                        <td class="px-3 py-1 font-mono text-text-dim whitespace-nowrap">{{ entry.timestamp }}</td>
                        <td class="px-3 py-1">{{ entry.executor }}</td>
                        <td class="px-3 py-1 font-mono">{{ entry.fullCommand }}</td>
                        <td class="px-3 py-1 text-text-secondary truncate max-w-xs" :title="entry.result">
                            {{ entry.result }}
                        </td>
                    </tr>
                    <tr v-if="audit.filteredEntries.length === 0">
                        <td colspan="4" class="px-3 py-4 text-center text-text-dim">
                            {{ audit.entries.length === 0 ? 'Click Fetch to load audit log' : 'No matching entries' }}
                        </td>
                    </tr>
                </tbody>
            </table>
        </div>
    </div>
</template>
