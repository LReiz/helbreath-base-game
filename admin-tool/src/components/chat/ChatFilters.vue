<script setup lang="ts">
import { useChatStore } from '@/stores/chat'
import { channelLabel, channelColor, channelBgColor } from '@/utils/formatting'
import type { ChatChannel } from '@/types/protocol'

const chat = useChatStore()

const channels: ChatChannel[] = [
    'local', 'shout', 'whisper', 'guild', 'party',
    'gm', 'trade', 'global', 'emote', 'faction', 'system',
]
</script>

<template>
    <div class="border-b border-border px-3 py-2">
        <div class="flex flex-wrap items-center gap-1.5">
            <!-- Channel toggles -->
            <button
                v-for="ch in channels"
                :key="ch"
                :class="[
                    'rounded px-2 py-0.5 text-xs font-medium transition-colors',
                    chat.enabledChannels.has(ch)
                        ? `${channelBgColor(ch)} ${channelColor(ch)}`
                        : 'bg-bg-tertiary/30 text-text-dim',
                ]"
                @click="chat.toggleChannel(ch)"
            >
                {{ channelLabel(ch) }}
            </button>

            <div class="mx-1 h-4 w-px bg-border" />

            <button
                class="rounded px-1.5 py-0.5 text-xs text-text-secondary hover:bg-bg-hover"
                @click="chat.enableAllChannels()"
            >
                All
            </button>
            <button
                class="rounded px-1.5 py-0.5 text-xs text-text-secondary hover:bg-bg-hover"
                @click="chat.disableAllChannels()"
            >
                None
            </button>

            <div class="flex-1" />

            <!-- Player filter -->
            <input
                v-model="chat.playerFilter"
                type="text"
                placeholder="Player..."
                data-1p-ignore
                class="w-28 rounded border border-border bg-bg-primary px-2 py-0.5 text-xs text-text-primary placeholder-text-dim outline-none focus:border-accent"
            />

            <!-- Text search -->
            <input
                v-model="chat.searchText"
                type="text"
                placeholder="Search..."
                data-1p-ignore
                class="w-36 rounded border border-border bg-bg-primary px-2 py-0.5 text-xs text-text-primary placeholder-text-dim outline-none focus:border-accent"
            />
        </div>
    </div>
</template>
