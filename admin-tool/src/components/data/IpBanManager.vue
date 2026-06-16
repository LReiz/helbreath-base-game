<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useAccountsStore } from '@/stores/accounts'

const accounts = useAccountsStore()
const newIp = ref('')
const newReason = ref('')
const feedback = ref('')
const actionLoading = ref(false)

onMounted(() => {
    accounts.fetchIpBans()
})

async function addBan() {
    if (!newIp.value.trim()) return
    actionLoading.value = true
    feedback.value = ''
    try {
        feedback.value = await accounts.manageIpBans('add', newIp.value.trim(), newReason.value.trim() || undefined)
        newIp.value = ''
        newReason.value = ''
        await accounts.fetchIpBans()
    } catch (err) {
        feedback.value = err instanceof Error ? err.message : 'Failed'
    } finally {
        actionLoading.value = false
    }
}

async function removeBan(ip: string) {
    actionLoading.value = true
    feedback.value = ''
    try {
        feedback.value = await accounts.manageIpBans('remove', ip)
        await accounts.fetchIpBans()
    } catch (err) {
        feedback.value = err instanceof Error ? err.message : 'Failed'
    } finally {
        actionLoading.value = false
    }
}
</script>

<template>
    <div class="flex min-h-0 flex-1 flex-col">
        <!-- Add ban form -->
        <div class="border-b border-border p-3 space-y-2">
            <form class="flex items-end gap-2" @submit.prevent="addBan">
                <div>
                    <label class="block text-xs text-text-dim mb-0.5">IP Address</label>
                    <input
                        v-model="newIp"
                        type="text"
                        placeholder="1.2.3.4"
                        data-1p-ignore
                        class="rounded border border-border bg-bg-primary px-2 py-1 text-xs text-text-primary placeholder-text-dim outline-none focus:border-accent"
                    />
                </div>
                <div>
                    <label class="block text-xs text-text-dim mb-0.5">Reason</label>
                    <input
                        v-model="newReason"
                        type="text"
                        placeholder="Spam, abuse, etc."
                        data-1p-ignore
                        class="w-48 rounded border border-border bg-bg-primary px-2 py-1 text-xs text-text-primary placeholder-text-dim outline-none focus:border-accent"
                    />
                </div>
                <button
                    type="submit"
                    :disabled="actionLoading"
                    class="rounded bg-error/20 px-3 py-1 text-xs font-bold text-error hover:bg-error/30 disabled:opacity-50 transition-colors"
                >
                    Ban IP
                </button>
            </form>
            <div v-if="feedback" class="text-xs text-text-secondary">{{ feedback }}</div>
        </div>

        <!-- Loading -->
        <div v-if="accounts.loading" class="flex-1 flex items-center justify-center text-text-dim text-xs">
            Loading...
        </div>

        <!-- Bans table -->
        <div v-else class="flex-1 overflow-auto">
            <table class="w-full text-xs">
                <thead class="sticky top-0 bg-bg-secondary">
                    <tr class="border-b border-border text-left text-text-dim">
                        <th class="px-3 py-1.5">IP</th>
                        <th class="px-3 py-1.5">Reason</th>
                        <th class="px-3 py-1.5">Banned At</th>
                        <th class="px-3 py-1.5"></th>
                    </tr>
                </thead>
                <tbody>
                    <tr
                        v-for="ban in accounts.ipBans"
                        :key="ban.ip"
                        class="border-b border-border/50 text-text-primary hover:bg-bg-hover transition-colors"
                    >
                        <td class="px-3 py-1 font-mono">{{ ban.ip }}</td>
                        <td class="px-3 py-1 text-text-secondary">{{ ban.reason }}</td>
                        <td class="px-3 py-1 text-text-secondary">{{ ban.bannedAt ?? '-' }}</td>
                        <td class="px-3 py-1">
                            <button
                                :disabled="actionLoading"
                                class="text-error hover:text-error/80 disabled:opacity-50 transition-colors"
                                @click="removeBan(ban.ip)"
                            >
                                Remove
                            </button>
                        </td>
                    </tr>
                    <tr v-if="accounts.ipBans.length === 0">
                        <td colspan="4" class="px-3 py-4 text-center text-text-dim">No IP bans</td>
                    </tr>
                </tbody>
            </table>
        </div>
    </div>
</template>
