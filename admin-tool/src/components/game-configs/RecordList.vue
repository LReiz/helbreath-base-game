<script setup lang="ts">
import { ref, computed } from 'vue'

const props = defineProps<{
    records: Record<string, unknown>[]
    selectedIndex: number | null
}>()

const emit = defineEmits<{
    select: [index: number]
}>()

const search = ref('')

function getLabel(record: Record<string, unknown>): string {
    const name = record.name ?? record.result
    const id = record.id ?? record.type_id
    if (name && id !== undefined) return `${id} — ${name}`
    if (name) return String(name)
    if (id !== undefined) return `#${id}`
    const first = Object.values(record)[0]
    return first !== undefined ? String(first) : '(unnamed)'
}

const filtered = computed(() => {
    const q = search.value.toLowerCase()
    if (!q) return props.records.map((r, i) => ({ record: r, index: i }))
    return props.records
        .map((r, i) => ({ record: r, index: i }))
        .filter(({ record }) => getLabel(record).toLowerCase().includes(q))
})
</script>

<template>
    <div class="flex flex-col">
        <div class="px-2 py-1.5 border-b border-border">
            <input
                v-model="search"
                type="text"
                placeholder="Search..."
                data-1p-ignore
                class="w-full rounded border border-border bg-bg-primary px-2 py-0.5 text-xs text-text-primary placeholder-text-dim outline-none focus:border-accent"
            />
        </div>
        <div class="flex-1 overflow-auto">
            <button
                v-for="{ record, index } in filtered"
                :key="index"
                :class="[
                    'w-full text-left px-3 py-1 text-xs border-b border-border/30 transition-colors truncate',
                    selectedIndex === index
                        ? 'bg-accent text-white'
                        : 'text-text-primary hover:bg-bg-hover',
                ]"
                @click="emit('select', index)"
            >
                {{ getLabel(record) }}
            </button>
            <div v-if="filtered.length === 0" class="px-3 py-4 text-xs text-text-dim text-center">
                No results
            </div>
        </div>
        <div class="px-2 py-1 border-t border-border text-xs text-text-dim shrink-0">
            {{ filtered.length }} / {{ records.length }}
        </div>
    </div>
</template>
