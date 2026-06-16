<script setup lang="ts">
import { ref, watch } from 'vue'
import { usePlayersStore } from '@/stores/players'
import { useConnectionStore } from '@/stores/connection'
import { makeAdminSearchPlayers } from '@/protocol/messages'
import { inferBuild, nationName, genderName } from '@/types/player'
import type { SearchPlayerResult } from '@/types/admin'

const players = usePlayersStore()
const connection = useConnectionStore()

const searchQuery = ref('')
const searchResults = ref<SearchPlayerResult[]>([])
const searching = ref(false)
const activeDetailTab = ref<'overview' | 'skills' | 'spells' | 'quests' | 'inventory' | 'effects'>('overview')

async function doSearch() {
    if (!searchQuery.value.trim()) {
        searchResults.value = []
        return
    }
    searching.value = true
    try {
        const msg = makeAdminSearchPlayers(searchQuery.value.trim())
        const resp = await connection.sendRequest(msg.type, msg.data)
        const data = resp.data as { players?: SearchPlayerResult[] }
        searchResults.value = data.players ?? []
    } catch {
        searchResults.value = []
    } finally {
        searching.value = false
    }
}

async function selectPlayer(name: string) {
    await players.inspectPlayer(name)
    activeDetailTab.value = 'overview'
}

function closeDetail() {
    players.clearSelection()
}

watch(activeDetailTab, async (tab) => {
    const name = players.selectedPlayerName
    if (!name) return
    if (tab === 'inventory') {
        await players.fetchInventory(name)
    } else if (tab === 'quests') {
        await players.fetchQuests(name)
    }
})

async function handleKick(name: string) {
    await players.kickPlayer(name)
    players.clearSelection()
}

async function handleBan(name: string) {
    await players.banPlayer(name)
    players.clearSelection()
}

async function handleHeal(name: string) {
    await players.modifyPlayer(name, { heal: true })
    await players.inspectPlayer(name)
}

async function handleRemoveEffect(name: string, mode: string, effectId?: number) {
    await players.removeEffects(name, mode, undefined, effectId)
    await players.inspectPlayer(name)
}

function formatDuration(seconds: number): string {
    if (seconds < 60) return `${seconds}s`
    if (seconds < 3600) return `${Math.floor(seconds / 60)}m ${seconds % 60}s`
    return `${Math.floor(seconds / 3600)}h ${Math.floor((seconds % 3600) / 60)}m`
}
</script>

<template>
    <div class="flex h-full">
        <!-- Left: search + list -->
        <div class="flex w-80 flex-col border-r border-border">
            <!-- Search -->
            <div class="border-b border-border p-3">
                <form class="flex gap-2" @submit.prevent="doSearch">
                    <input
                        v-model="searchQuery"
                        type="text"
                        placeholder="Search players..."
                        data-1p-ignore
                        class="flex-1 rounded border border-border bg-bg-primary px-2 py-1 text-xs text-text-primary placeholder-text-dim outline-none focus:border-accent"
                    />
                    <button
                        type="submit"
                        class="rounded bg-accent px-3 py-1 text-xs font-bold text-white hover:bg-accent/80 transition-colors"
                    >
                        Search
                    </button>
                </form>
            </div>

            <!-- Results -->
            <div v-if="searching" class="flex-1 flex items-center justify-center text-text-dim text-xs">
                Searching...
            </div>
            <div v-else class="flex-1 overflow-auto">
                <div
                    v-for="p in searchResults"
                    :key="p.id"
                    :class="[
                        'cursor-pointer border-b border-border/50 px-3 py-2 text-xs transition-colors',
                        players.selectedPlayerName === p.name
                            ? 'bg-accent/20 text-text-primary'
                            : 'text-text-primary hover:bg-bg-hover',
                    ]"
                    @click="selectPlayer(p.name)"
                >
                    <div class="font-bold">{{ p.name }}</div>
                    <div class="text-text-secondary">
                        Lv.{{ p.level }} {{ nationName(p.faction) }} {{ p.map }}
                        <span v-if="p.guild" class="text-text-dim">[{{ p.guild }}]</span>
                    </div>
                </div>
                <div v-if="searchResults.length === 0 && searchQuery" class="px-3 py-4 text-center text-text-dim text-xs">
                    {{ searching ? '' : 'No results' }}
                </div>
                <div v-if="!searchQuery" class="px-3 py-4 text-center text-text-dim text-xs">
                    Search for a player by name
                </div>
            </div>
        </div>

        <!-- Right: detail panel -->
        <div v-if="players.selectedPlayerDetail" class="flex flex-1 flex-col overflow-hidden">
            <!-- Header -->
            <div class="flex items-center gap-3 border-b border-border px-4 py-3">
                <div class="flex-1">
                    <h2 class="text-sm font-bold text-text-primary">
                        {{ players.selectedPlayerDetail.name }}
                        <span class="ml-2 text-xs font-normal text-text-secondary">
                            Lv.{{ players.selectedPlayerDetail.level }}
                            {{ inferBuild(players.selectedPlayerDetail.stats) }}
                        </span>
                        <span v-if="players.selectedPlayerDetail.isInCombat" class="ml-2 text-xs text-error">IN COMBAT</span>
                    </h2>
                </div>
                <button
                    class="rounded bg-warning/20 px-2 py-1 text-xs text-warning hover:bg-warning/30 transition-colors"
                    @click="handleHeal(players.selectedPlayerDetail.name)"
                >
                    Heal
                </button>
                <button
                    class="rounded bg-error/20 px-2 py-1 text-xs text-error hover:bg-error/30 transition-colors"
                    @click="handleKick(players.selectedPlayerDetail.name)"
                >
                    Kick
                </button>
                <button
                    class="rounded bg-error/20 px-2 py-1 text-xs text-error hover:bg-error/30 transition-colors"
                    @click="handleBan(players.selectedPlayerDetail.name)"
                >
                    Ban
                </button>
                <button
                    class="text-text-dim hover:text-text-primary text-xs"
                    @click="closeDetail"
                >
                    Close
                </button>
            </div>

            <!-- Sub-tabs -->
            <div class="flex items-center gap-1 border-b border-border px-3 py-2">
                <button
                    v-for="tab in (['overview', 'skills', 'spells', 'quests', 'inventory', 'effects'] as const)"
                    :key="tab"
                    :class="[
                        'rounded px-3 py-1 text-xs font-bold transition-colors capitalize',
                        activeDetailTab === tab ? 'bg-accent text-white' : 'text-text-secondary hover:bg-bg-hover',
                    ]"
                    @click="activeDetailTab = tab"
                >
                    {{ tab }}
                </button>
            </div>

            <!-- Detail content -->
            <div class="flex-1 overflow-auto p-4">
                <!-- Overview -->
                <div v-if="activeDetailTab === 'overview'" class="grid grid-cols-2 gap-4 text-xs">
                    <div class="space-y-2">
                        <div><span class="text-text-dim">Nation:</span> {{ nationName(players.selectedPlayerDetail.faction) }}</div>
                        <div><span class="text-text-dim">Gender:</span> {{ genderName(players.selectedPlayerDetail.gender) }}</div>
                        <div><span class="text-text-dim">Map:</span> {{ players.selectedPlayerDetail.map }} ({{ players.selectedPlayerDetail.x }}, {{ players.selectedPlayerDetail.y }})</div>
                        <div><span class="text-text-dim">Guild:</span> {{ players.selectedPlayerDetail.guild ?? 'None' }}</div>
                        <div><span class="text-text-dim">Admin Level:</span> {{ players.selectedPlayerDetail.adminLevel }}</div>
                    </div>
                    <div class="space-y-2">
                        <div><span class="text-text-dim">HP:</span> {{ players.selectedPlayerDetail.hp }}/{{ players.selectedPlayerDetail.hpMax }}</div>
                        <div><span class="text-text-dim">MP:</span> {{ players.selectedPlayerDetail.mp }}/{{ players.selectedPlayerDetail.mpMax }}</div>
                        <div><span class="text-text-dim">SP:</span> {{ players.selectedPlayerDetail.sp }}/{{ players.selectedPlayerDetail.spMax }}</div>
                        <div><span class="text-text-dim">Gold:</span> {{ players.selectedPlayerDetail.gold.toLocaleString() }}</div>
                        <div><span class="text-text-dim">EXP:</span> {{ players.selectedPlayerDetail.experience.toLocaleString() }}<span v-if="players.selectedPlayerDetail.expNextLevel" class="text-text-dim"> / {{ players.selectedPlayerDetail.expNextLevel.toLocaleString() }}</span></div>
                        <div><span class="text-text-dim">To Next Lv:</span> {{ (players.selectedPlayerDetail.expToNextLevel ?? 0).toLocaleString() }}</div>
                    </div>
                    <div class="space-y-2">
                        <div class="font-bold text-text-secondary">Stats</div>
                        <div><span class="text-text-dim">STR:</span> {{ players.selectedPlayerDetail.stats.str }}</div>
                        <div><span class="text-text-dim">VIT:</span> {{ players.selectedPlayerDetail.stats.vit }}</div>
                        <div><span class="text-text-dim">DEX:</span> {{ players.selectedPlayerDetail.stats.dex }}</div>
                        <div><span class="text-text-dim">INT:</span> {{ players.selectedPlayerDetail.stats.int }}</div>
                        <div><span class="text-text-dim">MAG:</span> {{ players.selectedPlayerDetail.stats.mag }}</div>
                        <div><span class="text-text-dim">CHA:</span> {{ players.selectedPlayerDetail.stats.cha }}</div>
                        <div v-if="players.selectedPlayerDetail.statPointsAvailable != null">
                            <span class="text-text-dim">Available:</span> {{ players.selectedPlayerDetail.statPointsAvailable }}
                        </div>
                    </div>
                    <div class="space-y-2">
                        <div class="font-bold text-text-secondary">Extra</div>
                        <div><span class="text-text-dim">PK Count:</span> {{ players.selectedPlayerDetail.pkCount }}</div>
                        <div v-if="players.selectedPlayerDetail.contribution != null"><span class="text-text-dim">Contribution:</span> {{ players.selectedPlayerDetail.contribution }}</div>
                        <div v-if="players.selectedPlayerDetail.enemyKillCount != null"><span class="text-text-dim">Enemy Kills:</span> {{ players.selectedPlayerDetail.enemyKillCount }}</div>
                        <div v-if="players.selectedPlayerDetail.pkPoints != null"><span class="text-text-dim">PK Points:</span> {{ players.selectedPlayerDetail.pkPoints }}</div>
                        <div><span class="text-text-dim">Alive:</span> {{ players.selectedPlayerDetail.isAlive ? 'Yes' : 'No' }}</div>
                        <div v-if="players.selectedPlayerDetail.connectionId != null"><span class="text-text-dim">Connection ID:</span> {{ players.selectedPlayerDetail.connectionId }}</div>
                        <div v-if="players.selectedPlayerDetail.appearance">
                            <span class="text-text-dim">Appearance:</span>
                            Hair {{ players.selectedPlayerDetail.appearance.hairStyle }}/{{ players.selectedPlayerDetail.appearance.hairColor }},
                            Skin {{ players.selectedPlayerDetail.appearance.skinColor }}
                        </div>
                    </div>
                </div>

                <!-- Skills -->
                <div v-else-if="activeDetailTab === 'skills'">
                    <table v-if="players.selectedPlayerDetail.skills?.length" class="w-full text-xs">
                        <thead class="sticky top-0 bg-bg-secondary">
                            <tr class="border-b border-border text-left text-text-dim">
                                <th class="px-3 py-1.5">Type</th>
                                <th class="px-3 py-1.5">Name</th>
                                <th class="px-3 py-1.5">Level</th>
                                <th class="px-3 py-1.5">EXP</th>
                            </tr>
                        </thead>
                        <tbody>
                            <tr v-for="skill in players.selectedPlayerDetail.skills" :key="skill.type" class="border-b border-border/50 text-text-primary">
                                <td class="px-3 py-1 font-mono text-text-dim">{{ skill.type }}</td>
                                <td class="px-3 py-1">{{ skill.typeName }}</td>
                                <td class="px-3 py-1 text-text-secondary">{{ skill.level }}</td>
                                <td class="px-3 py-1 text-text-secondary">{{ skill.experience }}</td>
                            </tr>
                        </tbody>
                    </table>
                    <div v-else class="text-center text-text-dim text-xs py-4">No skill data available</div>
                </div>

                <!-- Spells -->
                <div v-else-if="activeDetailTab === 'spells'">
                    <table v-if="players.selectedPlayerDetail.spells?.length" class="w-full text-xs">
                        <thead class="sticky top-0 bg-bg-secondary">
                            <tr class="border-b border-border text-left text-text-dim">
                                <th class="px-3 py-1.5">ID</th>
                                <th class="px-3 py-1.5">Name</th>
                                <th class="px-3 py-1.5">Level</th>
                                <th class="px-3 py-1.5">Total Casts</th>
                            </tr>
                        </thead>
                        <tbody>
                            <tr v-for="spell in players.selectedPlayerDetail.spells" :key="spell.spellId" class="border-b border-border/50 text-text-primary">
                                <td class="px-3 py-1 font-mono text-text-dim">{{ spell.spellId }}</td>
                                <td class="px-3 py-1">{{ spell.name }}</td>
                                <td class="px-3 py-1 text-text-secondary">{{ spell.level }}</td>
                                <td class="px-3 py-1 text-text-secondary">{{ spell.totalCasts }}</td>
                            </tr>
                        </tbody>
                    </table>
                    <div v-else class="text-center text-text-dim text-xs py-4">No spell data available</div>
                </div>

                <!-- Quests -->
                <div v-else-if="activeDetailTab === 'quests'">
                    <div v-if="players.playerQuests" class="space-y-3">
                        <div class="text-xs text-text-secondary">
                            {{ players.playerQuests.active.length }} active, {{ players.playerQuests.completedCount }} completed
                        </div>
                        <div v-for="quest in players.playerQuests.active" :key="quest.questId" class="rounded border border-border p-3">
                            <div class="flex items-center gap-2 text-xs">
                                <span class="font-bold text-text-primary">{{ quest.name }}</span>
                                <span class="text-text-dim">[{{ quest.status }}]</span>
                                <span class="text-text-dim">ID:{{ quest.questId }}</span>
                            </div>
                            <div v-for="(obj, i) in quest.objectives" :key="i" class="mt-1 text-xs">
                                <div class="flex items-center gap-2">
                                    <span :class="obj.complete ? 'text-success' : 'text-text-secondary'">
                                        {{ obj.complete ? '[x]' : '[ ]' }} {{ obj.description }}
                                    </span>
                                    <span class="text-text-dim">({{ obj.current }}/{{ obj.required }})</span>
                                </div>
                                <div class="mt-0.5 h-1 w-full rounded bg-bg-hover">
                                    <div
                                        class="h-1 rounded bg-accent transition-all"
                                        :style="{ width: `${Math.min(100, (obj.current / obj.required) * 100)}%` }"
                                    />
                                </div>
                            </div>
                            <div v-if="quest.timeLimit" class="mt-1 text-xs text-text-dim">
                                Time: {{ formatDuration(quest.elapsedSeconds ?? 0) }} / {{ formatDuration(quest.timeLimit) }}
                            </div>
                        </div>
                        <div v-if="players.playerQuests.active.length === 0" class="text-center text-text-dim text-xs py-4">
                            No active quests
                        </div>
                    </div>
                    <div v-else class="text-center text-text-dim text-xs py-4">Loading quests...</div>
                </div>

                <!-- Inventory -->
                <div v-else-if="activeDetailTab === 'inventory'">
                    <div class="space-y-4">
                        <div>
                            <h3 class="mb-2 text-xs font-bold text-text-secondary">Inventory ({{ players.inventory.length }})</h3>
                            <table v-if="players.inventory.length" class="w-full text-xs">
                                <thead class="sticky top-0 bg-bg-secondary">
                                    <tr class="border-b border-border text-left text-text-dim">
                                        <th class="px-3 py-1.5">Slot</th>
                                        <th class="px-3 py-1.5">Name</th>
                                        <th class="px-3 py-1.5">Count</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    <tr v-for="item in players.inventory" :key="item.slot" class="border-b border-border/50 text-text-primary">
                                        <td class="px-3 py-1 font-mono text-text-dim">{{ item.slot }}</td>
                                        <td class="px-3 py-1">{{ item.name }}</td>
                                        <td class="px-3 py-1 text-text-secondary">{{ item.count }}</td>
                                    </tr>
                                </tbody>
                            </table>
                            <div v-else class="text-text-dim text-xs py-2">Empty</div>
                        </div>
                        <div>
                            <h3 class="mb-2 text-xs font-bold text-text-secondary">Bank ({{ players.bank.length }})</h3>
                            <table v-if="players.bank.length" class="w-full text-xs">
                                <thead class="sticky top-0 bg-bg-secondary">
                                    <tr class="border-b border-border text-left text-text-dim">
                                        <th class="px-3 py-1.5">Slot</th>
                                        <th class="px-3 py-1.5">Name</th>
                                        <th class="px-3 py-1.5">Count</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    <tr v-for="item in players.bank" :key="item.slot" class="border-b border-border/50 text-text-primary">
                                        <td class="px-3 py-1 font-mono text-text-dim">{{ item.slot }}</td>
                                        <td class="px-3 py-1">{{ item.name }}</td>
                                        <td class="px-3 py-1 text-text-secondary">{{ item.count }}</td>
                                    </tr>
                                </tbody>
                            </table>
                            <div v-else class="text-text-dim text-xs py-2">Empty</div>
                        </div>
                    </div>
                </div>

                <!-- Effects -->
                <div v-else-if="activeDetailTab === 'effects'">
                    <div v-if="players.selectedPlayerDetail.activeEffects?.length" class="space-y-1">
                        <div class="mb-2 flex gap-2">
                            <button
                                class="rounded bg-error/20 px-2 py-1 text-xs text-error hover:bg-error/30 transition-colors"
                                @click="handleRemoveEffect(players.selectedPlayerDetail!.name, 'all')"
                            >
                                Remove All
                            </button>
                        </div>
                        <div
                            v-for="effect in players.selectedPlayerDetail.activeEffects"
                            :key="effect.id"
                            class="flex items-center gap-3 rounded border border-border/50 px-3 py-2 text-xs"
                        >
                            <span class="font-mono text-text-dim">{{ effect.id }}</span>
                            <span class="flex-1 text-text-primary">{{ effect.name }}</span>
                            <span class="text-text-secondary">{{ formatDuration(effect.durationRemaining) }}</span>
                            <button
                                class="text-error hover:text-error/80 transition-colors"
                                @click="handleRemoveEffect(players.selectedPlayerDetail!.name, 'single', effect.id)"
                            >
                                Remove
                            </button>
                        </div>
                    </div>
                    <div v-else class="text-center text-text-dim text-xs py-4">No active effects</div>
                </div>
            </div>
        </div>

        <!-- No selection -->
        <div v-else class="flex flex-1 items-center justify-center text-text-dim text-xs">
            Search and select a player to view details
        </div>
    </div>
</template>
