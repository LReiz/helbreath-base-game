<script setup lang="ts">
import { ref, watch } from 'vue'

const props = defineProps<{
    record: Record<string, unknown>
    excludeFields?: string[]
}>()

const emit = defineEmits<{
    update: [record: Record<string, unknown>]
}>()

const local = ref<Record<string, unknown>>({})

watch(
    () => props.record,
    (r) => { local.value = JSON.parse(JSON.stringify(r)) },
    { immediate: true },
)

function setField(key: string, value: unknown) {
    local.value = { ...local.value, [key]: value }
    emit('update', local.value)
}

function setNestedField(key: string, updated: Record<string, unknown>) {
    setField(key, updated)
}

function setArrayRowField(key: string, rowIndex: number, rowKey: string, value: unknown) {
    const raw = local.value[key]
    if (!Array.isArray(raw)) return
    const arr = (raw as Record<string, unknown>[]).map((row, i) =>
        i === rowIndex ? { ...row, [rowKey]: value } : row,
    )
    setField(key, arr)
}

function addArrayRow(key: string) {
    const arr = local.value[key] as Record<string, unknown>[]
    if (!arr.length) return // can't infer schema from empty array
    const template = Object.fromEntries(
        Object.entries(arr[arr.length - 1]).map(([k, v]) => [
            k,
            typeof v === 'number' ? 0 : typeof v === 'boolean' ? false : '',
        ]),
    )
    setField(key, [...arr, template])
}

function removeArrayRow(key: string, rowIndex: number) {
    const arr = [...(local.value[key] as Record<string, unknown>[])]
    arr.splice(rowIndex, 1)
    setField(key, arr)
}

function isObjectArray(value: unknown): value is Record<string, unknown>[] {
    // Match both non-empty object arrays (can render table + add) and empty arrays (show disabled add)
    return Array.isArray(value) && (value.length === 0 || (typeof value[0] === 'object' && value[0] !== null))
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
    return typeof value === 'object' && value !== null && !Array.isArray(value)
}
</script>

<template>
    <div class="space-y-3 p-3">
        <template v-for="(value, key) in local" :key="key">
        <template v-if="!excludeFields?.includes(String(key))">
            <!-- Boolean -->
            <div v-if="typeof value === 'boolean'" class="flex items-center gap-2">
                <label class="w-36 shrink-0 text-xs text-text-secondary font-mono">{{ key }}</label>
                <input
                    type="checkbox"
                    :checked="value"
                    class="cursor-pointer accent-accent"
                    @change="setField(String(key), ($event.target as HTMLInputElement).checked)"
                />
            </div>

            <!-- Number -->
            <div v-else-if="typeof value === 'number'" class="flex items-center gap-2">
                <label class="w-36 shrink-0 text-xs text-text-secondary font-mono">{{ key }}</label>
                <input
                    type="number"
                    :value="value"
                    class="w-28 rounded border border-border bg-bg-primary px-2 py-0.5 text-xs text-text-primary outline-none focus:border-accent"
                    @change="setField(String(key), Number(($event.target as HTMLInputElement).value))"
                />
            </div>

            <!-- String -->
            <div v-else-if="typeof value === 'string'" class="flex items-center gap-2">
                <label class="w-36 shrink-0 text-xs text-text-secondary font-mono">{{ key }}</label>
                <input
                    type="text"
                    :value="value"
                    class="flex-1 rounded border border-border bg-bg-primary px-2 py-0.5 text-xs text-text-primary outline-none focus:border-accent"
                    @change="setField(String(key), ($event.target as HTMLInputElement).value)"
                />
            </div>

            <!-- Array of objects (e.g. ingredients, drops) -->
            <div v-else-if="isObjectArray(value)" class="space-y-1">
                <div class="flex items-center gap-2">
                    <span class="text-xs text-text-secondary font-mono font-bold">{{ key }}</span>
                    <button
                        :class="[
                            'rounded px-1.5 py-0.5 text-xs transition-colors',
                            value.length
                                ? 'bg-bg-hover text-text-secondary hover:bg-accent hover:text-white'
                                : 'bg-bg-hover text-text-dim cursor-not-allowed opacity-50',
                        ]"
                        :disabled="!value.length"
                        :title="!value.length ? 'Cannot add rows: no schema template available' : undefined"
                        @click="addArrayRow(String(key))"
                    >
                        + add
                    </button>
                </div>
                <div class="overflow-auto rounded border border-border">
                    <table class="text-xs w-full">
                        <thead>
                            <tr class="border-b border-border bg-bg-secondary">
                                <th
                                    v-for="col in Object.keys(value[0])"
                                    :key="col"
                                    class="px-2 py-1 text-left text-text-dim font-mono font-normal"
                                >
                                    {{ col }}
                                </th>
                                <th class="px-2 py-1 w-8" />
                            </tr>
                        </thead>
                        <tbody>
                            <tr
                                v-for="(row, rowIndex) in value"
                                :key="rowIndex"
                                class="border-b border-border/50"
                            >
                                <td v-for="col in Object.keys(value[0])" :key="col" class="px-1 py-0.5">
                                    <input
                                        v-if="typeof (row as Record<string, unknown>)[col] === 'boolean'"
                                        type="checkbox"
                                        :checked="(row as Record<string, unknown>)[col] as boolean"
                                        class="cursor-pointer accent-accent"
                                        @change="setArrayRowField(String(key), rowIndex, col, ($event.target as HTMLInputElement).checked)"
                                    />
                                    <input
                                        v-else
                                        :type="typeof (row as Record<string, unknown>)[col] === 'number' ? 'number' : 'text'"
                                        :value="(row as Record<string, unknown>)[col]"
                                        class="w-full rounded border border-transparent bg-transparent px-1 py-0.5 text-xs text-text-primary outline-none focus:border-accent focus:bg-bg-primary"
                                        @change="setArrayRowField(String(key), rowIndex, col, typeof (row as Record<string, unknown>)[col] === 'number' ? Number(($event.target as HTMLInputElement).value) : ($event.target as HTMLInputElement).value)"
                                    />
                                </td>
                                <td class="px-1 py-0.5 text-center">
                                    <button
                                        class="text-text-dim hover:text-red-400 text-xs transition-colors"
                                        @click="removeArrayRow(String(key), rowIndex)"
                                    >
                                        ×
                                    </button>
                                </td>
                            </tr>
                        </tbody>
                    </table>
                </div>
            </div>

            <!-- Nested plain object (e.g. effect1: { dice, sides, bonus }) -->
            <div v-else-if="isPlainObject(value)" class="space-y-1 rounded border border-border/50 p-2">
                <div class="text-xs text-text-secondary font-mono font-bold mb-1">{{ key }}</div>
                <div
                    v-for="(nestedVal, nestedKey) in (value as Record<string, unknown>)"
                    :key="nestedKey"
                    class="flex items-center gap-2"
                >
                    <label class="w-28 shrink-0 text-xs text-text-dim font-mono">{{ nestedKey }}</label>
                    <input
                        v-if="typeof nestedVal === 'boolean'"
                        type="checkbox"
                        :checked="nestedVal"
                        class="cursor-pointer accent-accent"
                        @change="setNestedField(String(key), {
                            ...(value as Record<string, unknown>),
                            [nestedKey]: ($event.target as HTMLInputElement).checked
                        })"
                    />
                    <input
                        v-else
                        :type="typeof nestedVal === 'number' ? 'number' : 'text'"
                        :value="nestedVal"
                        class="w-28 rounded border border-border bg-bg-primary px-2 py-0.5 text-xs text-text-primary outline-none focus:border-accent"
                        @change="setNestedField(String(key), {
                            ...(value as Record<string, unknown>),
                            [nestedKey]: typeof nestedVal === 'number'
                                ? Number(($event.target as HTMLInputElement).value)
                                : ($event.target as HTMLInputElement).value
                        })"
                    />
                </div>
            </div>
        </template>
        </template>
    </div>
</template>
