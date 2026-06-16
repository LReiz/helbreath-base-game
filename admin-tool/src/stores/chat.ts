import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import type { ChatChannel, AdminChatLogData } from '@/types/protocol'

export interface ChatEntry {
    id: number
    channel: ChatChannel
    sender: string
    content: string
    timestamp: Date
}

const ALL_CHANNELS: ChatChannel[] = [
    'local', 'shout', 'whisper', 'guild', 'party',
    'gm', 'trade', 'global', 'emote', 'faction', 'system',
]

export const useChatStore = defineStore('chat', () => {
    const messages = ref<ChatEntry[]>([])
    const maxMessages = 5000
    const enabledChannels = ref<Set<ChatChannel>>(new Set(ALL_CHANNELS))
    const playerFilter = ref('')
    const searchText = ref('')
    const paused = ref(false)

    let nextId = 0

    const filteredMessages = computed(() => {
        let filtered = messages.value

        // Channel filter
        filtered = filtered.filter(m => enabledChannels.value.has(m.channel))

        // Player filter
        if (playerFilter.value) {
            const pf = playerFilter.value.toLowerCase()
            filtered = filtered.filter(m => m.sender.toLowerCase().includes(pf))
        }

        // Text search
        if (searchText.value) {
            const st = searchText.value.toLowerCase()
            filtered = filtered.filter(m => m.content.toLowerCase().includes(st))
        }

        return filtered
    })

    const messageCount = computed(() => messages.value.length)

    function addMessage(data: AdminChatLogData): void {
        if (paused.value) return

        const entry: ChatEntry = {
            id: nextId++,
            channel: data.channel,
            sender: data.sender,
            content: data.content,
            timestamp: new Date(),
        }

        messages.value.push(entry)

        // Trim to max
        if (messages.value.length > maxMessages) {
            messages.value = messages.value.slice(-maxMessages)
        }
    }

    function toggleChannel(channel: ChatChannel): void {
        if (enabledChannels.value.has(channel)) {
            enabledChannels.value.delete(channel)
        } else {
            enabledChannels.value.add(channel)
        }
    }

    function enableAllChannels(): void {
        enabledChannels.value = new Set(ALL_CHANNELS)
    }

    function disableAllChannels(): void {
        enabledChannels.value.clear()
    }

    function clear(): void {
        messages.value = []
    }

    function togglePause(): void {
        paused.value = !paused.value
    }

    return {
        messages,
        enabledChannels,
        playerFilter,
        searchText,
        paused,
        filteredMessages,
        messageCount,
        addMessage,
        toggleChannel,
        enableAllChannels,
        disableAllChannels,
        clear,
        togglePause,
    }
})
