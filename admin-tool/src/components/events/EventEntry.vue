<script setup lang="ts">
import type { EventEntry } from '@/types/events'
import { formatTimestamp, eventColor, eventBgColor, eventLabel } from '@/utils/formatting'

defineProps<{
    event: EventEntry
}>()
</script>

<template>
    <div class="flex items-baseline gap-1.5 py-0.5 hover:bg-bg-hover/30 px-1 rounded">
        <span class="text-text-dim shrink-0">{{ formatTimestamp(event.timestamp) }}</span>
        <span
            :class="[
                'shrink-0 rounded px-1 py-px text-[10px] font-medium',
                eventBgColor(event.category),
                eventColor(event.category),
            ]"
        >
            {{ eventLabel(event.category) }}
        </span>
        <span class="text-text-primary truncate">{{ event.summary }}</span>
    </div>
</template>
