import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import type { EventCategory, EventEntry } from '@/types/events'
import { ALL_EVENT_CATEGORIES } from '@/types/events'

export const useEventsStore = defineStore('events', () => {
    const events = ref<EventEntry[]>([])
    const maxEvents = 1000
    const enabledCategories = ref<Set<EventCategory>>(new Set(ALL_EVENT_CATEGORIES))
    const searchText = ref('')
    const paused = ref(false)

    let nextId = 0

    const filteredEvents = computed(() => {
        let filtered = events.value

        filtered = filtered.filter(e => enabledCategories.value.has(e.category))

        if (searchText.value) {
            const st = searchText.value.toLowerCase()
            filtered = filtered.filter(e => e.summary.toLowerCase().includes(st))
        }

        return filtered
    })

    const eventCount = computed(() => events.value.length)

    const categoryCounts = computed(() => {
        const counts: Record<EventCategory, number> = {
            player_connect: 0,
            player_disconnect: 0,
            chat: 0,
            admin_action: 0,
            error: 0,
            system: 0,
        }
        for (const e of events.value) {
            counts[e.category]++
        }
        return counts
    })

    function addEvent(category: EventCategory, summary: string, details?: Record<string, unknown>): void {
        if (paused.value) return

        events.value.push({
            id: nextId++,
            category,
            timestamp: new Date(),
            summary,
            details,
        })

        if (events.value.length > maxEvents) {
            events.value = events.value.slice(-maxEvents)
        }
    }

    function logPlayerConnect(name: string, level?: number, map?: string): void {
        const parts = [name]
        if (level != null) parts.push(`Lv.${level}`)
        if (map) parts.push(`on ${map}`)
        addEvent('player_connect', parts.join(' '), { name, level, map })
    }

    function logPlayerDisconnect(name: string): void {
        addEvent('player_disconnect', name, { name })
    }

    function logChat(channel: string, sender: string, content: string): void {
        addEvent('chat', `[${channel}] ${sender}: ${content}`, { channel, sender, content })
    }

    function logAdminAction(command: string, target: string | undefined, success: boolean, response: string): void {
        const prefix = success ? '' : '[FAILED] '
        const targetStr = target ? ` ${target}` : ''
        addEvent('admin_action', `${prefix}${command}${targetStr}: ${response}`, { command, target, success, response })
    }

    function logError(errorCode: string, message: string): void {
        addEvent('error', `[${errorCode}] ${message}`, { errorCode, message })
    }

    function logSystem(message: string): void {
        addEvent('system', message)
    }

    function toggleCategory(category: EventCategory): void {
        if (enabledCategories.value.has(category)) {
            enabledCategories.value.delete(category)
        } else {
            enabledCategories.value.add(category)
        }
    }

    function enableAllCategories(): void {
        enabledCategories.value = new Set(ALL_EVENT_CATEGORIES)
    }

    function disableAllCategories(): void {
        enabledCategories.value.clear()
    }

    function clear(): void {
        events.value = []
    }

    function togglePause(): void {
        paused.value = !paused.value
    }

    return {
        events,
        enabledCategories,
        searchText,
        paused,
        filteredEvents,
        eventCount,
        categoryCounts,
        addEvent,
        logPlayerConnect,
        logPlayerDisconnect,
        logChat,
        logAdminAction,
        logError,
        logSystem,
        toggleCategory,
        enableAllCategories,
        disableAllCategories,
        clear,
        togglePause,
    }
})
