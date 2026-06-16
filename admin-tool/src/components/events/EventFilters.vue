<script setup lang="ts">
import { useEventsStore } from '@/stores/events'
import { eventLabel, eventColor, eventBgColor } from '@/utils/formatting'
import { ALL_EVENT_CATEGORIES } from '@/types/events'

const events = useEventsStore()
</script>

<template>
    <div class="border-b border-border px-3 py-2">
        <div class="flex flex-wrap items-center gap-1.5">
            <button
                v-for="cat in ALL_EVENT_CATEGORIES"
                :key="cat"
                :class="[
                    'rounded px-2 py-0.5 text-xs font-medium transition-colors',
                    events.enabledCategories.has(cat)
                        ? `${eventBgColor(cat)} ${eventColor(cat)}`
                        : 'bg-bg-tertiary/30 text-text-dim',
                ]"
                @click="events.toggleCategory(cat)"
            >
                {{ eventLabel(cat) }}
                <span class="ml-0.5 opacity-60">{{ events.categoryCounts[cat] }}</span>
            </button>

            <div class="mx-1 h-4 w-px bg-border" />

            <button
                class="rounded px-1.5 py-0.5 text-xs text-text-secondary hover:bg-bg-hover"
                @click="events.enableAllCategories()"
            >
                All
            </button>
            <button
                class="rounded px-1.5 py-0.5 text-xs text-text-secondary hover:bg-bg-hover"
                @click="events.disableAllCategories()"
            >
                None
            </button>

            <div class="flex-1" />

            <input
                v-model="events.searchText"
                type="text"
                placeholder="Search..."
                data-1p-ignore
                class="w-36 rounded border border-border bg-bg-primary px-2 py-0.5 text-xs text-text-primary placeholder-text-dim outline-none focus:border-accent"
            />
        </div>
    </div>
</template>
