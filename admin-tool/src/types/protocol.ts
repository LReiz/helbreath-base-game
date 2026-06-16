export interface BaseMessage {
    type: string
    seq: number
    data: Record<string, unknown>
}

export type ChatChannel =
    | 'local'
    | 'shout'
    | 'whisper'
    | 'guild'
    | 'party'
    | 'gm'
    | 'trade'
    | 'global'
    | 'emote'
    | 'faction'
    | 'system'

export interface LoginResponseData {
    success: boolean
    session_token?: string
    error?: string
}

export interface EnterAdminModeResponseData {
    success: boolean
    admin_level?: number
    error?: string
}

export interface AdminServerStatsData {
    uptime_seconds: number
    player_count: number
    npc_count: number
    map_count: number
    guild_count: number
    party_count?: number
    connection_count?: number
    db_available_connections?: number
    db_total_connections?: number
    db_connected?: boolean
    game_hour: number
    game_minute: number
    game_is_day: boolean
    game_day?: number
    scheduled_tasks?: number
    total_gold?: number
    active_admin_count?: number
}

export interface AdminCharacterEntry {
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
    max_hp?: number
    mp?: number
    max_mp?: number
    guild?: string
    pk_count?: number
}

export interface AdminAccountEntry {
    account: string
    ip: string
    in_game: boolean
    online_seconds?: number
    characters: AdminCharacterEntry[]
}

export interface AdminListPlayersData {
    accounts: AdminAccountEntry[]
    count: number
}

/** Response data from admin_get_player_response — full player detail */
export interface AdminGetPlayerData {
    id: number
    character_id: number
    name: string
    account_name: string
    level: number
    experience: number
    exp_current_level?: number
    exp_next_level?: number
    exp_to_next_level?: number
    gender: number
    faction: number
    map: string
    x: number
    y: number
    hp: number
    max_hp: number
    mp: number
    max_mp: number
    sp: number
    max_sp: number
    str: number
    dex: number
    vit: number
    int: number
    mag: number
    cha: number
    guild?: string
    guild_rank?: number
    pk_count: number
    pk_points?: number
    hunger: number
    admin_level: number
    is_alive: boolean
    gold: number
    effects?: AdminActiveEffect[]
    appearance?: AdminPlayerAppearance
    stat_points_available?: number
    contribution?: number
    enemy_kill_count?: number
    connection_id?: number
    is_in_combat?: boolean
    skills?: AdminPlayerSkillEntry[]
    spells?: AdminPlayerSpellEntry[]
    active_quests?: AdminPlayerQuestEntry[]
    completed_quest_count?: number
}

export interface AdminPlayerConnectedData {
    name: string
    level?: number
    map?: string
}

export interface AdminPlayerDisconnectedData {
    name: string
}

export interface AdminChatLogData {
    channel: ChatChannel
    sender: string
    content: string
}

export interface ErrorData {
    error_code: string
    message: string
}

export interface PongData {
    timestamp: number
}

// -- Kick --
export interface AdminKickPlayerData {
    player_name: string
}

// -- Ban --
export interface AdminBanPlayerData {
    player_name: string
}

// -- Unban --
export interface AdminUnbanPlayerData {
    username: string
}

// -- Teleport --
export interface AdminTeleportPlayerData {
    player_name: string
}

// -- Modify Player --
export interface AdminModifyPlayerData {
    player_name: string
}

// -- Mute --
export interface AdminMutePlayerData {
    player_name: string
    duration_minutes: number
}

// -- Unmute --
export interface AdminUnmutePlayerData {
    player_name: string
}

// -- Broadcast --
export interface AdminBroadcastData {
    message: string
}

// -- Item templates --
export interface AdminItemTemplateEntry {
    id: number
    name: string
    type: number
    equip_pos: number
    level_limit?: number
    price?: number
    weight?: number
}

export interface AdminListItemTemplatesData {
    items: AdminItemTemplateEntry[]
    count: number
}

// Single item template detail (all fields from item_template)
export interface AdminGetItemTemplateData {
    template_id: number
    name: string
    type: number
    equip_pos: number
    level_limit: number
    price: number
    weight: number
    [key: string]: unknown  // additional stats/bonuses/flags vary
}

// -- NPC templates --
export interface AdminNpcTemplateEntry {
    id: number
    name: string
    type: number
    level: number
    hp?: number
    exp_reward?: number
    is_boss?: boolean
    is_aggressive?: boolean
}

export interface AdminListNpcTemplatesData {
    npcs: AdminNpcTemplateEntry[]
    count: number
}

// Single NPC template detail (all fields from npc_template)
export interface AdminGetNpcTemplateData {
    npc_id: number
    name: string
    type: number
    level: number
    hp: number
    exp_reward: number
    is_boss: boolean
    is_aggressive: boolean
    [key: string]: unknown  // additional stats/combat/resistances vary
}

// -- Active effects --
export interface AdminActiveEffect {
    id: number
    name: string
    duration_remaining: number
}

// -- War/Crusade --
export interface AdminWarScoreData {
    kills: number
    deaths: number
    objectives: number
    total_score: number
    participant_count: number
}

export interface AdminWarEntry {
    id: number
    type: string
    state: string
    phase: string
    elapsed_seconds: number
    participant_count: number
    aresden_score: AdminWarScoreData
    elvine_score: AdminWarScoreData
}

export interface AdminWarStatusData {
    wars: AdminWarEntry[]
    count: number
}

// -- Audit Log --
export interface AdminAuditLogEntry {
    timestamp: string
    executor: string
    executor_name: string
    executor_level: number
    command: string
    full_command: string
    success: boolean
    result: string
}

// -- Audit Log Response --
export interface AdminGetAuditLogData {
    entries: AdminAuditLogEntry[]
    count: number
}

// -- Config --
// Note: server sends config sections flat in data (e.g., data.database, data.network)
// NOT nested under a `config` key
export interface AdminGetConfigData {
    [key: string]: unknown
}

export interface AdminSetConfigData {
    applied: string[]
    skipped: string[]
    restart_required_for: string[]
}

export interface AdminReloadConfigData {
    reloaded: boolean
    hot_applied?: string[]
    restart_required_for?: string[]
}

// -- Scheduled Tasks --
export interface AdminScheduledTaskEntry {
    id: number
    tag: string
    next_fire_ms: number
    interval_ms: number
    repeating: boolean
}

export interface AdminTaskDefinitionEntry {
    tag: string
    description: string
    default_interval_ms: number
    repeating: boolean
    running: boolean
}

export interface AdminListScheduledTasksData {
    success: boolean
    tasks: AdminScheduledTaskEntry[]
    definitions: AdminTaskDefinitionEntry[]
}

export interface AdminCancelScheduledTaskData {
    success: boolean
    tag: string
    cancelled: boolean
}

export interface AdminStartTaskData {
    success: boolean
    tag: string
    started: boolean
    interval_ms: number
}

// -- Database Queries --
export interface AdminRunQueryData {
    query_name: string
    columns: string[]
    rows: unknown[][]
    row_count: number
}

// -- Map NPCs --
export interface AdminMapNpcEntry {
    entity_id: number
    template_id: number
    name: string
    level: number
    hp: number
    max_hp: number
    x: number
    y: number
    category: string
    is_alive: boolean
    ai_state: string
    facing: number
}

export interface AdminListMapNpcsData {
    npcs: AdminMapNpcEntry[]
    count: number
    map_name?: string
}

// -- Map Ground Items --
export interface AdminMapGroundItemEntry {
    x: number
    y: number
    item_id: number
    template_id: number
    name: string
    age_seconds: number
}

export interface AdminListMapGroundItemsData {
    items: AdminMapGroundItemEntry[]
    count: number
    map_name?: string
}

export interface AdminRemoveGroundItemData {
    removed: boolean
    map_name?: string
}

// -- Guild Actions --
export interface AdminGuildActionData {
    action: string
    guild_name: string
    target_player?: string
}

// -- Message Player --
export interface AdminMessagePlayerData {
    player_name: string
    delivered: boolean
}

// -- Environment --
export interface AdminSetEnvironmentData {
    time_set: boolean
    weather_set: boolean
    maps_affected: number
}

// -- Shutdown --
export interface AdminShutdownServerData {
    countdown_seconds?: number
    reason?: string
    cancelled?: boolean
}

// -- Search Players --
export interface AdminSearchPlayerEntry {
    id: number
    name: string
    level: number
    map: string
    faction: number
    guild?: string
}

export interface AdminSearchPlayersData {
    query: string
    players: AdminSearchPlayerEntry[]
    count: number
}

// -- Parties --
export interface AdminPartyMemberEntry {
    player_id: number
    name: string
    level: number
    map: string
    is_leader: boolean
}

export interface AdminPartyEntry {
    id: number
    leader: number
    loot_mode: number
    exp_mode: number
    member_count: number
    members: AdminPartyMemberEntry[]
}

export interface AdminListPartiesData {
    parties: AdminPartyEntry[]
    count: number
}

// -- Player Skills/Spells/Quests --
export interface AdminPlayerSkillEntry {
    type: number
    type_name: string
    level: number
    experience: number
}

export interface AdminPlayerSpellEntry {
    spell_id: number
    name: string
    level: number
    total_casts: number
}

export interface AdminQuestObjective {
    description: string
    current: number
    required: number
    complete: boolean
}

export interface AdminPlayerQuestEntry {
    quest_id: number
    name: string
    status: string
    objectives: AdminQuestObjective[]
    elapsed_seconds?: number
    time_limit?: number
}

export interface AdminPlayerAppearance {
    hair_style: number
    hair_color: number
    skin_color: number
    underwear_color: number
}

// -- Inventory --
export interface AdminInventoryItemEntry {
    slot: number
    item_id: number
    name: string
    count: number
}

export interface AdminEquipmentItemEntry {
    slot: number
    item_id: number
    name: string
    durability?: number
    max_durability?: number
}

export interface AdminBankItemEntry {
    slot: number
    item_id: number
    name: string
    count: number
}

export interface AdminGetInventoryData {
    player_name: string
    gold: number
    inventory: AdminInventoryItemEntry[]
    equipment: AdminEquipmentItemEntry[]
    bank: AdminBankItemEntry[]
}

// -- Skill/Spell Modification --
export interface AdminModifySkillsData {
    player_name: string
    action: string
    skill_type?: number
    new_level?: number
}

export interface AdminModifySpellsData {
    player_name: string
    action: string
    spell_id?: number
}

// -- Quests --
export interface AdminGetPlayerQuestsData {
    player_name: string
    active_quests: AdminPlayerQuestEntry[]
    completed_quests: number[]
    completed_count: number
}

export interface AdminQuestActionData {
    player_name: string
    action: string
    quest_id: number
    result: string
}

// -- Effects --
export interface AdminRemoveEffectsData {
    player_name: string
    mode: string
    removed_count: number
}

// -- Accounts --
export interface AdminCreateAccountData {
    username: string
    account_id: number
}

export interface AdminChangePasswordData {
    username: string
}

export interface AdminSetAdminLevelData {
    username: string
    admin_level: number
    level_name: string
}

// -- Spawn Points --
export interface AdminSpawnPointEntry {
    npc_type: number
    npc_name: string
    center_x: number
    center_y: number
    radius: number
    max_count: number
    current_count: number
    respawn_time_ms: number
}

export interface AdminListSpawnPointsData {
    map_name: string
    spawn_points: AdminSpawnPointEntry[]
    count: number
}

// -- Spell Templates --
export interface AdminSpellTemplateEntry {
    id: number
    name: string
    category: string
    target_type: string
    element: string
    mana_cost: number
    cast_time_ms: number
    cooldown_ms: number
    level_requirement: number
}

export interface AdminListSpellTemplatesData {
    spells: AdminSpellTemplateEntry[]
    count: number
}

export interface AdminGetSpellTemplateData {
    [key: string]: unknown
}

// -- Maintenance Mode --
export interface AdminSetMaintenanceModeData {
    enabled: boolean
    message: string
}

// -- Character Management --
export interface AdminCreateCharacterData {
    username: string
    character_name: string
    character_id: number
}

export interface AdminDeleteCharacterData {
    username: string
    character_name: string
    deleted: boolean
}

// -- Maps --
export interface AdminMapEntry {
    id: number
    name: string
    width: number
    height: number
    player_count: number
    npc_count: number
    weather?: number
    weather_active?: boolean
}

export interface AdminListMapsData {
    maps: AdminMapEntry[]
    count: number
}

export interface AdminGetMapPlayerEntry {
    id: number
    name: string
    x: number
    y: number
    level: number
}

export interface AdminGetMapNpcEntry {
    entity_id: number
    template_id: number
    name: string
    x: number
    y: number
    hp: number
    max_hp: number
    level: number
}

export interface AdminGetMapData {
    name: string
    width: number
    height: number
    weather?: number
    weather_active?: boolean
    spawner_count?: number
    players?: AdminGetMapPlayerEntry[]
    npcs?: AdminGetMapNpcEntry[]
}

// -- Spawn NPC --
export interface AdminSpawnNpcData {
    spawned: boolean
}

// -- Kill NPC --
export interface AdminKillNpcData {
    npc_name: string
}

// -- Give Item --
export interface AdminGiveItemData {
    player_name: string
    item_name: string
    count: number
}

// -- Remove Item (from inventory) --
export interface AdminRemoveItemData {
    player_name: string
    item_name: string
}

// -- Guilds --
export interface AdminGuildEntry {
    id: number
    name: string
    tag: string
    member_count: number
    master_id: number
}

export interface AdminListGuildsData {
    guilds: AdminGuildEntry[]
    count: number
}

export interface AdminGuildMember {
    name: string
    rank: number
    online: boolean
    contribution?: number
}

export interface AdminGetGuildData {
    id: number
    name: string
    tag: string
    motd?: string
    members: AdminGuildMember[]
    member_count: number
}

// -- Account Detail --
export interface AdminGetAccountDetailData {
    username: string
    admin_level: number
    created_at?: string
    last_login?: string
    banned?: boolean
    ban_reason?: string
    characters: AdminCharacterEntry[]
}

// -- IP Bans --
export interface AdminIpBanEntry {
    ip: string
    reason: string
    banned_at?: string
}

export interface AdminManageIpBansData {
    action: string
    ip?: string
    banned_ips?: AdminIpBanEntry[]
}

// -- Performance Stats --
export interface AdminPerfTimingEntry {
    name: string
    importance: number
    status: string
    sample_count: number
    avg_ms: number
    min_ms: number
    max_ms: number
    p99_ms: number
}

export interface AdminPerfCounterEntry {
    name: string
    importance: number
    status: string
    total: number
    per_second: number
}

export interface AdminPerfStatsData {
    success: boolean
    enabled: boolean
    timing: AdminPerfTimingEntry[]
    counters: AdminPerfCounterEntry[]
    gauges: Record<string, number>
    gauge_statuses: Record<string, string>
    server_health: string
}

export interface AdminGetMapDataData {
    map_name: string
    width: number
    height: number
    data: string // base64-encoded AMD binary
}


// -- Game Config Files --
export interface AdminReadGameFileData {
    file: string
    content: string
}

export interface AdminWriteGameFileData {
    file: string
}
