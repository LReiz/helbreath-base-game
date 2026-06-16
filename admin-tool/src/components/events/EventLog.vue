<script setup lang="ts">
import { ref, watch, nextTick } from 'vue'
import { useEventsStore } from '@/stores/events'
import EventFilters from '@/components/events/EventFilters.vue'
import EventEntry from '@/components/events/EventEntry.vue'

const events = useEventsStore()
const listEl = ref<HTMLDivElement>()
const autoScroll = ref(true)

function scrollToBottom() {
    if (listEl.value && autoScroll.value) {
        listEl.value.scrollTop = listEl.value.scrollHeight
    }
}

watch(() => events.filteredEvents.length, async () => {
    await nextTick()
    scrollToBottom()
})

function handleScroll() {
    if (!listEl.value) return
    const { scrollTop, scrollHeight, clientHeight } = listEl.value
    autoScroll.value = scrollHeight - scrollTop - clientHeight < 50
}
</script>

<template>
    <div class="flex h-full flex-col p-3">
        <div class="flex h-full flex-col rounded border border-border bg-bg-secondary overflow-hidden">
            <EventFilters />

            <div class="flex items-center gap-2 border-b border-border px-3 py-1">
                <span class="text-xs text-text-dim">{{ events.eventCount }} events</span>
                <div class="flex-1" />
                <button
                    :class="[
                        'rounded px-2 py-0.5 text-xs transition-colors',
                        events.paused
                            ? 'bg-warning/20 text-warning'
                            : 'text-text-secondary hover:bg-bg-hover',
                    ]"
                    @click="events.togglePause()"
                >
                    {{ events.paused ? 'Paused' : 'Pause' }}
                </button>
                <button
                    class="rounded px-2 py-0.5 text-xs text-text-secondary hover:bg-bg-hover"
                    @click="events.clear()"
                >
                    Clear
                </button>
            </div>

            <div
                ref="listEl"
                class="flex-1 overflow-auto p-2 font-mono text-xs"
                @scroll="handleScroll"
            >
                <div v-if="events.filteredEvents.length === 0" class="py-8 text-center text-text-dim">
                    No events{{ events.paused ? ' (paused)' : '' }}
                </div>
                <EventEntry
                    v-for="evt in events.filteredEvents"
                    :key="evt.id"
                    :event="evt"
                />
            </div>
        </div>
    </div>
</template>
