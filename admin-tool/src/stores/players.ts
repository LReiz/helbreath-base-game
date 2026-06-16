import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { useConnectionStore } from '@/stores/connection'
import {
    makeAdminListPlayers,
    makeAdminGetPlayer,
    makeAdminKickPlayer,
    makeAdminBanPlayer,
    makeAdminTeleportPlayer,
    makeAdminModifyPlayer,
    makeAdminGetInventory,
    makeAdminModifySkills,
    makeAdminModifySpells,
    makeAdminGetPlayerQuests,
    makeAdminQuestAction,
    makeAdminRemoveEffects,
} from '@/protocol/messages'
import type { AccountEntry, CharacterSummary, PlayerDetail } from '@/types/player'
import { nationName } from '@/types/player'
import type { InventoryItem, EquipmentItem, PlayerQuest } from '@/types/admin'
import type {
    AdminListPlayersData,
    AdminGetPlayerData,
    AdminGetInventoryData,
    AdminKickPlayerData,
    AdminBanPlayerData,
    AdminTeleportPlayerData,
    AdminModifyPlayerData,
    AdminModifySkillsData,
    AdminModifySpellsData,
    AdminGetPlayerQuestsData,
    AdminQuestActionData,
    AdminRemoveEffectsData,
    AdminCharacterEntry,
    AdminPlayerConnectedData,
    AdminPlayerDisconnectedData,
} from '@/types/protocol'

function mapCharacter(c: AdminCharacterEntry): CharacterSummary {
    return {
        id: c.id,
        name: c.name,
        level: c.level,
        faction: c.faction,
        gender: c.gender,
        map: c.map,
        active: c.active,
        x: c.x,
        y: c.y,
        hp: c.hp,
        maxHp: c.max_hp,
        mp: c.mp,
        maxMp: c.max_mp,
        guild: c.guild,
        pkCount: c.pk_count,
    }
}

export const usePlayersStore = defineStore('players', () => {
    const accounts = ref<Map<string, AccountEntry>>(new Map())
    const selectedPlayerName = ref<string | null>(null)
    const selectedPlayerDetail = ref<PlayerDetail | null>(null)
    const searchQuery = ref('')
    const loading = ref(false)
    const detailLoading = ref(false)
    const inventory = ref<InventoryItem[]>([])
    const equipment = ref<EquipmentItem[]>([])
    const bank = ref<InventoryItem[]>([])
    const playerQuests = ref<{ active: PlayerQuest[]; completedIds: number[]; completedCount: number } | null>(null)

    let refreshTimer: ReturnType<typeof setInterval> | null = null

    const accountList = computed(() =>
        Array.from(accounts.value.values()).sort((a, b) => a.account.localeCompare(b.account))
    )

    const inGameAccounts = computed(() =>
        accountList.value.filter(a => a.inGame)
    )

    const lobbyAccounts = computed(() =>
        accountList.value.filter(a => !a.inGame)
    )

    const activeCharacters = computed(() =>
        accountList.value.flatMap(a =>
            a.characters.filter(c => c.active)
        )
    )

    const filteredAccounts = computed(() => {
        const query = searchQuery.value.toLowerCase()
        if (!query) return inGameAccounts.value
        return inGameAccounts.value.filter(a =>
            a.account.toLowerCase().includes(query) ||
            a.characters.some(c =>
                c.name.toLowerCase().includes(query) ||
                c.map.toLowerCase().includes(query) ||
                nationName(c.faction).toLowerCase().includes(query)
            )
        )
    })

    const filteredLobbyAccounts = computed(() => {
        const query = searchQuery.value.toLowerCase()
        if (!query) return lobbyAccounts.value
        return lobbyAccounts.value.filter(a =>
            a.account.toLowerCase().includes(query) ||
            a.characters.some(c =>
                c.name.toLowerCase().includes(query)
            )
        )
    })

    const playerCount = computed(() => inGameAccounts.value.length)
    const lobbyCount = computed(() => lobbyAccounts.value.length)

    async function refreshList(): Promise<void> {
        const connection = useConnectionStore()
        if (!connection.isConnected) return

        loading.value = true
        try {
            const msg = makeAdminListPlayers()
            const resp = await connection.sendRequest(msg.type, msg.data)
            const data = resp.data as unknown as AdminListPlayersData

            const newMap = new Map<string, AccountEntry>()
            for (const acct of data.accounts) {
                newMap.set(acct.account, {
                    account: acct.account,
                    ip: acct.ip,
                    inGame: acct.in_game,
                    onlineSeconds: acct.online_seconds,
                    characters: acct.characters.map(mapCharacter),
                })
            }
            accounts.value = newMap
        } catch {
            // ignore
        } finally {
            loading.value = false
        }
    }

    async function inspectPlayer(name: string): Promise<void> {
        const connection = useConnectionStore()
        if (!connection.isConnected) return

        selectedPlayerName.value = name
        detailLoading.value = true
        try {
            const msg = makeAdminGetPlayer(name)
            const resp = await connection.sendRequest(msg.type, msg.data)
            const d = resp.data as unknown as AdminGetPlayerData

            selectedPlayerDetail.value = {
                id: d.id,
                characterId: d.character_id,
                name: d.name,
                accountName: d.account_name,
                level: d.level,
                faction: d.faction,
                gender: d.gender,
                map: d.map,
                x: d.x,
                y: d.y,
                hp: d.hp,
                hpMax: d.max_hp,
                mp: d.mp,
                mpMax: d.max_mp,
                sp: d.sp,
                spMax: d.max_sp,
                hunger: d.hunger,
                experience: d.experience,
                expCurrentLevel: d.exp_current_level,
                expNextLevel: d.exp_next_level,
                expToNextLevel: d.exp_to_next_level,
                pkCount: d.pk_count,
                pkPoints: d.pk_points,
                gold: d.gold,
                stats: {
                    str: d.str,
                    vit: d.vit,
                    dex: d.dex,
                    int: d.int,
                    mag: d.mag,
                    cha: d.cha,
                },
                guild: d.guild,
                guildRank: d.guild_rank,
                adminLevel: d.admin_level,
                isAlive: d.is_alive,
                activeEffects: d.effects?.map(e => ({
                    id: e.id,
                    name: e.name,
                    durationRemaining: e.duration_remaining,
                })),
                skills: d.skills?.map(s => ({
                    type: s.type,
                    typeName: s.type_name,
                    level: s.level,
                    experience: s.experience,
                })),
                spells: d.spells?.map(s => ({
                    spellId: s.spell_id,
                    name: s.name,
                    level: s.level,
                    totalCasts: s.total_casts,
                })),
                activeQuests: d.active_quests?.map(q => ({
                    questId: q.quest_id,
                    name: q.name,
                    status: q.status,
                    objectives: q.objectives.map(o => ({
                        description: o.description,
                        current: o.current,
                        required: o.required,
                        complete: o.complete,
                    })),
                    elapsedSeconds: q.elapsed_seconds,
                    timeLimit: q.time_limit,
                })),
                completedQuestCount: d.completed_quest_count,
                appearance: d.appearance ? {
                    hairStyle: d.appearance.hair_style,
                    hairColor: d.appearance.hair_color,
                    skinColor: d.appearance.skin_color,
                    underwearColor: d.appearance.underwear_color,
                } : undefined,
                statPointsAvailable: d.stat_points_available,
                contribution: d.contribution,
                enemyKillCount: d.enemy_kill_count,
                connectionId: d.connection_id,
                isInCombat: d.is_in_combat,
            }
        } catch {
            selectedPlayerDetail.value = null
        } finally {
            detailLoading.value = false
        }
    }

    function clearSelection(): void {
        selectedPlayerName.value = null
        selectedPlayerDetail.value = null
    }

    async function kickPlayer(name: string, reason?: string): Promise<string> {
        const connection = useConnectionStore()
        const msg = makeAdminKickPlayer(name, reason)
        const resp = await connection.sendRequest(msg.type, msg.data)
        const data = resp.data as unknown as AdminKickPlayerData
        return `Kicked ${data.player_name}`
    }

    async function banPlayer(name: string, durationHours?: number, reason?: string): Promise<string> {
        const connection = useConnectionStore()
        const msg = makeAdminBanPlayer(name, durationHours, reason)
        const resp = await connection.sendRequest(msg.type, msg.data)
        const data = resp.data as unknown as AdminBanPlayerData
        const dur = durationHours ? ` for ${durationHours}h` : ''
        return `Banned ${data.player_name}${dur}`
    }

    async function teleportPlayer(name: string, destMap: string, destX?: number, destY?: number): Promise<string> {
        const connection = useConnectionStore()
        const msg = makeAdminTeleportPlayer(name, destMap, destX, destY)
        const resp = await connection.sendRequest(msg.type, msg.data)
        const data = resp.data as unknown as AdminTeleportPlayerData
        return `Teleported ${data.player_name} to ${destMap}`
    }

    async function modifyPlayer(name: string, modifications: Record<string, unknown>): Promise<string> {
        const connection = useConnectionStore()
        const msg = makeAdminModifyPlayer(name, modifications)
        const resp = await connection.sendRequest(msg.type, msg.data)
        const data = resp.data as unknown as AdminModifyPlayerData
        return `Modified ${data.player_name}`
    }

    async function fetchInventory(playerName: string): Promise<void> {
        const connection = useConnectionStore()
        if (!connection.isConnected) return
        const msg = makeAdminGetInventory(playerName)
        const resp = await connection.sendRequest(msg.type, msg.data)
        const data = resp.data as unknown as AdminGetInventoryData
        inventory.value = data.inventory.map(i => ({
            slot: i.slot,
            itemId: i.item_id,
            name: i.name,
            count: i.count,
        }))
        equipment.value = data.equipment.map(i => ({
            slot: i.slot,
            itemId: i.item_id,
            name: i.name,
            durability: i.durability,
            maxDurability: i.max_durability,
        }))
        bank.value = data.bank.map(i => ({
            slot: i.slot,
            itemId: i.item_id,
            name: i.name,
            count: i.count,
        }))
    }

    async function modifySkills(playerName: string, action: string, skillType?: number, value?: number): Promise<string> {
        const connection = useConnectionStore()
        const msg = makeAdminModifySkills(playerName, action, skillType, value)
        const resp = await connection.sendRequest(msg.type, msg.data)
        const data = resp.data as unknown as AdminModifySkillsData
        return `Skills ${data.action} for ${data.player_name}${data.new_level !== undefined ? ` → level ${data.new_level}` : ''}`
    }

    async function modifySpells(playerName: string, action: string, spellId?: number): Promise<string> {
        const connection = useConnectionStore()
        const msg = makeAdminModifySpells(playerName, action, spellId)
        const resp = await connection.sendRequest(msg.type, msg.data)
        const data = resp.data as unknown as AdminModifySpellsData
        return `Spells ${data.action} for ${data.player_name}`
    }

    async function fetchQuests(playerName: string): Promise<void> {
        const connection = useConnectionStore()
        if (!connection.isConnected) return
        const msg = makeAdminGetPlayerQuests(playerName)
        const resp = await connection.sendRequest(msg.type, msg.data)
        const data = resp.data as unknown as AdminGetPlayerQuestsData
        playerQuests.value = {
            active: data.active_quests.map(q => ({
                questId: q.quest_id,
                name: q.name,
                status: q.status,
                objectives: q.objectives.map(o => ({
                    description: o.description,
                    current: o.current,
                    required: o.required,
                    complete: o.complete,
                })),
                elapsedSeconds: q.elapsed_seconds,
                timeLimit: q.time_limit,
            })),
            completedIds: data.completed_quests,
            completedCount: data.completed_count,
        }
    }

    async function questAction(playerName: string, action: string, questId: number): Promise<string> {
        const connection = useConnectionStore()
        const msg = makeAdminQuestAction(playerName, action, questId)
        const resp = await connection.sendRequest(msg.type, msg.data)
        const data = resp.data as unknown as AdminQuestActionData
        return `Quest ${data.action} for ${data.player_name}: ${data.result}`
    }

    async function removeEffects(playerName: string, mode: string, group?: string, effectId?: number): Promise<string> {
        const connection = useConnectionStore()
        const msg = makeAdminRemoveEffects(playerName, mode, group, effectId)
        const resp = await connection.sendRequest(msg.type, msg.data)
        const data = resp.data as unknown as AdminRemoveEffectsData
        return `Removed ${data.removed_count} effect(s) from ${data.player_name} (mode: ${data.mode})`
    }

    function handlePlayerConnected(_data: AdminPlayerConnectedData): void {
        refreshList()
    }

    function handlePlayerDisconnected(_data: AdminPlayerDisconnectedData): void {
        refreshList()
    }

    function startAutoRefresh(): void {
        stopAutoRefresh()
        refreshList()
        refreshTimer = setInterval(refreshList, 30000)
    }

    function stopAutoRefresh(): void {
        if (refreshTimer) {
            clearInterval(refreshTimer)
            refreshTimer = null
        }
    }

    return {
        accounts,
        selectedPlayerName,
        selectedPlayerDetail,
        searchQuery,
        loading,
        detailLoading,
        inventory,
        equipment,
        bank,
        playerQuests,
        accountList,
        inGameAccounts,
        lobbyAccounts,
        activeCharacters,
        filteredAccounts,
        filteredLobbyAccounts,
        playerCount,
        lobbyCount,
        refreshList,
        inspectPlayer,
        clearSelection,
        kickPlayer,
        banPlayer,
        teleportPlayer,
        modifyPlayer,
        fetchInventory,
        modifySkills,
        modifySpells,
        fetchQuests,
        questAction,
        removeEffects,
        handlePlayerConnected,
        handlePlayerDisconnected,
        startAutoRefresh,
        stopAutoRefresh,
    }
})
