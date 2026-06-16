<script setup lang="ts">
import { ref, computed, watch, onMounted, onUnmounted } from 'vue'
import * as yaml from 'js-yaml'
import { useGameConfigsStore } from '@/stores/gameConfigs'
import RecordList from '@/components/game-configs/RecordList.vue'
import RecordForm from '@/components/game-configs/RecordForm.vue'
import ItemEffectPanel from '@/components/game-configs/ItemEffectPanel.vue'

const props = defineProps<{ file: string }>()

const store = useGameConfigsStore()

type SubTab = 'raw' | 'form'
const subTab = ref<SubTab>('form')
const selectedIndex = ref<number | null>(null)

const toast = ref<string | null>(null)
let toastTimer: ReturnType<typeof setTimeout> | null = null

function showToast(msg: string) {
    toast.value = msg
    if (toastTimer) clearTimeout(toastTimer)
    toastTimer = setTimeout(() => { toast.value = null }, 3500)
}

onUnmounted(() => { if (toastTimer) clearTimeout(toastTimer) })

// --- Store state ---
const fileState = computed(() => store.ensureState(props.file))
const rawContent = computed(() => fileState.value.raw)

// --- Local editable raw string (for textarea) ---
const localRaw = ref('')
watch(rawContent, (v) => { localRaw.value = v }, { immediate: true })

// --- Parsed structure ---
const parseError = ref<string | null>(null)
const parsed = ref<Record<string, unknown> | null>(null)

watch(rawContent, (v) => {
    if (!v) { parsed.value = null; parseError.value = null; return }
    try {
        parsed.value = yaml.load(v) as Record<string, unknown>
        parseError.value = null
    } catch (e) {
        parseError.value = e instanceof Error ? e.message : 'YAML parse error'
        parsed.value = null
    }
}, { immediate: true })

// --- Extract records + extras from parsed ---
interface Extracted {
    arrayKey: string
    records: Record<string, unknown>[]
    extras: Record<string, unknown>
}

const extracted = computed<Extracted>(() => {
    if (!parsed.value) return { arrayKey: '', records: [], extras: {} }
    const extras: Record<string, unknown> = {}
    let arrayKey = ''
    let records: Record<string, unknown>[] = []
    for (const [k, v] of Object.entries(parsed.value)) {
        if (Array.isArray(v)) {
            arrayKey = k
            records = v as Record<string, unknown>[]
        } else {
            extras[k] = v
        }
    }
    return { arrayKey, records, extras }
})

const selectedRecord = computed(() =>
    selectedIndex.value !== null ? extracted.value.records[selectedIndex.value] ?? null : null,
)

// Reset selection when file changes
watch(() => props.file, () => { selectedIndex.value = null })

// --- Load on mount ---
onMounted(() => {
    if (!fileState.value.raw && !fileState.value.loading) {
        store.fetchFile(props.file)
    }
})

// --- Save handlers ---
async function saveRaw() {
    try {
        await store.saveFile(props.file, localRaw.value)
        showToast('Saved')
    } catch {
        showToast(fileState.value.error ?? 'Save failed')
    }
}

async function saveForm() {
    if (!parsed.value) return
    try {
        const content = yaml.dump(parsed.value, { indent: 2, lineWidth: -1 })
        await store.saveFile(props.file, content)
        showToast('Saved')
    } catch {
        showToast(fileState.value.error ?? 'Save failed')
    }
}

// --- Update record from form ---
function updateRecord(index: number, updated: Record<string, unknown>) {
    if (!parsed.value) return
    const { arrayKey } = extracted.value
    const newRecords = [...extracted.value.records]
    newRecords[index] = updated
    parsed.value = { ...parsed.value, [arrayKey]: newRecords }
    // Keep raw textarea in sync so switching to raw tab shows current state
    try {
        localRaw.value = yaml.dump(parsed.value, { indent: 2, lineWidth: -1 })
    } catch { /* ignore dump errors */ }
}
</script>

<template>
    <div class="flex h-full flex-col">
        <!-- Sub-tab bar + actions -->
        <div class="flex items-center gap-1 border-b border-border px-3 py-1.5 shrink-0">
            <button
                v-for="tab in (['form', 'raw'] as SubTab[])"
                :key="tab"
                :class="[
                    'rounded px-2.5 py-0.5 text-xs font-bold transition-colors capitalize',
                    subTab === tab ? 'bg-accent text-white' : 'text-text-secondary hover:bg-bg-hover',
                ]"
                @click="subTab = tab"
            >
                {{ tab }}
            </button>
            <div class="flex-1" />
            <span v-if="toast" class="text-xs text-text-secondary mr-2">{{ toast }}</span>
            <button
                class="rounded bg-bg-hover px-2 py-0.5 text-xs text-text-secondary hover:text-text-primary transition-colors"
                :disabled="fileState.loading"
                @click="store.fetchFile(file)"
            >
                {{ fileState.loading ? 'Loading...' : 'Refresh' }}
            </button>
            <button
                :class="[
                    'rounded px-2 py-0.5 text-xs transition-colors',
                    fileState.saving
                        ? 'bg-bg-hover text-text-dim cursor-not-allowed'
                        : 'bg-accent text-white hover:opacity-90',
                ]"
                :disabled="fileState.saving || fileState.loading"
                @click="subTab === 'raw' ? saveRaw() : saveForm()"
            >
                {{ fileState.saving ? 'Saving...' : 'Save' }}
            </button>
        </div>

        <!-- Error banners -->
        <div
            v-if="fileState.error"
            class="mx-3 mt-2 rounded border border-red-500/30 bg-red-500/10 px-3 py-1.5 text-xs text-red-400 shrink-0"
        >
            {{ fileState.error }}
        </div>
        <div
            v-if="parseError && subTab === 'form'"
            class="mx-3 mt-2 rounded border border-amber-500/30 bg-amber-500/10 px-3 py-1.5 text-xs text-amber-400 shrink-0"
        >
            YAML parse error: {{ parseError }}
        </div>

        <!-- Loading -->
        <div v-if="fileState.loading" class="flex flex-1 items-center justify-center text-xs text-text-dim">
            Loading {{ file }}.yaml...
        </div>

        <!-- Raw tab -->
        <div v-else-if="subTab === 'raw'" class="flex flex-1 flex-col overflow-hidden p-3">
            <textarea
                v-model="localRaw"
                class="flex-1 resize-none rounded border border-border bg-bg-primary p-2 font-mono text-xs text-text-primary outline-none focus:border-accent"
                spellcheck="false"
            />
        </div>

        <!-- Form tab -->
        <div v-else class="flex flex-1 overflow-hidden">
            <div
                v-if="!parsed || extracted.records.length === 0"
                class="flex flex-1 items-center justify-center text-xs text-text-dim"
            >
                {{ !parsed ? 'No data loaded' : 'No records found' }}
            </div>

            <template v-else>
                <!-- Left: record list -->
                <div class="flex flex-col w-56 shrink-0 border-r border-border overflow-hidden">
                    <!-- Extras section (e.g. skills.yaml `defaults`) -->
                    <div
                        v-if="Object.keys(extracted.extras).length > 0"
                        class="border-b border-border bg-bg-secondary px-2 py-1 shrink-0"
                    >
                        <div class="text-xs text-text-dim font-mono mb-1">top-level config</div>
                        <div
                            v-for="(val, key) in extracted.extras"
                            :key="key"
                            class="text-xs text-text-secondary font-mono truncate"
                        >
                            {{ key }}: {{ JSON.stringify(val).slice(0, 20) }}
                        </div>
                    </div>
                    <RecordList
                        :records="extracted.records"
                        :selected-index="selectedIndex"
                        class="flex-1 overflow-hidden"
                        @select="selectedIndex = $event"
                    />
                </div>

                <!-- Right: record form -->
                <div class="flex-1 overflow-auto">
                    <div
                        v-if="selectedRecord === null"
                        class="flex h-full items-center justify-center text-xs text-text-dim"
                    >
                        Select a record to edit
                    </div>
                    <template v-else>
                        <!-- Items: effect panel + generic fields (effect fields excluded from generic form) -->
                        <div v-if="file === 'items'" class="p-3 space-y-3">
                            <ItemEffectPanel
                                :record="selectedRecord"
                                @update="updateRecord(selectedIndex!, $event)"
                            />
                            <RecordForm
                                :record="selectedRecord"
                                :exclude-fields="['effect_type','effect_value1','effect_value2','effect_value3','effect_value4','effect_value5','effect_value6']"
                                @update="updateRecord(selectedIndex!, $event)"
                            />
                        </div>
                        <!-- All other files: generic form -->
                        <RecordForm
                            v-else
                            :record="selectedRecord"
                            @update="updateRecord(selectedIndex!, $event)"
                        />
                    </template>
                </div>
            </template>
        </div>
    </div>
</template>
