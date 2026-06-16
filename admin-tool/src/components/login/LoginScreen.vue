<script setup lang="ts">
import { ref } from 'vue'
import { useConnectionStore } from '@/stores/connection'

const connection = useConnectionStore()

const serverUrl = ref(connection.serverUrl)
const username = ref(connection.username)
const password = ref('')
const loading = ref(false)
const errorMsg = ref('')

async function handleConnect() {
    errorMsg.value = ''
    loading.value = true
    try {
        await connection.connect(serverUrl.value, username.value, password.value)
    } catch (err) {
        errorMsg.value = err instanceof Error ? err.message : 'Connection failed'
    } finally {
        loading.value = false
    }
}
</script>

<template>
    <div class="flex h-screen w-screen items-center justify-center bg-bg-primary">
        <div class="w-80 rounded-lg border border-border bg-bg-secondary p-6">
            <h1 class="mb-1 text-center font-mono text-lg font-bold text-text-primary">HB Admin</h1>
            <p class="mb-6 text-center text-xs text-text-dim">Helbreath Server Administration</p>

            <form class="flex flex-col gap-3" @submit.prevent="handleConnect">
                <div>
                    <label class="mb-1 block text-xs text-text-secondary">Server URL</label>
                    <input
                        v-model="serverUrl"
                        type="text"
                        class="w-full rounded border border-border bg-bg-primary px-3 py-1.5 font-mono text-sm text-text-primary placeholder-text-dim outline-none focus:border-accent"
                        placeholder="ws://localhost:2848"
                        :disabled="loading"
                    />
                </div>

                <div>
                    <label class="mb-1 block text-xs text-text-secondary">Username</label>
                    <input
                        v-model="username"
                        type="text"
                        class="w-full rounded border border-border bg-bg-primary px-3 py-1.5 text-sm text-text-primary placeholder-text-dim outline-none focus:border-accent"
                        placeholder="admin"
                        :disabled="loading"
                        autocomplete="username"
                    />
                </div>

                <div>
                    <label class="mb-1 block text-xs text-text-secondary">Password</label>
                    <input
                        v-model="password"
                        type="password"
                        class="w-full rounded border border-border bg-bg-primary px-3 py-1.5 text-sm text-text-primary placeholder-text-dim outline-none focus:border-accent"
                        :disabled="loading"
                        autocomplete="current-password"
                    />
                </div>

                <button
                    type="submit"
                    :disabled="loading || !username || !password"
                    class="mt-2 rounded bg-accent py-2 text-sm font-medium text-white transition-colors hover:bg-accent-hover disabled:opacity-50 disabled:cursor-not-allowed"
                >
                    {{ loading ? connection.statusText : 'Connect' }}
                </button>

                <p v-if="errorMsg" class="text-center text-xs text-error">{{ errorMsg }}</p>
            </form>
        </div>
    </div>
</template>
