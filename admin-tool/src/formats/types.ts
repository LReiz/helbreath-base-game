export const TILE_SIZE = 32
export const CHUNK_TILES = 32
export const CHUNK_PIXEL_SIZE = CHUNK_TILES * TILE_SIZE // 1024

export enum TileFlags {
    NONE = 0,
    BLOCKED = 0x80,
    TELEPORT = 0x40,
    FARMING = 0x20,
    BUILDABLE = 0x10,
}

export interface TileData {
    tileSprite: number
    tileSpriteFrame: number
    objectSprite: number
    objectSpriteFrame: number
    blocked: boolean
    teleport: boolean
    farming: boolean
    buildable: boolean
}

/** Flat typed-array storage for map tile data. ~9 bytes per tile vs ~100+ bytes per JS object. */
export interface MapData {
    width: number
    height: number
    tileSprites: Uint16Array
    tileSpriteFrames: Uint16Array
    objectSprites: Uint16Array
    objectSpriteFrames: Uint16Array
    flags: Uint8Array
}

/** Read a single tile from flat MapData (for non-hot code paths). */
export function getTile(data: MapData, x: number, y: number): TileData {
    const i = y * data.width + x
    const f = data.flags[i]
    return {
        tileSprite: data.tileSprites[i],
        tileSpriteFrame: data.tileSpriteFrames[i],
        objectSprite: data.objectSprites[i],
        objectSpriteFrame: data.objectSpriteFrames[i],
        blocked: (f & TileFlags.BLOCKED) !== 0,
        teleport: (f & TileFlags.TELEPORT) !== 0,
        farming: (f & TileFlags.FARMING) !== 0,
        buildable: (f & TileFlags.BUILDABLE) !== 0,
    }
}
