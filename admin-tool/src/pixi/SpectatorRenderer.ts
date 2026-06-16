import {
    Application,
    Container,
    Graphics,
    Sprite,
    Texture,
    RenderTexture,
    FederatedPointerEvent,
    Text,
    TextStyle,
} from 'pixi.js'
import { TILE_SIZE, CHUNK_TILES } from '@/formats/types'
import type { MapData } from '@/formats/types'
import type { SpectatorEntity } from '@/types/spectator'

export type TileTextureResolver = (spriteId: number, frame: number) => Texture | null
export type PivotResolver = (spriteId: number, frame: number) => { x?: number; y?: number } | null

export interface SpectatorRendererOptions {
    container: HTMLElement
    onEntityClick?: (entityId: number) => void
    onEntityHover?: (entityId: number | null) => void
    onTileHover?: (x: number, y: number) => void
    onZoom?: (zoom: number) => void
    onPan?: (panX: number, panY: number) => void
}

interface EntityMarker {
    graphics: Graphics
    label: Text
    entityId: number
    tileX: number
    tileY: number
}

interface ChunkData {
    sprite: Sprite
    texture: RenderTexture
}

const ENTITY_COLORS: Record<string, number> = {
    player: 0x22c55e,
    npc: 0x3b82f6,
    monster: 0xef4444,
    dead: 0x6b7280,
}

const MARKER_RADIUS = 6

export class SpectatorRenderer {
    private app: Application
    private container: HTMLElement
    private mapWidth = 0
    private mapHeight = 0

    // Display layers
    private worldContainer: Container
    private chunkContainer: Container
    private entityContainer: Container

    // Map data for lazy chunk rendering
    private mapData: MapData | null = null
    private tileTextureFn: TileTextureResolver | null = null
    private pivotFn: PivotResolver | null = null

    // Chunk cache (key = "cx,cy")
    private chunks = new Map<string, ChunkData>()

    // View state
    private _zoom = 1
    private _panX = 0
    private _panY = 0

    // Interaction
    private isPanning = false
    private hasDragged = false
    private lastMouseX = 0
    private lastMouseY = 0

    // Entity markers
    private markers = new Map<number, EntityMarker>()
    private hoveredMarkerId: number | null = null

    // Callbacks
    private onEntityClick?: (entityId: number) => void
    private onEntityHover?: (entityId: number | null) => void
    private onTileHover?: (x: number, y: number) => void
    private onZoom?: (zoom: number) => void
    private onPan?: (panX: number, panY: number) => void

    // Label style
    private labelStyle = new TextStyle({
        fontSize: 11,
        fill: 0xffffff,
        fontFamily: 'monospace',
        stroke: { color: 0x000000, width: 2 },
    })

    constructor(options: SpectatorRendererOptions) {
        this.container = options.container
        this.onEntityClick = options.onEntityClick
        this.onEntityHover = options.onEntityHover
        this.onTileHover = options.onTileHover
        this.onZoom = options.onZoom
        this.onPan = options.onPan

        this.app = new Application()

        this.worldContainer = new Container()
        this.chunkContainer = new Container()
        this.entityContainer = new Container()

        this.worldContainer.addChild(this.chunkContainer)
        this.worldContainer.addChild(this.entityContainer)
    }

    async init(): Promise<void> {
        await this.app.init({
            resizeTo: this.container,
            backgroundColor: 0x1a1a2e,
            antialias: false,
            roundPixels: true,
            resolution: window.devicePixelRatio || 1,
            autoDensity: true,
        })

        this.container.appendChild(this.app.canvas)
        this.app.stage.addChild(this.worldContainer)

        this.app.stage.eventMode = 'static'
        this.app.stage.hitArea = this.app.screen

        this.app.stage.on('pointermove', this.handlePointerMove.bind(this))
        this.app.stage.on('pointerdown', this.handlePointerDown.bind(this))
        this.app.stage.on('pointerup', this.handlePointerUp.bind(this))
        this.app.stage.on('pointerupoutside', this.handlePointerUp.bind(this))
        this.app.stage.on('wheel', this.handleWheel.bind(this))

        window.addEventListener('resize', () => {
            this.app.resize()
            this.updateView()
        })

        this.worldContainer.eventMode = 'static'
    }

    // --- Map data ---

    setMapData(
        data: MapData,
        tileTextureFn: TileTextureResolver,
        pivotFn: PivotResolver,
    ): void {
        this.clearChunks()
        this.mapWidth = data.width
        this.mapHeight = data.height
        this.mapData = data
        this.tileTextureFn = tileTextureFn
        this.pivotFn = pivotFn
        this.updateVisibleChunks()
    }

    /** Destroy all cached chunks and re-render visible ones (e.g. after new spritesheets load). */
    invalidateChunks(): void {
        this.clearChunks()
        this.updateVisibleChunks()
    }

    private clearChunks(): void {
        for (const chunk of this.chunks.values()) {
            this.chunkContainer.removeChild(chunk.sprite)
            chunk.texture.destroy(true)
            chunk.sprite.destroy()
        }
        this.chunks.clear()
    }

    // --- Chunk rendering ---

    private getVisibleChunkRange(): { minCX: number; minCY: number; maxCX: number; maxCY: number } {
        if (!this.app?.screen) return { minCX: 0, minCY: 0, maxCX: 0, maxCY: 0 }

        const screenW = this.app.screen.width
        const screenH = this.app.screen.height

        const topLeft = this.screenToTile(0, 0)
        const bottomRight = this.screenToTile(screenW, screenH)

        const maxCX = Math.ceil(this.mapWidth / CHUNK_TILES) - 1
        const maxCY = Math.ceil(this.mapHeight / CHUNK_TILES) - 1

        return {
            minCX: Math.max(0, Math.floor(topLeft.x / CHUNK_TILES) - 1),
            minCY: Math.max(0, Math.floor(topLeft.y / CHUNK_TILES) - 1),
            maxCX: Math.min(maxCX, Math.floor(bottomRight.x / CHUNK_TILES) + 1),
            maxCY: Math.min(maxCY, Math.floor(bottomRight.y / CHUNK_TILES) + 1),
        }
    }

    private updateVisibleChunks(): void {
        if (!this.mapData || !this.tileTextureFn) return

        const { minCX, minCY, maxCX, maxCY } = this.getVisibleChunkRange()

        for (let cy = minCY; cy <= maxCY; cy++) {
            for (let cx = minCX; cx <= maxCX; cx++) {
                const key = `${cx},${cy}`
                if (!this.chunks.has(key)) {
                    this.bakeChunk(cx, cy, key)
                }
            }
        }
    }

    private bakeChunk(cx: number, cy: number, key: string): void {
        if (!this.mapData || !this.tileTextureFn) return

        const startX = cx * CHUNK_TILES
        const startY = cy * CHUNK_TILES
        const endX = Math.min(startX + CHUNK_TILES, this.mapWidth)
        const endY = Math.min(startY + CHUNK_TILES, this.mapHeight)

        const tempContainer = new Container()

        for (let y = startY; y < endY; y++) {
            for (let x = startX; x < endX; x++) {
                const i = y * this.mapData.width + x
                const tileSprite = this.mapData.tileSprites[i]
                const tileSpriteFrame = this.mapData.tileSpriteFrames[i]
                const objectSprite = this.mapData.objectSprites[i]
                const objectSpriteFrame = this.mapData.objectSpriteFrames[i]

                const tileTex = this.tileTextureFn(tileSprite, tileSpriteFrame)
                if (tileTex) {
                    const s = new Sprite(tileTex)
                    s.x = (x - startX) * TILE_SIZE
                    s.y = (y - startY) * TILE_SIZE
                    tempContainer.addChild(s)
                }

                if (objectSprite > 0) {
                    const objTex = this.tileTextureFn(objectSprite, objectSpriteFrame)
                    if (objTex) {
                        const s = new Sprite(objTex)
                        const pivot = this.pivotFn?.(objectSprite, objectSpriteFrame)
                        s.x = (x - startX) * TILE_SIZE + (pivot?.x ?? 0)
                        s.y = (y - startY) * TILE_SIZE + (pivot?.y ?? 0)
                        tempContainer.addChild(s)
                    }
                }
            }
        }

        const chunkW = (endX - startX) * TILE_SIZE
        const chunkH = (endY - startY) * TILE_SIZE
        const renderTexture = RenderTexture.create({ width: chunkW, height: chunkH })
        this.app.renderer.render({ container: tempContainer, target: renderTexture, clear: true })

        // Destroy temp sprites
        tempContainer.destroy({ children: true })

        const chunkSprite = new Sprite(renderTexture)
        chunkSprite.x = startX * TILE_SIZE
        chunkSprite.y = startY * TILE_SIZE
        this.chunkContainer.addChild(chunkSprite)

        this.chunks.set(key, { sprite: chunkSprite, texture: renderTexture })
    }

    // --- Entity markers ---

    updateEntities(entities: Map<number, SpectatorEntity>): void {
        // Remove markers for entities no longer present
        for (const [id, marker] of this.markers) {
            if (!entities.has(id)) {
                this.entityContainer.removeChild(marker.graphics)
                this.entityContainer.removeChild(marker.label)
                marker.graphics.destroy()
                marker.label.destroy()
                this.markers.delete(id)
            }
        }

        // Add or update markers
        for (const [id, entity] of entities) {
            let marker = this.markers.get(id)
            const color = entity.isAlive
                ? (ENTITY_COLORS[entity.type] ?? ENTITY_COLORS.npc)
                : ENTITY_COLORS.dead

            if (!marker) {
                const graphics = new Graphics()
                const label = new Text({ text: entity.name, style: this.labelStyle })
                label.anchor.set(0.5, 1)
                label.visible = false

                this.entityContainer.addChild(graphics)
                this.entityContainer.addChild(label)

                marker = {
                    graphics,
                    label,
                    entityId: id,
                    tileX: entity.x,
                    tileY: entity.y,
                }
                this.markers.set(id, marker)
            }

            // Update position
            const px = entity.x * TILE_SIZE + TILE_SIZE / 2
            const py = entity.y * TILE_SIZE + TILE_SIZE / 2
            marker.tileX = entity.x
            marker.tileY = entity.y

            // Redraw circle
            marker.graphics.clear()
            marker.graphics.circle(0, 0, MARKER_RADIUS)
            marker.graphics.fill({ color })
            marker.graphics.stroke({ width: 1, color: 0x000000, alpha: 0.5 })
            marker.graphics.x = px
            marker.graphics.y = py

            // Update label
            marker.label.text = entity.name
            marker.label.x = px
            marker.label.y = py - MARKER_RADIUS - 2
            marker.label.visible = this.hoveredMarkerId === id
        }

        this.entityContainer.sortChildren()
    }

    // --- Camera ---

    get zoom(): number {
        return this._zoom
    }

    set zoom(value: number) {
        this._zoom = Math.max(0.05, Math.min(4, value))
        this.updateView()
    }

    get panX(): number {
        return this._panX
    }

    set panX(value: number) {
        this._panX = value
        this.updateView()
    }

    get panY(): number {
        return this._panY
    }

    set panY(value: number) {
        this._panY = value
        this.updateView()
    }

    centerOn(tileX: number, tileY: number): void {
        const screenCenterX = this.app.screen.width / 2
        const screenCenterY = this.app.screen.height / 2

        this._panX = screenCenterX - tileX * TILE_SIZE * this._zoom
        this._panY = screenCenterY - tileY * TILE_SIZE * this._zoom
        this.updateView()
    }

    get mapSize(): { width: number; height: number } {
        return { width: this.mapWidth, height: this.mapHeight }
    }

    screenToTile(screenX: number, screenY: number): { x: number; y: number } {
        const worldX = (screenX - this._panX) / this._zoom
        const worldY = (screenY - this._panY) / this._zoom
        return {
            x: Math.floor(worldX / TILE_SIZE),
            y: Math.floor(worldY / TILE_SIZE),
        }
    }

    tileToScreen(tileX: number, tileY: number): { x: number; y: number } {
        return {
            x: tileX * TILE_SIZE * this._zoom + this._panX,
            y: tileY * TILE_SIZE * this._zoom + this._panY,
        }
    }

    // --- View transform ---

    private updateView(): void {
        if (!this.worldContainer?.scale || !this.app?.stage) return
        this.worldContainer.scale.set(this._zoom)
        this.worldContainer.x = this._panX
        this.worldContainer.y = this._panY
        this.updateVisibleChunks()
    }

    // --- Hit testing ---

    private findEntityAt(screenX: number, screenY: number): number | null {
        const worldX = (screenX - this._panX) / this._zoom
        const worldY = (screenY - this._panY) / this._zoom
        const hitRadius = MARKER_RADIUS / this._zoom + 4

        let closest: number | null = null
        let closestDist = Infinity

        for (const [id, marker] of this.markers) {
            const mx = marker.tileX * TILE_SIZE + TILE_SIZE / 2
            const my = marker.tileY * TILE_SIZE + TILE_SIZE / 2
            const dx = worldX - mx
            const dy = worldY - my
            const dist = Math.sqrt(dx * dx + dy * dy)

            if (dist < hitRadius && dist < closestDist) {
                closest = id
                closestDist = dist
            }
        }

        return closest
    }

    // --- Event handlers ---

    private handlePointerMove(event: FederatedPointerEvent): void {
        const { x, y } = event.global

        if (this.isPanning) {
            const dx = x - this.lastMouseX
            const dy = y - this.lastMouseY
            if (Math.abs(dx) > 2 || Math.abs(dy) > 2) {
                this.hasDragged = true
            }
            this._panX += dx
            this._panY += dy
            this.updateView()
            this.onPan?.(this._panX, this._panY)
        } else {
            const tile = this.screenToTile(x, y)
            this.onTileHover?.(tile.x, tile.y)

            // Entity hover detection
            const entityId = this.findEntityAt(x, y)
            if (entityId !== this.hoveredMarkerId) {
                if (this.hoveredMarkerId !== null) {
                    const old = this.markers.get(this.hoveredMarkerId)
                    if (old) old.label.visible = false
                }
                this.hoveredMarkerId = entityId
                if (entityId !== null) {
                    const marker = this.markers.get(entityId)
                    if (marker) marker.label.visible = true
                }
                this.onEntityHover?.(entityId)
            }
        }

        this.lastMouseX = x
        this.lastMouseY = y
    }

    private handlePointerDown(event: FederatedPointerEvent): void {
        const { x, y } = event.global
        this.lastMouseX = x
        this.lastMouseY = y

        if (event.button === 0 || event.button === 1) {
            this.isPanning = true
            this.hasDragged = false
        }
    }

    private handlePointerUp(event: FederatedPointerEvent): void {
        if (this.isPanning && !this.hasDragged && event.button === 0) {
            const { x, y } = event.global
            const entityId = this.findEntityAt(x, y)
            if (entityId !== null) {
                this.onEntityClick?.(entityId)
            }
        }
        this.isPanning = false
        this.hasDragged = false
    }

    private handleWheel(event: WheelEvent): void {
        event.preventDefault()

        if (!this.worldContainer?.scale || !this.app?.canvas) return

        const rect = this.app.canvas.getBoundingClientRect()
        const mouseX = event.clientX - rect.left
        const mouseY = event.clientY - rect.top

        const worldX = (mouseX - this._panX) / this._zoom
        const worldY = (mouseY - this._panY) / this._zoom

        const zoomDelta = event.deltaY > 0 ? 0.9 : 1.1
        this._zoom = Math.max(0.05, Math.min(4, this._zoom * zoomDelta))

        this._panX = mouseX - worldX * this._zoom
        this._panY = mouseY - worldY * this._zoom

        this.updateView()
        this.onZoom?.(this._zoom)
        this.onPan?.(this._panX, this._panY)
    }

    // --- Cleanup ---

    destroy(): void {
        this.clearChunks()
        for (const marker of this.markers.values()) {
            marker.graphics.destroy()
            marker.label.destroy()
        }
        this.markers.clear()
        this.app.destroy(true)
    }
}
