<script setup lang="ts">
import type { HealthStatus } from '@/types/performance'

defineProps<{
    status: HealthStatus
}>()

const config: Record<HealthStatus, { label: string; classes: string }> = {
    good: { label: 'OK', classes: 'bg-success/20 text-success' },
    warning: { label: 'WARN', classes: 'bg-warning/20 text-warning' },
    critical: { label: 'CRIT', classes: 'bg-error/20 text-error' },
}
</script>

<template>
    <span
        :class="['inline-block rounded px-1.5 py-0.5 text-[10px] font-bold uppercase leading-none', config[status].classes]"
    >
        {{ config[status].label }}
    </span>
</template>
