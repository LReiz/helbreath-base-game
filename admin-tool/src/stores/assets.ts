import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { Assets, Texture as PixiTexture, Rectangle } from 'pixi.js'

export interface AtlasEntry {
    image: string
    frame: { x: number; y: number; w: number; h: number }
    pivot?: { x: number; y: number }
}

export interface TileAtlas {
    tiles: Record<string, AtlasEntry>
    spritesheets: string[]
}

function yieldToMain(): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, 0))
}

export const useAssetsStore = defineStore('assets', () => {
    const atlas = ref<TileAtlas | null>(null)
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const baseTextures = ref<Map<string, any>>(new Map())
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const frameTextures = ref<Map<string, any>>(new Map())
    const loading = ref(false)
    const error = ref<string | null>(null)
    const loadProgress = ref(0)
    const loadingStatus = ref<string>('')

    const loadedSpritesheets = ref<Set<string>>(new Set())
    const loadingSpritesheets = ref<Set<string>>(new Set())

    const spritesheetIndex = ref<Map<string, Array<[string, AtlasEntry]>>>(new Map())
    const spriteIdToImages = ref<Map<number, Set<string>>>(new Map())
    const spriteFrameToKey = ref<Map<string, string>>(new Map())

    const isLoaded = computed(() => atlas.value !== null && !loading.value)

    async function loadAtlas(): Promise<void> {
        if (loading.value || atlas.value) return

        loading.value = true
        error.value = null
        loadingStatus.value = 'Fetching atlas...'

        try {
            const response = await fetch('assets/atlas.json')
            if (!response.ok) {
                throw new Error(`Failed to load atlas: ${response.statusText}`)
            }

            loadingStatus.value = 'Parsing atlas JSON...'
            await yieldToMain()

            const loadedAtlas: TileAtlas = await response.json()
            atlas.value = loadedAtlas

            loadingStatus.value = 'Building indexes...'
            await yieldToMain()

            const entries = Object.entries(loadedAtlas.tiles)
            const totalEntries = entries.length
            const CHUNK_SIZE = 50000

            const imgIndex = new Map<string, Array<[string, AtlasEntry]>>()
            const spriteIndex = new Map<number, Set<string>>()
            const frameIndex = new Map<string, string>()

            for (let i = 0; i < totalEntries; i += CHUNK_SIZE) {
                const chunk = entries.slice(i, i + CHUNK_SIZE)

                for (const [key, entry] of chunk) {
                    const list = imgIndex.get(entry.image)
                    if (list) {
                        list.push([key, entry])
                    } else {
                        imgIndex.set(entry.image, [[key, entry]])
                    }

                    const match = key.match(/^(.+)_(\d+)_(\d+)$/)
                    if (match) {
                        const spriteId = parseInt(match[2], 10)
                        const frame = parseInt(match[3], 10)

                        const imgSet = spriteIndex.get(spriteId)
                        if (imgSet) {
                            imgSet.add(entry.image)
                        } else {
                            spriteIndex.set(spriteId, new Set([entry.image]))
                        }

                        frameIndex.set(`${spriteId}_${frame}`, key)
                    }
                }

                loadingStatus.value = `Building indexes... ${Math.min(i + CHUNK_SIZE, totalEntries)}/${totalEntries}`
                await yieldToMain()
            }

            spritesheetIndex.value = imgIndex
            spriteIdToImages.value = spriteIndex
            spriteFrameToKey.value = frameIndex

            console.log(`Atlas loaded: ${totalEntries} tiles, ${loadedAtlas.spritesheets.length} spritesheets, ${imgIndex.size} images indexed`)
            loadingStatus.value = ''
        } catch (err) {
            error.value = err instanceof Error ? err.message : 'Failed to load assets'
            console.error('Atlas loading error:', err)
        } finally {
            loading.value = false
        }
    }

    async function loadSpritesheet(imagePath: string): Promise<boolean> {
        if (loadedSpritesheets.value.has(imagePath)) return true
        if (loadingSpritesheets.value.has(imagePath)) {
            while (loadingSpritesheets.value.has(imagePath)) {
                await new Promise(resolve => setTimeout(resolve, 10))
            }
            return loadedSpritesheets.value.has(imagePath)
        }

        loadingSpritesheets.value.add(imagePath)

        try {
            const fullPath = `assets/${imagePath}`
            const texture = await Assets.load(fullPath) as PixiTexture
            baseTextures.value.set(imagePath, texture)

            const entries = spritesheetIndex.value.get(imagePath)
            if (entries) {
                const CHUNK_SIZE = 1000
                for (let i = 0; i < entries.length; i += CHUNK_SIZE) {
                    const chunk = entries.slice(i, i + CHUNK_SIZE)

                    for (const [key, entry] of chunk) {
                        if (!frameTextures.value.has(key)) {
                            try {
                                const frameTexture = new PixiTexture({
                                    source: texture.source,
                                    frame: new Rectangle(
                                        entry.frame.x,
                                        entry.frame.y,
                                        entry.frame.w,
                                        entry.frame.h
                                    ),
                                })
                                frameTextures.value.set(key, frameTexture)
                            } catch (err) {
                                console.warn(`Failed to create frame: ${key}`, err)
                            }
                        }
                    }

                    if (entries.length > CHUNK_SIZE) {
                        await yieldToMain()
                    }
                }
            }

            loadedSpritesheets.value.add(imagePath)
            return true
        } catch (err) {
            console.warn(`Failed to load spritesheet: ${imagePath}`, err)
            return false
        } finally {
            loadingSpritesheets.value.delete(imagePath)
        }
    }

    function getRequiredSpritesheets(spriteIds: Set<number>): Set<string> {
        const required = new Set<string>()
        for (const spriteId of spriteIds) {
            const images = spriteIdToImages.value.get(spriteId)
            if (images) {
                for (const img of images) {
                    required.add(img)
                }
            }
        }
        return required
    }

    async function loadSpritesForIds(spriteIds: Set<number>, onProgress?: (loaded: number, total: number) => void): Promise<void> {
        if (!atlas.value) return

        const required = getRequiredSpritesheets(spriteIds)
        const toLoad = Array.from(required).filter(img => !loadedSpritesheets.value.has(img))

        if (toLoad.length === 0) return

        console.log(`Loading ${toLoad.length} spritesheets for ${spriteIds.size} sprite IDs...`)
        loading.value = true
        loadProgress.value = 0

        try {
            for (let i = 0; i < toLoad.length; i++) {
                loadingStatus.value = `Loading spritesheet ${i + 1}/${toLoad.length}...`
                await loadSpritesheet(toLoad[i])
                loadProgress.value = (i + 1) / toLoad.length
                onProgress?.(i + 1, toLoad.length)
            }

            console.log(`Finished loading ${toLoad.length} spritesheets`)
            loadingStatus.value = ''
        } finally {
            loading.value = false
        }
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    function getTileTexture(spriteId: number, frame: number): any {
        const key = spriteFrameToKey.value.get(`${spriteId}_${frame}`)
        if (key) {
            return frameTextures.value.get(key)
        }
        return undefined
    }

    function getAtlasEntry(spriteId: number, frame: number): AtlasEntry | null {
        if (!atlas.value) return null
        const key = spriteFrameToKey.value.get(`${spriteId}_${frame}`)
        if (key) {
            return atlas.value.tiles[key] ?? null
        }
        return null
    }

    return {
        atlas,
        baseTextures,
        frameTextures,
        loading,
        error,
        loadProgress,
        loadingStatus,
        loadedSpritesheets,
        spriteFrameToKey,
        isLoaded,
        loadAtlas,
        loadSpritesheet,
        loadSpritesForIds,
        getTileTexture,
        getAtlasEntry,
    }
})
