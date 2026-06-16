import { ref, shallowRef, watch, onMounted, onUnmounted, type Ref } from 'vue'
import { SpectatorRenderer } from '@/pixi/SpectatorRenderer'
import { useSpectatorStore } from '@/stores/spectator'
import { useAssetsStore } from '@/stores/assets'

export function useSpectator(containerRef: Ref<HTMLElement | null>) {
    const spectatorStore = useSpectatorStore()
    const assetsStore = useAssetsStore()

    const renderer = shallowRef<SpectatorRenderer | null>(null)
    const isInitialized = ref(false)
    const cursorTile = ref<{ x: number; y: number } | null>(null)

    async function initRenderer(): Promise<void> {
        if (!containerRef.value || isInitialized.value) return

        renderer.value = new SpectatorRenderer({
            container: containerRef.value,
            onEntityClick: (id) => spectatorStore.selectEntity(id),
            onEntityHover: (id) => spectatorStore.hoverEntity(id),
            onTileHover: (x, y) => { cursorTile.value = { x, y } },
        })

        await renderer.value.init()
        isInitialized.value = true

        if (!assetsStore.isLoaded) {
            await assetsStore.loadAtlas()
        }
    }

    async function renderMap(): Promise<void> {
        if (!renderer.value || !spectatorStore.mapData) return

        const data = spectatorStore.mapData
        const size = data.width * data.height

        // Collect unique sprite IDs from flat arrays
        const spriteIds = new Set<number>()
        for (let i = 0; i < size; i++) {
            spriteIds.add(data.tileSprites[i])
            if (data.objectSprites[i] > 0) spriteIds.add(data.objectSprites[i])
        }

        // Load required spritesheets
        await assetsStore.loadSpritesForIds(spriteIds)

        // Pass map data + texture resolvers to renderer for lazy chunk rendering
        renderer.value.setMapData(
            data,
            (id, frame) => assetsStore.getTileTexture(id, frame),
            (id, frame) => assetsStore.getAtlasEntry(id, frame)?.pivot ?? null,
        )

        renderer.value.centerOn(data.width / 2, data.height / 2)
    }

    // Render when mapData changes
    watch(() => spectatorStore.mapData, async (data) => {
        if (data && isInitialized.value) {
            await renderMap()
        }
    })

    // Update entity markers when entities change
    let entityUpdateScheduled = false
    watch(() => spectatorStore.entities, () => {
        if (!entityUpdateScheduled && renderer.value) {
            entityUpdateScheduled = true
            requestAnimationFrame(() => {
                renderer.value?.updateEntities(spectatorStore.entities)
                entityUpdateScheduled = false
            })
        }
    }, { deep: true })

    // Re-render chunks when new spritesheets load
    let assetRenderTimeout: ReturnType<typeof setTimeout> | null = null
    watch(() => assetsStore.loadedSpritesheets.size, () => {
        if (isInitialized.value && spectatorStore.mapData && !assetsStore.loading) {
            if (assetRenderTimeout) clearTimeout(assetRenderTimeout)
            assetRenderTimeout = setTimeout(() => {
                assetRenderTimeout = null
                renderer.value?.invalidateChunks()
            }, 100)
        }
    })

    onMounted(async () => {
        await initRenderer()
    })

    onUnmounted(() => {
        if (assetRenderTimeout) clearTimeout(assetRenderTimeout)
        spectatorStore.unsubscribe()
        renderer.value?.destroy()
        renderer.value = null
    })

    return {
        renderer,
        isInitialized,
        cursorTile,
        renderMap,
    }
}
