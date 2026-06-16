<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useTemplatesStore } from '@/stores/templates'

const templates = useTemplatesStore()
const activeTab = ref<'items' | 'npcs' | 'spells'>('items')
const copiedId = ref<number | null>(null)

onMounted(() => {
    if (templates.items.length === 0) templates.fetchItems()
    if (templates.npcs.length === 0) templates.fetchNpcs()
    if (templates.spells.length === 0) templates.fetchSpells()
})

async function copyId(id: number) {
    try {
        await navigator.clipboard.writeText(String(id))
        copiedId.value = id
        setTimeout(() => { copiedId.value = null }, 1500)
    } catch {
        // ignore
    }
}
</script>

<template>
    <div class="flex h-full flex-col">
        <!-- Tab bar -->
        <div class="flex items-center gap-1 border-b border-border px-3 py-2">
            <button
                :class="[
                    'rounded px-3 py-1 text-xs font-bold transition-colors',
                    activeTab === 'items' ? 'bg-accent text-white' : 'text-text-secondary hover:bg-bg-hover',
                ]"
                @click="activeTab = 'items'"
            >
                Items
            </button>
            <button
                :class="[
                    'rounded px-3 py-1 text-xs font-bold transition-colors',
                    activeTab === 'npcs' ? 'bg-accent text-white' : 'text-text-secondary hover:bg-bg-hover',
                ]"
                @click="activeTab = 'npcs'"
            >
                NPCs
            </button>
            <button
                :class="[
                    'rounded px-3 py-1 text-xs font-bold transition-colors',
                    activeTab === 'spells' ? 'bg-accent text-white' : 'text-text-secondary hover:bg-bg-hover',
                ]"
                @click="activeTab = 'spells'"
            >
                Spells
            </button>
            <div class="flex-1" />
            <input
                v-if="activeTab === 'items'"
                v-model="templates.itemQuery"
                type="text"
                placeholder="Search items..."
                data-1p-ignore
                class="w-48 rounded border border-border bg-bg-primary px-2 py-0.5 text-xs text-text-primary placeholder-text-dim outline-none focus:border-accent"
            />
            <input
                v-else-if="activeTab === 'npcs'"
                v-model="templates.npcQuery"
                type="text"
                placeholder="Search NPCs..."
                data-1p-ignore
                class="w-48 rounded border border-border bg-bg-primary px-2 py-0.5 text-xs text-text-primary placeholder-text-dim outline-none focus:border-accent"
            />
            <input
                v-else
                v-model="templates.spellQuery"
                type="text"
                placeholder="Search spells..."
                data-1p-ignore
                class="w-48 rounded border border-border bg-bg-primary px-2 py-0.5 text-xs text-text-primary placeholder-text-dim outline-none focus:border-accent"
            />
        </div>

        <!-- Loading -->
        <div v-if="templates.loading" class="flex-1 flex items-center justify-center text-text-dim text-xs">
            Loading...
        </div>

        <!-- Items table -->
        <div v-else-if="activeTab === 'items'" class="flex-1 overflow-auto">
            <table class="w-full text-xs">
                <thead class="sticky top-0 bg-bg-secondary">
                    <tr class="border-b border-border text-left text-text-dim">
                        <th class="px-3 py-1.5">ID</th>
                        <th class="px-3 py-1.5">Name</th>
                        <th class="px-3 py-1.5">Type</th>
                        <th class="px-3 py-1.5">Equip Pos</th>
                    </tr>
                </thead>
                <tbody>
                    <tr
                        v-for="item in templates.filteredItems"
                        :key="item.templateId"
                        class="cursor-pointer border-b border-border/50 text-text-primary hover:bg-bg-hover transition-colors"
                        @click="copyId(item.templateId)"
                    >
                        <td class="px-3 py-1 font-mono text-text-dim">
                            {{ item.templateId }}
                            <span v-if="copiedId === item.templateId" class="ml-1 text-success">copied</span>
                        </td>
                        <td class="px-3 py-1">{{ item.name }}</td>
                        <td class="px-3 py-1 text-text-secondary">{{ item.type }}</td>
                        <td class="px-3 py-1 text-text-secondary">{{ item.equipPos }}</td>
                    </tr>
                    <tr v-if="templates.filteredItems.length === 0">
                        <td colspan="4" class="px-3 py-4 text-center text-text-dim">
                            {{ templates.items.length === 0 ? 'No item templates loaded' : 'No matches' }}
                        </td>
                    </tr>
                </tbody>
            </table>
        </div>

        <!-- NPCs table -->
        <div v-else-if="activeTab === 'npcs'" class="flex-1 overflow-auto">
            <table class="w-full text-xs">
                <thead class="sticky top-0 bg-bg-secondary">
                    <tr class="border-b border-border text-left text-text-dim">
                        <th class="px-3 py-1.5">ID</th>
                        <th class="px-3 py-1.5">Name</th>
                        <th class="px-3 py-1.5">Type</th>
                        <th class="px-3 py-1.5">Level</th>
                    </tr>
                </thead>
                <tbody>
                    <tr
                        v-for="npc in templates.filteredNpcs"
                        :key="npc.npcId"
                        class="cursor-pointer border-b border-border/50 text-text-primary hover:bg-bg-hover transition-colors"
                        @click="copyId(npc.npcId)"
                    >
                        <td class="px-3 py-1 font-mono text-text-dim">
                            {{ npc.npcId }}
                            <span v-if="copiedId === npc.npcId" class="ml-1 text-success">copied</span>
                        </td>
                        <td class="px-3 py-1">{{ npc.name }}</td>
                        <td class="px-3 py-1 text-text-secondary">{{ npc.type }}</td>
                        <td class="px-3 py-1 text-text-secondary">{{ npc.level }}</td>
                    </tr>
                    <tr v-if="templates.filteredNpcs.length === 0">
                        <td colspan="4" class="px-3 py-4 text-center text-text-dim">
                            {{ templates.npcs.length === 0 ? 'No NPC templates loaded' : 'No matches' }}
                        </td>
                    </tr>
                </tbody>
            </table>
        </div>

        <!-- Spells table -->
        <div v-else class="flex-1 overflow-auto">
            <table class="w-full text-xs">
                <thead class="sticky top-0 bg-bg-secondary">
                    <tr class="border-b border-border text-left text-text-dim">
                        <th class="px-3 py-1.5">ID</th>
                        <th class="px-3 py-1.5">Name</th>
                        <th class="px-3 py-1.5">Category</th>
                        <th class="px-3 py-1.5">Target</th>
                        <th class="px-3 py-1.5">Element</th>
                        <th class="px-3 py-1.5">Mana</th>
                        <th class="px-3 py-1.5">Level Req</th>
                    </tr>
                </thead>
                <tbody>
                    <tr
                        v-for="spell in templates.filteredSpells"
                        :key="spell.id"
                        class="cursor-pointer border-b border-border/50 text-text-primary hover:bg-bg-hover transition-colors"
                        @click="copyId(spell.id)"
                    >
                        <td class="px-3 py-1 font-mono text-text-dim">
                            {{ spell.id }}
                            <span v-if="copiedId === spell.id" class="ml-1 text-success">copied</span>
                        </td>
                        <td class="px-3 py-1">{{ spell.name }}</td>
                        <td class="px-3 py-1 text-text-secondary">{{ spell.category }}</td>
                        <td class="px-3 py-1 text-text-secondary">{{ spell.targetType }}</td>
                        <td class="px-3 py-1 text-text-secondary">{{ spell.element }}</td>
                        <td class="px-3 py-1 text-text-secondary">{{ spell.manaCost }}</td>
                        <td class="px-3 py-1 text-text-secondary">{{ spell.levelRequirement }}</td>
                    </tr>
                    <tr v-if="templates.filteredSpells.length === 0">
                        <td colspan="7" class="px-3 py-4 text-center text-text-dim">
                            {{ templates.spells.length === 0 ? 'No spell templates loaded' : 'No matches' }}
                        </td>
                    </tr>
                </tbody>
            </table>
        </div>
    </div>
</template>
