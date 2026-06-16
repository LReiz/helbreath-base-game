<script setup lang="ts">
import { computed } from 'vue'

const props = withDefaults(defineProps<{
    values: number[]
    color?: string
    opacity?: number
    maxPoints?: number
}>(), {
    color: '#94a3b8',
    opacity: 0.3,
    maxPoints: 120,
})

const pathData = computed(() => {
    const len = props.values.length
    if (len < 2) return { line: '', fill: '' }

    const min = Math.min(...props.values)
    const max = Math.max(...props.values)
    const range = max - min

    // If all values identical, draw a flat line at midpoint
    if (range === 0) {
        const step = 100 / (props.maxPoints - 1)
        const startX = 100 - (len - 1) * step
        const line = `M ${startX} 50 L 100 50`
        const fill = `${line} L 100 100 L ${startX} 100 Z`
        return { line, fill }
    }

    const padding = range * 0.1
    const yMin = min - padding
    const yRange = max + padding - yMin

    // Anchor to right edge: newest point at x=100, each point spaced
    // by (100 / (maxPoints - 1)) going left. When buffer is full,
    // the line spans the entire width.
    const step = 100 / (props.maxPoints - 1)

    const points: string[] = []
    for (let i = 0; i < len; i++) {
        const x = 100 - (len - 1 - i) * step
        const y = ((max + padding - props.values[i]) / yRange) * 100
        points.push(`${x.toFixed(2)} ${y.toFixed(2)}`)
    }

    const line = `M ${points[0]} L ${points.slice(1).join(' L ')}`
    // Close path down to bottom-right, across to bottom-left of line, for fill area
    const fill = `${line} L ${points[len - 1].split(' ')[0]} 100 L ${points[0].split(' ')[0]} 100 Z`
    return { line, fill }
})
</script>

<template>
    <svg
        v-if="values.length >= 2"
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        class="absolute inset-0 h-full w-full pointer-events-none"
    >
        <path
            :d="pathData.fill"
            :fill="color"
            :opacity="opacity * 0.3"
            stroke="none"
            style="transition: d 0.5s ease-out"
        />
        <path
            :d="pathData.line"
            :stroke="color"
            stroke-width="1.5"
            fill="none"
            :opacity="opacity"
            vector-effect="non-scaling-stroke"
            style="transition: d 0.5s ease-out"
        />
    </svg>
</template>
