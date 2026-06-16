import type { MapData } from './types'

const HEADER_SIZE = 256
const TILE_DATA_SIZE = 10

export function parseAmd(buffer: ArrayBuffer): MapData {
    const view = new DataView(buffer)
    const headerBytes = new Uint8Array(buffer, 0, HEADER_SIZE)
    const header = new TextDecoder('utf-8').decode(headerBytes)

    const sizeXMatch = header.match(/MAPSIZEX\s*=\s*(\d+)/)
    const sizeYMatch = header.match(/MAPSIZEY\s*=\s*(\d+)/)
    if (!sizeXMatch || !sizeYMatch) {
        throw new Error('Invalid AMD file: could not parse header')
    }

    const width = parseInt(sizeXMatch[1], 10)
    const height = parseInt(sizeYMatch[1], 10)

    const expectedSize = HEADER_SIZE + width * height * TILE_DATA_SIZE
    if (buffer.byteLength < expectedSize) {
        throw new Error(`Invalid AMD: expected ${expectedSize} bytes, got ${buffer.byteLength}`)
    }

    const size = width * height
    const tileSprites = new Uint16Array(size)
    const tileSpriteFrames = new Uint16Array(size)
    const objectSprites = new Uint16Array(size)
    const objectSpriteFrames = new Uint16Array(size)
    const flags = new Uint8Array(size)

    let dataOffset = HEADER_SIZE
    for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
            const i = y * width + x
            tileSprites[i] = view.getUint16(dataOffset, true)
            tileSpriteFrames[i] = view.getUint16(dataOffset + 2, true)
            objectSprites[i] = view.getUint16(dataOffset + 4, true)
            objectSpriteFrames[i] = view.getUint16(dataOffset + 6, true)
            flags[i] = view.getUint8(dataOffset + 8)
            dataOffset += TILE_DATA_SIZE
        }
    }

    return { width, height, tileSprites, tileSpriteFrames, objectSprites, objectSpriteFrames, flags }
}

export function base64ToArrayBuffer(base64: string): ArrayBuffer {
    const binary = atob(base64)
    const bytes = new Uint8Array(binary.length)
    for (let i = 0; i < binary.length; i++) {
        bytes[i] = binary.charCodeAt(i)
    }
    return bytes.buffer
}
