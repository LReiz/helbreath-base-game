<script setup lang="ts">
import { ref, nextTick, watch } from 'vue'
import { useCommands } from '@/composables/useCommands'
import { formatTimestamp } from '@/utils/formatting'
import CommandInput from '@/components/ui/CommandInput.vue'

const { history, execute } = useCommands()
const outputEl = ref<HTMLDivElement>()

async function handleExecute(input: string) {
    await execute(input)
    await nextTick()
    if (outputEl.value) {
        outputEl.value.scrollTop = outputEl.value.scrollHeight
    }
}

watch(() => history.value.length, async () => {
    await nextTick()
    if (outputEl.value) {
        outputEl.value.scrollTop = outputEl.value.scrollHeight
    }
})
</script>

<template>
    <div class="flex h-full flex-col rounded border border-border bg-bg-secondary">
        <div class="border-b border-border px-3 py-2">
            <span class="text-xs font-bold text-text-secondary">Console</span>
        </div>

        <div ref="outputEl" class="flex-1 overflow-auto p-2 font-mono text-xs">
            <div v-if="history.length === 0" class="text-text-dim py-4 text-center">
                Type "help" for available commands
            </div>
            <div v-for="entry in history" :key="entry.timestamp.getTime()" class="mb-2">
                <div>
                    <span class="text-text-dim">{{ formatTimestamp(entry.timestamp) }}</span>
                    <span class="ml-1 text-accent">&gt; {{ entry.input }}</span>
                </div>
                <pre
                    :class="[
                        'whitespace-pre-wrap mt-0.5 pl-2',
                        entry.success ? 'text-text-primary' : 'text-error',
                    ]"
                >{{ entry.response }}</pre>
            </div>
        </div>

        <CommandInput @execute="handleExecute" />
    </div>
</template>
