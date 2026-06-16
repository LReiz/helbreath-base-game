import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { useConnectionStore } from '@/stores/connection'
import {
    makeAdminListItemTemplates,
    makeAdminListNpcTemplates,
    makeAdminGetItemTemplate,
    makeAdminGetNpcTemplate,
    makeAdminListSpellTemplates,
    makeAdminGetSpellTemplate,
} from '@/protocol/messages'
import type { ItemTemplate, NpcTemplate, SpellTemplate } from '@/types/admin'
import type {
    AdminListItemTemplatesData,
    AdminListNpcTemplatesData,
    AdminGetItemTemplateData,
    AdminGetNpcTemplateData,
    AdminListSpellTemplatesData,
    AdminGetSpellTemplateData,
} from '@/types/protocol'

export const useTemplatesStore = defineStore('templates', () => {
    const items = ref<ItemTemplate[]>([])
    const npcs = ref<NpcTemplate[]>([])
    const spells = ref<SpellTemplate[]>([])
    const itemQuery = ref('')
    const npcQuery = ref('')
    const spellQuery = ref('')
    const loading = ref(false)

    const filteredItems = computed(() => {
        const q = itemQuery.value.toLowerCase()
        if (!q) return items.value
        return items.value.filter(i => i.name.toLowerCase().includes(q))
    })

    const filteredNpcs = computed(() => {
        const q = npcQuery.value.toLowerCase()
        if (!q) return npcs.value
        return npcs.value.filter(n => n.name.toLowerCase().includes(q))
    })

    const filteredSpells = computed(() => {
        const q = spellQuery.value.toLowerCase()
        if (!q) return spells.value
        return spells.value.filter(s => s.name.toLowerCase().includes(q) || s.category.toLowerCase().includes(q))
    })

    async function fetchItems(): Promise<void> {
        const connection = useConnectionStore()
        if (!connection.isConnected) return

        loading.value = true
        try {
            const msg = makeAdminListItemTemplates()
            const resp = await connection.sendRequest(msg.type, msg.data)
            const data = resp.data as unknown as AdminListItemTemplatesData

            items.value = data.items.map(i => ({
                templateId: i.id,
                name: i.name,
                type: i.type,
                equipPos: i.equip_pos,
                levelLimit: i.level_limit,
                price: i.price,
                weight: i.weight,
            }))
        } catch {
            // ignore
        } finally {
            loading.value = false
        }
    }

    async function fetchNpcs(): Promise<void> {
        const connection = useConnectionStore()
        if (!connection.isConnected) return

        loading.value = true
        try {
            const msg = makeAdminListNpcTemplates()
            const resp = await connection.sendRequest(msg.type, msg.data)
            const data = resp.data as unknown as AdminListNpcTemplatesData

            npcs.value = data.npcs.map(n => ({
                npcId: n.id,
                name: n.name,
                type: n.type,
                level: n.level,
                hp: n.hp,
                expReward: n.exp_reward,
                isBoss: n.is_boss,
                isAggressive: n.is_aggressive,
            }))
        } catch {
            // ignore
        } finally {
            loading.value = false
        }
    }

    async function getItemDetail(itemId?: number, itemName?: string): Promise<Record<string, unknown> | null> {
        const connection = useConnectionStore()
        if (!connection.isConnected) return null

        try {
            const msg = makeAdminGetItemTemplate(itemId, itemName)
            const resp = await connection.sendRequest(msg.type, msg.data)
            return resp.data as unknown as AdminGetItemTemplateData
        } catch {
            return null
        }
    }

    async function getNpcDetail(npcId?: number, npcName?: string): Promise<Record<string, unknown> | null> {
        const connection = useConnectionStore()
        if (!connection.isConnected) return null

        try {
            const msg = makeAdminGetNpcTemplate(npcId, npcName)
            const resp = await connection.sendRequest(msg.type, msg.data)
            return resp.data as unknown as AdminGetNpcTemplateData
        } catch {
            return null
        }
    }

    async function fetchSpells(): Promise<void> {
        const connection = useConnectionStore()
        if (!connection.isConnected) return

        loading.value = true
        try {
            const msg = makeAdminListSpellTemplates()
            const resp = await connection.sendRequest(msg.type, msg.data)
            const data = resp.data as unknown as AdminListSpellTemplatesData

            spells.value = data.spells.map(s => ({
                id: s.id,
                name: s.name,
                category: s.category,
                targetType: s.target_type,
                element: s.element,
                manaCost: s.mana_cost,
                castTimeMs: s.cast_time_ms,
                cooldownMs: s.cooldown_ms,
                levelRequirement: s.level_requirement,
            }))
        } catch {
            // ignore
        } finally {
            loading.value = false
        }
    }

    async function getSpellDetail(spellId?: number, spellName?: string): Promise<Record<string, unknown> | null> {
        const connection = useConnectionStore()
        if (!connection.isConnected) return null

        try {
            const msg = makeAdminGetSpellTemplate(spellId, spellName)
            const resp = await connection.sendRequest(msg.type, msg.data)
            return resp.data as unknown as AdminGetSpellTemplateData
        } catch {
            return null
        }
    }

    return {
        items,
        npcs,
        spells,
        itemQuery,
        npcQuery,
        spellQuery,
        loading,
        filteredItems,
        filteredNpcs,
        filteredSpells,
        fetchItems,
        fetchNpcs,
        fetchSpells,
        getItemDetail,
        getNpcDetail,
        getSpellDetail,
    }
})
