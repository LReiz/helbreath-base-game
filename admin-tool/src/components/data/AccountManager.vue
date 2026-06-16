<script setup lang="ts">
import { ref } from 'vue'
import { useAccountsStore } from '@/stores/accounts'

const accounts = useAccountsStore()
const feedback = ref('')
const loading = ref(false)

// Create Account
const newUsername = ref('')
const newPassword = ref('')
const newAdminLevel = ref(0)

// Change Password
const pwUsername = ref('')
const pwNewPassword = ref('')

// Set Admin Level
const alUsername = ref('')
const alLevel = ref(0)

// Create Character
const ccUsername = ref('')
const ccName = ref('')
const ccGender = ref(1)

// Delete Character
const dcUsername = ref('')
const dcCharName = ref('')

async function run(fn: () => Promise<string>) {
    loading.value = true
    feedback.value = ''
    try {
        feedback.value = await fn()
    } catch (err) {
        feedback.value = err instanceof Error ? err.message : 'Failed'
    } finally {
        loading.value = false
    }
}

async function createAccount() {
    if (!newUsername.value || !newPassword.value) return
    await run(() => accounts.createAccount(newUsername.value, newPassword.value, newAdminLevel.value || undefined))
    newUsername.value = ''
    newPassword.value = ''
    newAdminLevel.value = 0
}

async function changePassword() {
    if (!pwUsername.value || !pwNewPassword.value) return
    await run(() => accounts.changePassword(pwUsername.value, pwNewPassword.value))
    pwNewPassword.value = ''
}

async function setAdminLevel() {
    if (!alUsername.value) return
    await run(() => accounts.setAdminLevel(alUsername.value, alLevel.value))
}

async function createCharacter() {
    if (!ccUsername.value || !ccName.value) return
    await run(() => accounts.createCharacter(ccUsername.value, ccName.value, ccGender.value))
    ccName.value = ''
}

async function deleteCharacter() {
    if (!dcUsername.value || !dcCharName.value) return
    await run(() => accounts.deleteCharacter(dcUsername.value, dcCharName.value))
    dcCharName.value = ''
}

const adminLevels = [
    { value: 0, label: 'Player' },
    { value: 1, label: 'Helper' },
    { value: 2, label: 'Moderator' },
    { value: 3, label: 'GameMaster' },
    { value: 4, label: 'SeniorGM' },
    { value: 5, label: 'Admin' },
    { value: 6, label: 'Owner' },
]
</script>

<template>
    <div class="flex-1 overflow-auto p-4 space-y-6">
        <!-- Feedback -->
        <div v-if="feedback" class="rounded border border-border bg-bg-hover px-3 py-2 text-xs text-text-secondary">
            {{ feedback }}
        </div>

        <!-- Create Account -->
        <section class="space-y-2">
            <h3 class="text-xs font-bold text-text-secondary">Create Account</h3>
            <form class="flex items-end gap-2" @submit.prevent="createAccount">
                <div>
                    <label class="block text-xs text-text-dim mb-0.5">Username</label>
                    <input v-model="newUsername" type="text" data-1p-ignore class="rounded border border-border bg-bg-primary px-2 py-1 text-xs text-text-primary outline-none focus:border-accent" />
                </div>
                <div>
                    <label class="block text-xs text-text-dim mb-0.5">Password</label>
                    <input v-model="newPassword" type="text" data-1p-ignore class="rounded border border-border bg-bg-primary px-2 py-1 text-xs text-text-primary outline-none focus:border-accent" />
                </div>
                <div>
                    <label class="block text-xs text-text-dim mb-0.5">Admin Level</label>
                    <select v-model.number="newAdminLevel" class="rounded border border-border bg-bg-primary px-2 py-1 text-xs text-text-primary outline-none focus:border-accent">
                        <option v-for="lvl in adminLevels" :key="lvl.value" :value="lvl.value">{{ lvl.value }} - {{ lvl.label }}</option>
                    </select>
                </div>
                <button type="submit" :disabled="loading" class="rounded bg-accent px-3 py-1 text-xs font-bold text-white hover:bg-accent/80 disabled:opacity-50">Create</button>
            </form>
        </section>

        <!-- Change Password -->
        <section class="space-y-2">
            <h3 class="text-xs font-bold text-text-secondary">Change Password</h3>
            <form class="flex items-end gap-2" @submit.prevent="changePassword">
                <div>
                    <label class="block text-xs text-text-dim mb-0.5">Username</label>
                    <input v-model="pwUsername" type="text" data-1p-ignore class="rounded border border-border bg-bg-primary px-2 py-1 text-xs text-text-primary outline-none focus:border-accent" />
                </div>
                <div>
                    <label class="block text-xs text-text-dim mb-0.5">New Password</label>
                    <input v-model="pwNewPassword" type="text" data-1p-ignore class="rounded border border-border bg-bg-primary px-2 py-1 text-xs text-text-primary outline-none focus:border-accent" />
                </div>
                <button type="submit" :disabled="loading" class="rounded bg-accent px-3 py-1 text-xs font-bold text-white hover:bg-accent/80 disabled:opacity-50">Reset</button>
            </form>
        </section>

        <!-- Set Admin Level -->
        <section class="space-y-2">
            <h3 class="text-xs font-bold text-text-secondary">Set Admin Level</h3>
            <form class="flex items-end gap-2" @submit.prevent="setAdminLevel">
                <div>
                    <label class="block text-xs text-text-dim mb-0.5">Username</label>
                    <input v-model="alUsername" type="text" data-1p-ignore class="rounded border border-border bg-bg-primary px-2 py-1 text-xs text-text-primary outline-none focus:border-accent" />
                </div>
                <div>
                    <label class="block text-xs text-text-dim mb-0.5">Level</label>
                    <select v-model.number="alLevel" class="rounded border border-border bg-bg-primary px-2 py-1 text-xs text-text-primary outline-none focus:border-accent">
                        <option v-for="lvl in adminLevels" :key="lvl.value" :value="lvl.value">{{ lvl.value }} - {{ lvl.label }}</option>
                    </select>
                </div>
                <button type="submit" :disabled="loading" class="rounded bg-accent px-3 py-1 text-xs font-bold text-white hover:bg-accent/80 disabled:opacity-50">Set</button>
            </form>
        </section>

        <!-- Create Character -->
        <section class="space-y-2">
            <h3 class="text-xs font-bold text-text-secondary">Create Character</h3>
            <form class="flex items-end gap-2" @submit.prevent="createCharacter">
                <div>
                    <label class="block text-xs text-text-dim mb-0.5">Username</label>
                    <input v-model="ccUsername" type="text" data-1p-ignore class="rounded border border-border bg-bg-primary px-2 py-1 text-xs text-text-primary outline-none focus:border-accent" />
                </div>
                <div>
                    <label class="block text-xs text-text-dim mb-0.5">Character Name</label>
                    <input v-model="ccName" type="text" data-1p-ignore class="rounded border border-border bg-bg-primary px-2 py-1 text-xs text-text-primary outline-none focus:border-accent" />
                </div>
                <div>
                    <label class="block text-xs text-text-dim mb-0.5">Gender</label>
                    <select v-model.number="ccGender" class="rounded border border-border bg-bg-primary px-2 py-1 text-xs text-text-primary outline-none focus:border-accent">
                        <option :value="1">Male</option>
                        <option :value="2">Female</option>
                    </select>
                </div>
                <button type="submit" :disabled="loading" class="rounded bg-accent px-3 py-1 text-xs font-bold text-white hover:bg-accent/80 disabled:opacity-50">Create</button>
            </form>
        </section>

        <!-- Delete Character -->
        <section class="space-y-2">
            <h3 class="text-xs font-bold text-text-secondary">Delete Character</h3>
            <form class="flex items-end gap-2" @submit.prevent="deleteCharacter">
                <div>
                    <label class="block text-xs text-text-dim mb-0.5">Username</label>
                    <input v-model="dcUsername" type="text" data-1p-ignore class="rounded border border-border bg-bg-primary px-2 py-1 text-xs text-text-primary outline-none focus:border-accent" />
                </div>
                <div>
                    <label class="block text-xs text-text-dim mb-0.5">Character Name</label>
                    <input v-model="dcCharName" type="text" data-1p-ignore class="rounded border border-border bg-bg-primary px-2 py-1 text-xs text-text-primary outline-none focus:border-accent" />
                </div>
                <button type="submit" :disabled="loading" class="rounded bg-error/20 px-3 py-1 text-xs font-bold text-error hover:bg-error/30 disabled:opacity-50">Delete</button>
            </form>
        </section>
    </div>
</template>
