<script setup lang="ts">
import type { ChatEntry } from '@/stores/chat'
import { formatTimestamp, channelColor, channelBgColor, channelLabel } from '@/utils/formatting'

defineProps<{
    message: ChatEntry
}>()
</script>

<template>
    <div class="flex items-baseline gap-1.5 py-0.5 hover:bg-bg-hover/30 px-1 rounded">
        <span class="text-text-dim shrink-0">{{ formatTimestamp(message.timestamp) }}</span>
        <span
            :class="[
                'shrink-0 rounded px-1 py-px text-[10px] font-medium',
                channelBgColor(message.channel),
                channelColor(message.channel),
            ]"
        >
            {{ channelLabel(message.channel) }}
        </span>
        <span
            :class="[
                'font-medium',
                message.channel === 'gm' ? 'text-chat-gm' : 'text-text-primary',
            ]"
        >{{ message.sender }}:</span>
        <span
            :class="[
                message.channel === 'emote' ? 'italic text-chat-emote' : '',
                message.channel === 'gm' ? 'text-chat-gm' : 'text-text-primary',
            ]"
        >{{ message.content }}</span>
    </div>
</template>
