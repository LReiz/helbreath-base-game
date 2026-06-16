import { defineStore } from 'pinia'
import { ref } from 'vue'
import { useConnectionStore } from '@/stores/connection'
import { makeAdminReadGameFile, makeAdminWriteGameFile } from '@/protocol/messages'

export const GAME_CONFIG_FILES = [
    'items', 'npcs', 'magic', 'skills', 'mining',
    'recipes', 'quests', 'fishing', 'build_recipes',
] as const

export type GameConfigFile = typeof GAME_CONFIG_FILES[number]

interface FileState {
    raw: string
    loading: boolean
    saving: boolean
    error: string | null
}

export const useGameConfigsStore = defineStore('gameConfigs', () => {
    const files = ref<Record<string, FileState>>({})

    function ensureState(file: string): FileState {
        if (!files.value[file]) {
            files.value[file] = { raw: '', loading: false, saving: false, error: null }
        }
        return files.value[file]
    }

    async function fetchFile(file: string): Promise<void> {
        const connection = useConnectionStore()
        const state = ensureState(file)
        state.loading = true
        state.error = null
        try {
            const msg = makeAdminReadGameFile(file)
            const resp = await connection.sendRequest(msg.type, msg.data as Record<string, unknown>)
            const data = resp.data as { content: string }
            state.raw = data.content
        } catch (err) {
            state.error = err instanceof Error ? err.message : 'Failed to load file'
        } finally {
            state.loading = false
        }
    }

    async function saveFile(file: string, content: string): Promise<void> {
        const connection = useConnectionStore()
        const state = ensureState(file)
        state.saving = true
        state.error = null
        try {
            const msg = makeAdminWriteGameFile(file, content)
            await connection.sendRequest(msg.type, msg.data as Record<string, unknown>)
            state.raw = content
        } catch (err) {
            state.error = err instanceof Error ? err.message : 'Failed to save file'
            throw err
        } finally {
            state.saving = false
        }
    }

    return { files, ensureState, fetchFile, saveFile }
})
