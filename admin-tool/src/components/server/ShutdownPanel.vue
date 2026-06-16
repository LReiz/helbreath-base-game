<script setup lang="ts">
import { ref } from 'vue'
import { useConnectionStore } from '@/stores/connection'
import { makeAdminShutdownServer } from '@/protocol/messages'

const connection = useConnectionStore()
const countdown = ref(300)
const reason = ref('')
const status = ref<string | null>(null)
const confirming = ref(false)

async function handleShutdown() {
    if (!confirming.value) {
        confirming.value = true
        return
    }
    confirming.value = false

    try {
        const msg = makeAdminShutdownServer(countdown.value, reason.value || undefined)
        await connection.sendRequest(msg.type, msg.data)
        status.value = `Shutdown scheduled in ${countdown.value}s${reason.value ? `: ${reason.value}` : ''}`
    } catch (err) {
        status.value = err instanceof Error ? err.message : 'Shutdown request failed'
    }
}

async function handleCancel() {
    confirming.value = false
    try {
        const msg = makeAdminShutdownServer(undefined, undefined, true)
        await connection.sendRequest(msg.type, msg.data)
        status.value = 'Shutdown cancelled'
    } catch (err) {
        status.value = err instanceof Error ? err.message : 'Cancel request failed'
    }
}

function resetConfirm() {
    confirming.value = false
}
</script>

<template>
    <div class="flex min-h-0 flex-1 flex-col p-4 gap-4">
        <div class="max-w-md">
            <h3 class="text-sm font-bold text-text-primary mb-3">Server Shutdown</h3>

            <div class="space-y-3">
                <!-- Countdown -->
                <div>
                    <label class="block text-xs text-text-secondary mb-1">Countdown (seconds)</label>
                    <input
                        v-model.number="countdown"
                        type="number"
                        min="0"
                        step="30"
                        class="w-full rounded border border-border bg-bg-primary px-2 py-1 text-xs text-text-primary outline-none focus:border-accent"
                        @input="resetConfirm"
                    />
                </div>

                <!-- Reason -->
                <div>
                    <label class="block text-xs text-text-secondary mb-1">Reason (optional)</label>
                    <textarea
                        v-model="reason"
                        rows="2"
                        class="w-full rounded border border-border bg-bg-primary px-2 py-1 text-xs text-text-primary outline-none focus:border-accent resize-none"
                        placeholder="Maintenance, update, etc..."
                        @input="resetConfirm"
                    />
                </div>

                <!-- Buttons -->
                <div class="flex items-center gap-2">
                    <button
                        :class="[
                            'rounded px-3 py-1 text-xs font-bold transition-colors',
                            confirming
                                ? 'bg-error text-white animate-pulse'
                                : 'bg-error/20 text-error hover:bg-error/30',
                        ]"
                        @click="handleShutdown"
                    >
                        {{ confirming ? 'Click again to confirm' : 'Shutdown Server' }}
                    </button>
                    <button
                        class="rounded bg-bg-hover px-3 py-1 text-xs text-text-secondary hover:bg-accent hover:text-white transition-colors"
                        @click="handleCancel"
                    >
                        Cancel Shutdown
                    </button>
                </div>
            </div>

            <!-- Status -->
            <div
                v-if="status"
                class="mt-3 rounded border border-border bg-bg-hover px-3 py-1.5 text-xs text-text-primary"
            >
                {{ status }}
            </div>
        </div>
    </div>
</template>
