<script setup lang="ts">
import { computed } from 'vue'
import type { TimingMetric, HealthStatus } from '@/types/performance'
import { formatMilliseconds, importanceLabel } from '@/utils/formatting'
import { usePerformanceStore } from '@/stores/performance'
import Sparkline from './Sparkline.vue'

const props = defineProps<{
    metric: TimingMetric
    health?: HealthStatus
}>()

const perf = usePerformanceStore()

const historyValues = computed(() => perf.getTimingHistory(props.metric.name))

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

function formatName(name: string): string {
    return name
        .replace(/^tick_subsystem_/, '')
        .replace(/_/g, ' ')
        .replace(/\b\w/g, c => c.toUpperCase())
}
</script>

<template>
    <div :class="['relative overflow-hidden rounded border bg-bg-secondary px-2 py-1.5', borderClass]">
        <Sparkline v-if="historyValues.length >= 2" :values="historyValues" :color="sparklineColor" />
        <div class="relative z-1 flex justify-between gap-2">
            <div class="min-w-0">
                <div class="text-[10px] font-semibold text-text-dim uppercase">
                    {{ importanceLabel(metric.importance) }}
                </div>
                <div class="text-xs text-text-secondary truncate">{{ formatName(metric.name) }}</div>
                <div class="mt-0.5 text-lg font-bold text-text-primary leading-tight">
                    {{ formatMilliseconds(metric.avgMs) }}
                </div>
                <div class="mt-0.5 text-[10px] text-text-secondary">{{ metric.samples }} samples</div>
            </div>
            <div class="flex flex-col items-end gap-0.5 text-[10px] pt-3 shrink-0">
                <div>
                    <span class="text-text-secondary">min </span>
                    <span class="text-text-primary/70">{{ formatMilliseconds(metric.minMs) }}</span>
                </div>
                <div>
                    <span class="text-text-secondary">max </span>
                    <span class="text-text-primary/70">{{ formatMilliseconds(metric.maxMs) }}</span>
                </div>
                <div>
                    <span class="text-text-secondary">p99 </span>
                    <span class="text-text-primary/70">{{ formatMilliseconds(metric.p99Ms) }}</span>
                </div>
            </div>
        </div>
    </div>
</template>
