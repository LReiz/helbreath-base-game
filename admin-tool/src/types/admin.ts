export interface ServerStats {
    uptimeSeconds: number
    playerCount: number
    npcCount: number
    mapCount: number
    guildCount: number
    partyCount?: number
    connectionCount?: number
    gameHour: number
    gameMinute: number
    isDay: boolean
    gameDay?: number
    scheduledTasks?: number
    totalGold?: number
    activeAdminCount?: number
}

export interface CommandHistoryEntry {
    input: string
    response: string
    timestamp: Date
    success: boolean
}

export interface ItemTemplate {
    templateId: number
    name: string
    type: number
    equipPos: number
    levelLimit?: number
    price?: number
    weight?: number
}

export interface NpcTemplate {
    npcId: number
    name: string
    type: number
    level: number
    hp?: number
    expReward?: number
    isBoss?: boolean
    isAggressive?: boolean
}

export interface WarScore {
    kills: number
    deaths: number
    objectives: number
    totalScore: number
    participantCount: number
}

export interface War {
    id: number
    type: string
    state: string
    phase: string
    elapsedSeconds: number
    participantCount: number
    aresdenScore: WarScore
    elvineScore: WarScore
}

export interface WarStatus {
    wars: War[]
    count: number
}

export interface AuditLogEntry {
    timestamp: string
    executor: string
    executorLevel: number
    command: string
    fullCommand: string
    success: boolean
    result: string
}

export interface ScheduledTask {
    id: number
    tag: string
    nextFireMs: number
    intervalMs: number
    repeating: boolean
}

export interface TaskDefinition {
    tag: string
    description: string
    defaultIntervalMs: number
    repeating: boolean
    running: boolean
}

export interface MapNpc {
    entityId: number
    templateId: number
    name: string
    level: number
    hp: number
    maxHp: number
    x: number
    y: number
    category: string
    isAlive: boolean
    aiState: string
    facing: number
}

export interface MapGroundItem {
    x: number
    y: number
    itemId: number
    templateId: number
    name: string
    ageSeconds: number
}

export interface QueryResult {
    queryName: string
    columns: string[]
    rows: unknown[][]
    rowCount: number
}

export interface SearchPlayerResult {
    id: number
    name: string
    level: number
    map: string
    faction: number
    guild?: string
}

export interface PartyMember {
    playerId: number
    name: string
    level: number
    map: string
    isLeader: boolean
}

export interface Party {
    id: number
    leader: number
    lootMode: number
    expMode: number
    memberCount: number
    members: PartyMember[]
}

export interface PlayerSkill {
    type: number
    typeName: string
    level: number
    experience: number
}

export interface PlayerSpell {
    spellId: number
    name: string
    level: number
    totalCasts: number
}

export interface QuestObjective {
    description: string
    current: number
    required: number
    complete: boolean
}

export interface PlayerQuest {
    questId: number
    name: string
    status: string
    objectives: QuestObjective[]
    elapsedSeconds?: number
    timeLimit?: number
}

export interface PlayerAppearance {
    hairStyle: number
    hairColor: number
    skinColor: number
    underwearColor: number
}

export interface InventoryItem {
    slot: number
    itemId: number
    name: string
    count: number
}

export interface EquipmentItem {
    slot: number
    itemId: number
    name: string
    durability?: number
    maxDurability?: number
}

export interface SpawnPoint {
    npcType: number
    npcName: string
    centerX: number
    centerY: number
    radius: number
    maxCount: number
    currentCount: number
    respawnTimeMs: number
}

export interface SpellTemplate {
    id: number
    name: string
    category: string
    targetType: string
    element: string
    manaCost: number
    castTimeMs: number
    cooldownMs: number
    levelRequirement: number
}

export interface IpBan {
    ip: string
    reason: string
    bannedAt?: string
}
