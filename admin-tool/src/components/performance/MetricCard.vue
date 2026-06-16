<script setup lang="ts">
import { computed } from 'vue'
import type { HealthStatus } from '@/types/performance'
import { importanceLabel } from '@/utils/formatting'
import { usePerformanceStore } from '@/stores/performance'
import Sparkline from './Sparkline.vue'

const props = defineProps<{
    label: string
    value: string
    subtext?: string
    health?: HealthStatus
    importance?: number
    sparklineMetricName?: string
    sparklineMetricType?: 'timing' | 'counter' | 'gauge'
}>()

const perf = usePerformanceStore()

const historyValues = computed(() => {
    if (!props.sparklineMetricName || !props.sparklineMetricType) return []
    if (props.sparklineMetricType === 'timing') {
        return perf.getTimingHistory(props.sparklineMetricName)
    }
    if (props.sparklineMetricType === 'counter') {
        return perf.getCounterHistory(props.sparklineMetricName)
    }
    return perf.getGaugeHistory(props.sparklineMetricName)
})

const sparklineColor = computed(() => {
    if (!props.health) return '#94a3b8'
    if (props.health === 'critical') return '#ef4444'
    if (props.health === 'warning') return '#f59e0b'
    return '#4ade80'
})

const borderClass = computed(() => {
    if (!props.health || props.health === 'good') return 'border-success/40'
    if (props.health === 'warning') return 'border-warning/60'
    return 'border-error/60'
})
</script>

<template>
    <div :class="['relative overflow-hidden rounded border bg-bg-secondary px-2 py-1.5', borderClass]">
        <Sparkline v-if="historyValues.length >= 2" :values="historyValues" :color="sparklineColor" />
        <div class="relative z-1">
            <div class="text-[10px] font-semibold text-text-dim uppercase">
                {{ importance !== undefined ? importanceLabel(importance) : '' }}
            </div>
            <div class="text-xs text-text-secondary">{{ label }}</div>
            <div class="mt-0.5 text-lg font-bold text-text-primary leading-tight">{{ value }}</div>
            <div v-if="subtext" class="mt-0.5 text-[11px] text-text-secondary">{{ subtext }}</div>
        </div>
    </div>
</template>
