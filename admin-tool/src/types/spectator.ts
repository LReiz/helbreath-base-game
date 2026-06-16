export interface SpectatorEntity {
    entityId: number
    type: 'player' | 'npc' | 'monster'
    name: string
    x: number
    y: number
    direction: number
    level: number
    hp: number
    maxHp: number
    isAlive: boolean
}

export interface SpectatorEnvironment {
    hour: number
    minute: number
    isDay: boolean
    weather: number
}

export interface SpectatorInitData {
    map_name: string
    width: number
    height: number
    weather: number
    players: Array<{
        entity_id: number
        type: 'player'
        name: string
        x: number
        y: number
        level: number
        hp: number
        max_hp: number
    }>
    npcs: Array<{
        entity_id: number
        type: 'npc'
        name: string
        template_id: number
        x: number
        y: number
        level: number
        hp: number
        max_hp: number
    }>
    hour: number
    minute: number
    is_day: boolean
}

export interface PositionUpdateData {
    entity_id: number
    x: number
    y: number
    direction: number
    is_running?: boolean
}

export interface NpcSpawnData {
    entity_id: number
    template_id: number
    sprite_id: number
    name: string
    x: number
    y: number
    direction: number
    hp: number
    max_hp: number
    level: number
}

export interface NpcMoveData {
    entity_id: number
    x: number
    y: number
    direction: number
}

export interface EntityDeathData {
    victim_id: number
    killer_id: number
    x: number
    y: number
}

export interface EntityHpUpdateData {
    entity_id: number
    hp: number
    hp_max: number
}
