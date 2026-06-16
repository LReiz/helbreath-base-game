<script setup lang="ts">
import { ref } from 'vue'
import { useCommands } from '@/composables/useCommands'

const emit = defineEmits<{
    execute: [input: string]
}>()

const { history, getSuggestions } = useCommands()
const input = ref('')
const historyIndex = ref(-1)
const showSuggestions = ref(false)
const suggestions = ref<{ name: string; usage: string }[]>([])

function updateSuggestions() {
    const matches = getSuggestions(input.value)
    suggestions.value = matches.map(c => ({ name: c.name, usage: c.usage }))
    showSuggestions.value = input.value.length > 0 && suggestions.value.length > 0
}

function handleKeydown(e: KeyboardEvent) {
    if (e.key === 'Enter') {
        e.preventDefault()
        if (input.value.trim()) {
            emit('execute', input.value)
            input.value = ''
            historyIndex.value = -1
            showSuggestions.value = false
        }
    } else if (e.key === 'ArrowUp') {
        e.preventDefault()
        if (historyIndex.value < history.value.length - 1) {
            historyIndex.value++
            input.value = history.value[history.value.length - 1 - historyIndex.value].input
        }
    } else if (e.key === 'ArrowDown') {
        e.preventDefault()
        if (historyIndex.value > 0) {
            historyIndex.value--
            input.value = history.value[history.value.length - 1 - historyIndex.value].input
        } else {
            historyIndex.value = -1
            input.value = ''
        }
    } else if (e.key === 'Tab') {
        e.preventDefault()
        if (suggestions.value.length === 1) {
            input.value = suggestions.value[0].name + ' '
            showSuggestions.value = false
        }
    } else if (e.key === 'Escape') {
        showSuggestions.value = false
    }
}

function selectSuggestion(name: string) {
    input.value = name + ' '
    showSuggestions.value = false
}
</script>

<template>
    <div class="relative border-t border-border">
        <!-- Suggestions dropdown -->
        <div
            v-if="showSuggestions"
            class="absolute bottom-full left-0 right-0 max-h-40 overflow-auto border border-border bg-bg-panel"
        >
            <button
                v-for="s in suggestions"
                :key="s.name"
                class="flex w-full items-center gap-2 px-3 py-1 text-left text-xs hover:bg-bg-hover"
                @click="selectSuggestion(s.name)"
            >
                <span class="text-accent">{{ s.name }}</span>
                <span class="text-text-dim">{{ s.usage }}</span>
            </button>
        </div>

        <div class="flex items-center px-2 py-1.5">
            <span class="font-mono text-xs text-accent mr-1">&gt;</span>
            <input
                v-model="input"
                type="text"
                data-1p-ignore
                class="flex-1 bg-transparent font-mono text-xs text-text-primary outline-none placeholder-text-dim"
                placeholder="Type a command..."
                @input="updateSuggestions"
                @keydown="handleKeydown"
            />
        </div>
    </div>
</template>
