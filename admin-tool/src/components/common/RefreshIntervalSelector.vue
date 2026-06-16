<script setup lang="ts">
defineProps<{
    currentInterval: number
}>()

const emit = defineEmits<{
    change: [interval: number]
}>()

const intervals = [
    { label: '1s', value: 1000 },
    { label: '3s', value: 3000 },
    { label: '5s', value: 5000 },
    { label: '10s', value: 10000 },
]
</script>

<template>
    <div class="flex items-center gap-1">
        <span class="text-xs text-text-secondary">Refresh:</span>
        <div class="flex gap-1">
            <button
                v-for="interval in intervals"
                :key="interval.value"
                :class="[
                    'rounded px-2 py-1 text-xs font-semibold transition-colors',
                    currentInterval === interval.value
                        ? 'bg-accent text-white'
                        : 'border border-border bg-bg-secondary text-text-secondary hover:bg-bg-hover hover:text-text-primary',
                ]"
                @click="emit('change', interval.value)"
            >
                {{ interval.label }}
            </button>
        </div>
    </div>
</template>
