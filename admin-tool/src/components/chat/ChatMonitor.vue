<script setup lang="ts">
import { ref, watch, nextTick } from 'vue'
import { useChatStore } from '@/stores/chat'
import ChatFilters from '@/components/chat/ChatFilters.vue'
import ChatMessage from '@/components/chat/ChatMessage.vue'

const chat = useChatStore()
const messagesEl = ref<HTMLDivElement>()
const autoScroll = ref(true)

function scrollToBottom() {
    if (messagesEl.value && autoScroll.value) {
        messagesEl.value.scrollTop = messagesEl.value.scrollHeight
    }
}

watch(() => chat.filteredMessages.length, async () => {
    await nextTick()
    scrollToBottom()
})

function handleScroll() {
    if (!messagesEl.value) return
    const { scrollTop, scrollHeight, clientHeight } = messagesEl.value
    autoScroll.value = scrollHeight - scrollTop - clientHeight < 50
}
</script>

<template>
    <div class="flex h-full flex-col p-3">
        <div class="flex h-full flex-col rounded border border-border bg-bg-secondary overflow-hidden">
            <!-- Filters bar -->
            <ChatFilters />

            <!-- Status bar -->
            <div class="flex items-center gap-2 border-b border-border px-3 py-1">
                <span class="text-xs text-text-dim">{{ chat.messageCount }} messages</span>
                <div class="flex-1" />
                <button
                    :class="[
                        'rounded px-2 py-0.5 text-xs transition-colors',
                        chat.paused
                            ? 'bg-warning/20 text-warning'
                            : 'text-text-secondary hover:bg-bg-hover',
                    ]"
                    @click="chat.togglePause()"
                >
                    {{ chat.paused ? 'Paused' : 'Pause' }}
                </button>
                <button
                    class="rounded px-2 py-0.5 text-xs text-text-secondary hover:bg-bg-hover"
                    @click="chat.clear()"
                >
                    Clear
                </button>
            </div>

            <!-- Messages -->
            <div
                ref="messagesEl"
                class="flex-1 overflow-auto p-2 font-mono text-xs"
                @scroll="handleScroll"
            >
                <div v-if="chat.filteredMessages.length === 0" class="py-8 text-center text-text-dim">
                    No messages{{ chat.paused ? ' (paused)' : '' }}
                </div>
                <ChatMessage
                    v-for="msg in chat.filteredMessages"
                    :key="msg.id"
                    :message="msg"
                />
            </div>
        </div>
    </div>
</template>
