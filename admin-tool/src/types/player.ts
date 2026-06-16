/** A single character from admin_list_players_response */
export interface CharacterSummary {
    id: number
    name: string
    level: number
    faction: number
    gender: number
    map: string
    active: boolean
    // Active-only fields:
    x?: number
    y?: number
    hp?: number
    maxHp?: number
    mp?: number
    maxMp?: number
    guild?: string
    pkCount?: number
}

/** An account with its character roster from admin_list_players_response */
export interface AccountEntry {
    account: string
    ip: string
    inGame: boolean
    onlineSeconds?: number
    characters: CharacterSummary[]
}

/** Detail from admin_get_player_response */
export interface PlayerDetail {
    id: number
    characterId: number
    name: string
    accountName: string
    level: number
    faction: number
    gender: number
    map: string
    x: number
    y: number
    hp: number
    hpMax: number
    mp: number
    mpMax: number
    sp: number
    spMax: number
    hunger: number
    experience: number
    expCurrentLevel?: number
    expNextLevel?: number
    expToNextLevel?: number
    pkCount: number
    pkPoints?: number
    gold: number
    stats: {
        str: number
        vit: number
        dex: number
        int: number
        mag: number
        cha: number
    }
    guild?: string
    guildRank?: number
    adminLevel: number
    isAlive: boolean
    activeEffects?: { id: number; name: string; durationRemaining: number }[]
    skills?: import('@/types/admin').PlayerSkill[]
    spells?: import('@/types/admin').PlayerSpell[]
    activeQuests?: import('@/types/admin').PlayerQuest[]
    completedQuestCount?: number
    appearance?: import('@/types/admin').PlayerAppearance
    statPointsAvailable?: number
    contribution?: number
    enemyKillCount?: number
    connectionId?: number
    isInCombat?: boolean
}

/** Admin level values from the protocol (enter_admin_mode_response.admin_level) */
export enum AdminLevel {
    Player = 0,
    GameMaster = 10,
    Administrator = 20,
}

/** Minimum admin level required for mutation operations */
export const ADMIN_LEVEL_MUTATE = AdminLevel.Administrator

export type BuildType = 'Warrior' | 'Fencer' | 'Mage' | 'Battle Mage' | 'Unknown'

/**
 * Infer a player's build from their stats.
 *
 * - High STR, low INT/MAG → Warrior
 * - High DEX, low INT/MAG → Fencer
 * - High INT/MAG, low STR/DEX → Mage
 * - Middle range across STR/DEX/INT/MAG → Battle Mage
 */
export function inferBuild(stats: { str: number; dex: number; int: number; mag: number }): BuildType {
    const physical = stats.str + stats.dex
    const magical = stats.int + stats.mag
    const ratio = physical / (physical + magical || 1)

    // Heavily physical (>70% physical)
    if (ratio > 0.7) {
        return stats.str >= stats.dex ? 'Warrior' : 'Fencer'
    }

    // Heavily magical (<30% physical)
    if (ratio < 0.3) {
        return 'Mage'
    }

    // Mixed — battle mage territory
    return 'Battle Mage'
}

const NATION_NAMES: Record<number, string> = {
    0: 'Neutral',
    1: 'Aresden',
    2: 'Elvine',
}

const GENDER_NAMES: Record<number, string> = {
    1: 'Male',
    2: 'Female',
}

export function nationName(nation: number): string {
    return NATION_NAMES[nation] ?? `Nation ${nation}`
}

export function genderName(gender: number): string {
    return GENDER_NAMES[gender] ?? `Gender ${gender}`
}
