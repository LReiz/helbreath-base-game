<script setup lang="ts">
import { ref } from 'vue'
import { usePlayersStore } from '@/stores/players'
import { inferBuild, nationName, genderName } from '@/types/player'
import type { AccountEntry } from '@/types/player'

const players = usePlayersStore()
const showDetail = ref(false)
const expandedLobby = ref<Set<string>>(new Set())

function toggleLobbyExpand(account: string) {
    if (expandedLobby.value.has(account)) {
        expandedLobby.value.delete(account)
    } else {
        expandedLobby.value.add(account)
    }
}

function activeChar(account: AccountEntry) {
    return account.characters.find(c => c.active)
}

function handleRowClick(account: AccountEntry) {
    const char = activeChar(account)
    if (!char) return
    players.inspectPlayer(char.name)
    showDetail.value = true
}

function inspectChar(name: string) {
    players.inspectPlayer(name)
    showDetail.value = true
}

function closeDetail() {
    showDetail.value = false
    players.clearSelection()
}

async function handleKick() {
    if (!players.selectedPlayerDetail) return
    try {
        await players.kickPlayer(players.selectedPlayerDetail.name)
        closeDetail()
    } catch {
        // ignore
    }
}

async function handleHeal() {
    if (!players.selectedPlayerDetail) return
    try {
        await players.modifyPlayer(players.selectedPlayerDetail.name, { heal: true })
        await players.inspectPlayer(players.selectedPlayerDetail.name)
    } catch {
        // ignore
    }
}

function formatOnline(seconds?: number): string {
    if (seconds == null) return '-'
    const totalMin = Math.floor(seconds / 60)
    const h = Math.floor(totalMin / 60)
    const m = totalMin % 60
    if (h > 0) return `${h}h ${m}m`
    return `${m}m`
}
</script>

<template>
    <div class="flex h-full flex-col rounded border border-border bg-bg-secondary">
        <!-- Header -->
        <div class="flex items-center gap-2 border-b border-border px-3 py-2">
            <span class="text-xs font-bold text-text-secondary">Players</span>
            <span class="rounded bg-accent/20 px-1.5 text-xs text-accent">{{ players.playerCount }}</span>
            <span class="text-xs text-text-dim">|</span>
            <span class="text-xs text-text-dim">Lobby</span>
            <span class="rounded bg-bg-hover px-1.5 text-xs text-text-dim">{{ players.lobbyCount }}</span>
            <div class="flex-1" />
            <input
                v-model="players.searchQuery"
                type="text"
                placeholder="Search..."
                data-1p-ignore
                class="w-48 rounded border border-border bg-bg-primary px-2 py-0.5 text-xs text-text-primary placeholder-text-dim outline-none focus:border-accent"
            />
            <button
                class="rounded px-2 py-0.5 text-xs text-text-secondary hover:bg-bg-hover"
                @click="players.refreshList()"
            >
                Refresh
            </button>
        </div>

        <!-- Table -->
        <div class="flex-1 overflow-auto">
            <table class="w-full text-xs">
                <thead class="sticky top-0 bg-bg-secondary">
                    <tr class="border-b border-border text-left text-text-dim">
                        <th class="px-3 py-1.5">Account</th>
                        <th class="px-3 py-1.5">Character</th>
                        <th class="px-3 py-1.5">Lv</th>
                        <th class="px-3 py-1.5">Faction</th>
                        <th class="px-3 py-1.5">Map</th>
                        <th class="px-3 py-1.5">Position</th>
                        <th class="px-3 py-1.5">HP</th>
                        <th class="px-3 py-1.5">Online</th>
                    </tr>
                </thead>
                <tbody>
                    <!-- In-Game Accounts -->
                    <tr
                        v-for="acct in players.filteredAccounts"
                        :key="acct.account"
                        class="cursor-pointer border-b border-border/50 text-text-primary hover:bg-bg-hover transition-colors"
                        @click="handleRowClick(acct)"
                    >
                        <td class="px-3 py-1 text-text-secondary">{{ acct.account }}</td>
                        <td class="px-3 py-1">{{ activeChar(acct)?.name ?? '-' }}</td>
                        <td class="px-3 py-1">{{ activeChar(acct)?.level ?? '-' }}</td>
                        <td class="px-3 py-1">{{ activeChar(acct) ? nationName(activeChar(acct)!.faction) : '-' }}</td>
                        <td class="px-3 py-1 text-text-secondary">{{ activeChar(acct)?.map ?? '-' }}</td>
                        <td class="px-3 py-1 font-mono text-text-dim">
                            <template v-if="activeChar(acct)?.x != null">{{ activeChar(acct)!.x }}, {{ activeChar(acct)!.y }}</template>
                            <template v-else>-</template>
                        </td>
                        <td class="px-3 py-1 font-mono text-text-dim">
                            <template v-if="activeChar(acct)?.hp != null">{{ activeChar(acct)!.hp }} / {{ activeChar(acct)!.maxHp }}</template>
                            <template v-else>-</template>
                        </td>
                        <td class="px-3 py-1 font-mono text-text-dim">{{ formatOnline(acct.onlineSeconds) }}</td>
                    </tr>

                    <!-- Lobby Accounts (dimmed, expandable) -->
                    <tr
                        v-if="players.filteredLobbyAccounts.length > 0"
                        class="border-b border-border bg-bg-primary/50"
                    >
                        <td colspan="8" class="px-3 py-1 text-xs text-text-dim font-bold">Lobby</td>
                    </tr>
                    <template
                        v-for="acct in players.filteredLobbyAccounts"
                        :key="'lobby-' + acct.account"
                    >
                        <tr
                            class="cursor-pointer border-b border-border/30 text-text-dim hover:bg-bg-hover/50 transition-colors"
                            @click="toggleLobbyExpand(acct.account)"
                        >
                            <td class="px-3 py-1">
                                <span class="mr-1 inline-block w-3 text-center text-text-dim/50">{{ expandedLobby.has(acct.account) ? '\u25BE' : '\u25B8' }}</span>
                                {{ acct.account }}
                            </td>
                            <td colspan="7" class="px-3 py-1 text-text-dim">
                                <span
                                    v-for="(char, i) in acct.characters"
                                    :key="char.id"
                                >{{ i > 0 ? ', ' : '' }}{{ char.name }} <span class="text-text-dim/60">Lv.{{ char.level }}</span></span>
                                <span v-if="acct.characters.length === 0" class="italic">no characters</span>
                            </td>
                        </tr>
                        <!-- Expanded character details -->
                        <tr
                            v-if="expandedLobby.has(acct.account)"
                            class="border-b border-border/30"
                        >
                            <td colspan="8" class="bg-bg-primary/30 px-3 py-1.5">
                                <table class="w-full text-xs">
                                    <thead>
                                        <tr class="text-left text-text-dim/60">
                                            <th class="px-2 py-0.5">Name</th>
                                            <th class="px-2 py-0.5">Lv</th>
                                            <th class="px-2 py-0.5">Faction</th>
                                            <th class="px-2 py-0.5">Gender</th>
                                            <th class="px-2 py-0.5">Map</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        <tr
                                            v-for="char in acct.characters"
                                            :key="char.id"
                                            class="text-text-dim cursor-pointer hover:bg-bg-hover/50 transition-colors"
                                            @click.stop="inspectChar(char.name)"
                                        >
                                            <td class="px-2 py-0.5 text-accent/80 hover:text-accent">{{ char.name }}</td>
                                            <td class="px-2 py-0.5">{{ char.level }}</td>
                                            <td class="px-2 py-0.5">{{ nationName(char.faction) }}</td>
                                            <td class="px-2 py-0.5">{{ genderName(char.gender) }}</td>
                                            <td class="px-2 py-0.5">{{ char.map }}</td>
                                        </tr>
                                        <tr v-if="acct.characters.length === 0">
                                            <td colspan="5" class="px-2 py-1 italic text-text-dim/50">no characters</td>
                                        </tr>
                                    </tbody>
                                </table>
                            </td>
                        </tr>
                    </template>

                    <!-- Empty state -->
                    <tr v-if="players.filteredAccounts.length === 0 && players.filteredLobbyAccounts.length === 0">
                        <td colspan="8" class="px-3 py-4 text-center text-text-dim">
                            {{ players.loading ? 'Loading...' : 'No players' }}
                        </td>
                    </tr>
                </tbody>
            </table>
        </div>

        <!-- Player Detail Dialog -->
        <Teleport to="body">
            <div
                v-if="showDetail"
                class="fixed inset-0 z-50 flex items-center justify-center bg-black/60"
                @click.self="closeDetail"
            >
                <div class="w-96 rounded-lg border border-border bg-bg-secondary p-4">
                    <div v-if="players.detailLoading" class="py-8 text-center text-text-dim">Loading...</div>
                    <template v-else-if="players.selectedPlayerDetail">
                        <div class="mb-3 flex items-center justify-between">
                            <h3 class="font-mono text-sm font-bold text-text-primary">
                                {{ players.selectedPlayerDetail.name }}
                            </h3>
                            <button class="text-text-dim hover:text-text-primary" @click="closeDetail">x</button>
                        </div>

                        <div class="grid grid-cols-2 gap-x-4 gap-y-1 text-xs">
                            <div class="text-text-dim">Level</div>
                            <div class="text-text-primary">{{ players.selectedPlayerDetail.level }}</div>
                            <div class="text-text-dim">Build</div>
                            <div class="text-text-primary">{{ inferBuild(players.selectedPlayerDetail.stats) }}</div>
                            <div class="text-text-dim">Nation</div>
                            <div class="text-text-primary">{{ nationName(players.selectedPlayerDetail.faction) }}</div>
                            <div class="text-text-dim">Gender</div>
                            <div class="text-text-primary">{{ genderName(players.selectedPlayerDetail.gender) }}</div>
                            <div class="text-text-dim">Map</div>
                            <div class="text-text-primary">{{ players.selectedPlayerDetail.map }} ({{ players.selectedPlayerDetail.x }}, {{ players.selectedPlayerDetail.y }})</div>
                            <div class="text-text-dim">HP</div>
                            <div class="text-text-primary">{{ players.selectedPlayerDetail.hp }} / {{ players.selectedPlayerDetail.hpMax }}</div>
                            <div class="text-text-dim">MP</div>
                            <div class="text-text-primary">{{ players.selectedPlayerDetail.mp }} / {{ players.selectedPlayerDetail.mpMax }}</div>
                            <div class="text-text-dim">SP</div>
                            <div class="text-text-primary">{{ players.selectedPlayerDetail.sp }} / {{ players.selectedPlayerDetail.spMax }}</div>
                            <div class="text-text-dim">Gold</div>
                            <div class="text-text-primary">{{ players.selectedPlayerDetail.gold }}</div>
                            <div class="text-text-dim">EXP</div>
                            <div class="text-text-primary">
                                {{ players.selectedPlayerDetail.experience.toLocaleString() }}<span
                                    v-if="players.selectedPlayerDetail.expNextLevel"
                                    class="text-text-dim"> / {{ players.selectedPlayerDetail.expNextLevel.toLocaleString() }}</span>
                            </div>
                            <div class="text-text-dim">To Next Lv</div>
                            <div class="text-text-primary">{{ (players.selectedPlayerDetail.expToNextLevel ?? 0).toLocaleString() }}</div>
                            <div class="text-text-dim">PK Count</div>
                            <div class="text-text-primary">{{ players.selectedPlayerDetail.pkCount }}</div>
                        </div>

                        <div class="mt-3 border-t border-border pt-2">
                            <div class="text-xs text-text-dim mb-1">Stats</div>
                            <div class="grid grid-cols-6 gap-1 text-xs text-center">
                                <div v-for="(val, key) in players.selectedPlayerDetail.stats" :key="key">
                                    <div class="text-text-dim uppercase">{{ key }}</div>
                                    <div class="font-mono text-text-primary">{{ val }}</div>
                                </div>
                            </div>
                        </div>

                        <div v-if="players.selectedPlayerDetail.guild" class="mt-2 text-xs">
                            <span class="text-text-dim">Guild:</span>
                            <span class="ml-1 text-text-primary">{{ players.selectedPlayerDetail.guild }}</span>
                        </div>

                        <!-- Active Effects -->
                        <div class="mt-3 border-t border-border pt-2">
                            <div class="text-xs text-text-dim mb-1">Active Effects</div>
                            <div v-if="!players.selectedPlayerDetail.activeEffects || players.selectedPlayerDetail.activeEffects.length === 0" class="text-xs text-text-dim/60 italic">
                                None
                            </div>
                            <div v-else class="space-y-0.5">
                                <div
                                    v-for="effect in players.selectedPlayerDetail.activeEffects"
                                    :key="effect.id"
                                    class="text-xs text-text-primary"
                                >
                                    {{ effect.name }} <span class="text-text-dim">({{ effect.durationRemaining }}s remaining)</span>
                                </div>
                            </div>
                        </div>

                        <div class="mt-4 flex gap-2">
                            <button
                                class="flex-1 rounded bg-success/20 py-1.5 text-xs text-success hover:bg-success/30 transition-colors"
                                @click="handleHeal"
                            >
                                Heal
                            </button>
                            <button
                                class="flex-1 rounded bg-error/20 py-1.5 text-xs text-error hover:bg-error/30 transition-colors"
                                @click="handleKick"
                            >
                                Kick
                            </button>
                        </div>
                    </template>
                </div>
            </div>
        </Teleport>
    </div>
</template>
