<script setup lang="ts">
import { computed } from 'vue'

const props = defineProps<{
    record: Record<string, unknown>
}>()

const emit = defineEmits<{
    update: [record: Record<string, unknown>]
}>()

const EFFECT_TYPE_NAMES: Record<number, string> = {
    1: 'Weapon',
    2: 'Armor',
    3: 'Weapon (Two-Hand)',
    13: 'Weapon (Archery)',
    14: 'Ring / Necklace',
    24: 'Weapon (Staff)',
}

const RING_SUBTYPES: Record<number, string> = {
    1: 'RM — Reduce Mana Cost',
    2: 'MS — Mana Shield',
    3: 'DM — Damage Modifier',
    4: 'DF — Defense Bonus',
    5: 'Lucky — Drop Rate',
}

const effectType = computed(() => Number(props.record.effect_type ?? 0))
const isWeapon = computed(() => [1, 3, 13, 24].includes(effectType.value))
const isArmor = computed(() => effectType.value === 2)
const isRing = computed(() => effectType.value === 14)

const typeName = computed(() => EFFECT_TYPE_NAMES[effectType.value] ?? `Unknown (${effectType.value})`)

const typeBadgeClass = computed(() => {
    if (isWeapon.value) return 'bg-amber-500/20 text-amber-400'
    if (isArmor.value) return 'bg-blue-500/20 text-blue-400'
    if (isRing.value) return 'bg-purple-500/20 text-purple-400'
    return 'bg-bg-hover text-text-dim'
})

// value1/2/3 semantic labels per type
const v1Label = computed(() => {
    if (isWeapon.value) return 'damage_min'
    if (isArmor.value) return 'defense_min'
    if (isRing.value) return 'subtype'
    return 'value1'
})
const v2Label = computed(() => {
    if (isWeapon.value) return 'damage_max'
    if (isArmor.value) return 'defense_max'
    if (isRing.value) return 'magnitude'
    return 'value2'
})
const v3Label = computed(() => isWeapon.value ? 'attack_power' : 'value3')

const ringSubtypeKnown = computed(() =>
    isRing.value && RING_SUBTYPES[Number(props.record.effect_value1)] !== undefined,
)

function set(key: string, value: unknown) {
    emit('update', { ...props.record, [key]: value })
}
</script>

<template>
    <div class="rounded border border-border/70 overflow-hidden">
        <!-- Header -->
        <div class="bg-bg-secondary px-3 py-1.5 flex items-center gap-2 border-b border-border/50">
            <span class="text-xs font-mono font-bold text-text-secondary">Effect</span>
            <span :class="['rounded px-1.5 py-0.5 text-xs', typeBadgeClass]">
                {{ typeName }}
            </span>
        </div>

        <div class="p-3 space-y-2">
            <!-- effect_type -->
            <div class="flex items-center gap-2">
                <label class="w-36 shrink-0 text-xs text-text-dim font-mono">effect_type</label>
                <input
                    type="number"
                    :value="effectType"
                    class="w-20 rounded border border-border bg-bg-primary px-2 py-0.5 text-xs text-text-primary outline-none focus:border-accent"
                    @change="set('effect_type', Number(($event.target as HTMLInputElement).value))"
                />
            </div>

            <!-- value1 -->
            <div class="flex items-center gap-2">
                <label class="w-36 shrink-0 text-xs font-mono" :class="isRing ? 'text-text-primary' : 'text-text-secondary'">
                    {{ v1Label }}
                </label>
                <!-- Ring subtype: named select -->
                <select
                    v-if="isRing"
                    :value="record.effect_value1"
                    class="flex-1 rounded border border-border bg-bg-primary px-2 py-0.5 text-xs text-text-primary outline-none focus:border-accent"
                    @change="set('effect_value1', Number(($event.target as HTMLSelectElement).value))"
                >
                    <option v-for="(label, val) in RING_SUBTYPES" :key="val" :value="Number(val)">{{ label }}</option>
                    <option v-if="!ringSubtypeKnown" :value="Number(record.effect_value1)">
                        Unknown ({{ record.effect_value1 }})
                    </option>
                </select>
                <input
                    v-else
                    type="number"
                    :value="record.effect_value1"
                    class="w-20 rounded border border-border bg-bg-primary px-2 py-0.5 text-xs text-text-primary outline-none focus:border-accent"
                    @change="set('effect_value1', Number(($event.target as HTMLInputElement).value))"
                />
            </div>

            <!-- value2 -->
            <div class="flex items-center gap-2">
                <label class="w-36 shrink-0 text-xs text-text-secondary font-mono">{{ v2Label }}</label>
                <input
                    type="number"
                    :value="record.effect_value2"
                    class="w-20 rounded border border-border bg-bg-primary px-2 py-0.5 text-xs text-text-primary outline-none focus:border-accent"
                    @change="set('effect_value2', Number(($event.target as HTMLInputElement).value))"
                />
            </div>

            <!-- value3 (weapons only: attack_power; others: show as generic) -->
            <div class="flex items-center gap-2">
                <label class="w-36 shrink-0 text-xs font-mono" :class="isWeapon ? 'text-text-secondary' : 'text-text-dim'">
                    {{ v3Label }}
                </label>
                <input
                    type="number"
                    :value="record.effect_value3"
                    class="w-20 rounded border border-border bg-bg-primary px-2 py-0.5 text-xs text-text-primary outline-none focus:border-accent"
                    @change="set('effect_value3', Number(($event.target as HTMLInputElement).value))"
                />
            </div>

            <!-- value4/5/6: always generic, dimmer -->
            <div v-for="n in [4, 5, 6]" :key="n" class="flex items-center gap-2">
                <label class="w-36 shrink-0 text-xs text-text-dim font-mono">value{{ n }}</label>
                <input
                    type="number"
                    :value="record[`effect_value${n}`]"
                    class="w-20 rounded border border-border bg-bg-primary px-2 py-0.5 text-xs text-text-primary outline-none focus:border-accent"
                    @change="set(`effect_value${n}`, Number(($event.target as HTMLInputElement).value))"
                />
            </div>
        </div>
    </div>
</template>
