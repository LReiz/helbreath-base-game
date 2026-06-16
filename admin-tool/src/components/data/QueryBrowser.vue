<script setup lang="ts">
import { ref, computed } from 'vue'
import { useDatabaseStore, AVAILABLE_QUERIES } from '@/stores/database'

const db = useDatabaseStore()
const selectedQuery = ref(AVAILABLE_QUERIES[0].name)
const paramValues = ref<Record<string, string>>({})

const currentQueryDef = computed(() =>
    AVAILABLE_QUERIES.find(q => q.name === selectedQuery.value)
)

function onQueryChange() {
    paramValues.value = {}
}

async function handleRun() {
    const params: Record<string, unknown> = {}
    const def = currentQueryDef.value
    if (def) {
        for (const p of def.params) {
            const raw = paramValues.value[p.name]
            if (raw !== undefined && raw !== '') {
                params[p.name] = p.type === 'number' ? Number(raw) : raw
            }
        }
    }
    await db.runQuery(selectedQuery.value, Object.keys(params).length > 0 ? params : undefined)
}
</script>

<template>
    <div class="flex min-h-0 flex-1 flex-col">
        <!-- Toolbar -->
        <div class="flex items-center gap-2 border-b border-border px-3 py-2 flex-wrap">
            <label class="text-xs text-text-dim">Query:</label>
            <select
                v-model="selectedQuery"
                class="rounded border border-border bg-bg-primary px-2 py-0.5 text-xs text-text-primary outline-none focus:border-accent"
                @change="onQueryChange"
            >
                <option v-for="q in AVAILABLE_QUERIES" :key="q.name" :value="q.name">
                    {{ q.name }}
                </option>
            </select>
            <span v-if="currentQueryDef" class="text-xs text-text-dim">— {{ currentQueryDef.description }}</span>

            <!-- Dynamic params -->
            <template v-if="currentQueryDef">
                <template v-for="p in currentQueryDef.params" :key="p.name">
                    <label class="text-xs text-text-dim ml-2">{{ p.name }}:</label>
                    <input
                        v-model="paramValues[p.name]"
                        :type="p.type === 'number' ? 'number' : 'text'"
                        :placeholder="p.description"
                        data-1p-ignore
                        class="w-28 rounded border border-border bg-bg-primary px-2 py-0.5 text-xs text-text-primary placeholder-text-dim outline-none focus:border-accent"
                    />
                </template>
            </template>

            <button
                class="rounded bg-accent px-2 py-0.5 text-xs text-white hover:bg-accent/80 transition-colors"
                @click="handleRun"
            >
                Run
            </button>
        </div>

        <!-- Loading -->
        <div v-if="db.loading" class="flex-1 flex items-center justify-center text-text-dim text-xs">
            Running query...
        </div>

        <!-- Results -->
        <div v-else-if="db.result" class="flex-1 overflow-auto">
            <div class="px-3 py-1.5 text-xs text-text-dim border-b border-border">
                {{ db.result.queryName }} — {{ db.result.rowCount }} row(s)
            </div>
            <table class="w-full text-xs">
                <thead class="sticky top-0 bg-bg-secondary">
                    <tr class="border-b border-border text-left text-text-dim">
                        <th
                            v-for="col in db.result.columns"
                            :key="col"
                            class="px-3 py-1.5"
                        >
                            {{ col }}
                        </th>
                    </tr>
                </thead>
                <tbody>
                    <tr
                        v-for="(row, rowIndex) in db.result.rows"
                        :key="rowIndex"
                        class="border-b border-border/50 text-text-primary hover:bg-bg-hover transition-colors"
                    >
                        <td
                            v-for="(cell, colIndex) in row"
                            :key="colIndex"
                            class="px-3 py-1"
                        >
                            {{ cell ?? '-' }}
                        </td>
                    </tr>
                    <tr v-if="db.result.rows.length === 0">
                        <td :colspan="db.result.columns.length" class="px-3 py-4 text-center text-text-dim">
                            No results
                        </td>
                    </tr>
                </tbody>
            </table>
        </div>

        <!-- Empty state -->
        <div v-else class="flex-1 flex items-center justify-center text-text-dim text-xs">
            Select a query and click Run
        </div>
    </div>
</template>
