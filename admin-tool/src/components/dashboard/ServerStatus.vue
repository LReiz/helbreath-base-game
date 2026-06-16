<script setup lang="ts">
import { ref } from 'vue'
import { useServerStore } from '@/stores/server'
import { usePlayersStore } from '@/stores/players'
import { useConnectionStore } from '@/stores/connection'
import { formatDuration, formatGameClock } from '@/utils/formatting'

const server = useServerStore()
const players = usePlayersStore()
const connection = useConnectionStore()
const showLobby = ref(false)
const announcementText = ref('')
const announcementSending = ref(false)

interface StatCard {
    label: string
    value: () => string
}

const cards: StatCard[] = [
    { label: 'Players', value: () => String(server.stats?.playerCount ?? '-') },
    { label: 'NPCs', value: () => String(server.stats?.npcCount ?? '-') },
    { label: 'Maps', value: () => String(server.stats?.mapCount ?? '-') },
    { label: 'Guilds', value: () => String(server.stats?.guildCount ?? '-') },
    { label: 'Uptime', value: () => server.stats ? formatDuration(server.stats.uptimeSeconds) : '-' },
    { label: 'Game Clock', value: () => server.stats ? formatGameClock(server.stats.gameHour, server.stats.gameMinute, server.stats.isDay) : '-' },
    { label: 'Latency', value: () => `${connection.latency}ms` },
]

function warLabel(): string {
    if (!server.warStatus) return '-'
    if (server.warStatus.wars.length === 0) return 'Peace'
    const w = server.warStatus.wars[0]
    return `${w.type} (A:${w.aresdenScore.totalScore} E:${w.elvineScore.totalScore})`
}

async function sendAnnouncement() {
    const text = announcementText.value.trim()
    if (!text) return
    announcementSending.value = true
    try {
        await server.sendAnnouncement(text)
        announcementText.value = ''
    } catch {
        // ignore
    } finally {
        announcementSending.value = false
    }
}
</script>

<template>
    <div class="space-y-2">
        <div class="grid grid-cols-3 gap-2 lg:grid-cols-9">
            <div
                v-for="card in cards"
                :key="card.label"
                class="rounded border border-border bg-bg-secondary px-3 py-2"
            >
                <div class="text-xs text-text-dim">{{ card.label }}</div>
                <div class="font-mono text-sm font-bold text-text-primary">{{ card.value() }}</div>
            </div>

            <!-- War card -->
            <div class="rounded border border-border bg-bg-secondary px-3 py-2">
                <div class="text-xs text-text-dim">War</div>
                <div class="font-mono text-sm font-bold" :class="server.warStatus?.wars?.length ? 'text-error' : 'text-text-primary'">{{ warLabel() }}</div>
            </div>

            <!-- Lobby card with expandable account list -->
            <div
                class="relative rounded border border-border bg-bg-secondary px-3 py-2 cursor-pointer select-none"
                @click="showLobby = !showLobby"
            >
                <div class="text-xs text-text-dim">Lobby</div>
                <div class="font-mono text-sm font-bold text-text-primary">{{ players.lobbyCount }}</div>

                <div
                    v-if="showLobby && players.lobbyAccounts.length > 0"
                    class="absolute right-0 top-full z-10 mt-1 min-w-48 rounded border border-border bg-bg-secondary p-2 shadow-lg"
                >
                    <div
                        v-for="acct in players.lobbyAccounts"
                        :key="acct.account"
                        class="flex items-center justify-between gap-4 py-0.5 text-xs"
                    >
                        <span class="text-text-primary">{{ acct.account }}</span>
                        <span class="font-mono text-text-dim">{{ acct.ip }}</span>
                    </div>
                </div>
            </div>
        </div>

        <!-- Announcement row -->
        <div class="flex items-center gap-2">
            <input
                v-model="announcementText"
                type="text"
                placeholder="Server announcement..."
                data-1p-ignore
                class="flex-1 rounded border border-border bg-bg-secondary px-3 py-1.5 text-xs text-text-primary placeholder-text-dim outline-none focus:border-accent"
                @keydown.enter="sendAnnouncement"
            />
            <button
                class="rounded bg-accent/20 px-3 py-1.5 text-xs text-accent hover:bg-accent/30 transition-colors disabled:opacity-50"
                :disabled="announcementSending || !announcementText.trim()"
                @click="sendAnnouncement"
            >
                Send
            </button>
        </div>
    </div>
</template>
