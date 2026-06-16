import { defineStore } from 'pinia'
import { ref } from 'vue'
import { useConnectionStore } from '@/stores/connection'
import {
    makeAdminCreateAccount,
    makeAdminChangePassword,
    makeAdminSetAdminLevel,
    makeAdminCreateCharacter,
    makeAdminDeleteCharacter,
    makeAdminManageIpBans,
} from '@/protocol/messages'
import type { IpBan } from '@/types/admin'
import type {
    AdminCreateAccountData,
    AdminChangePasswordData,
    AdminSetAdminLevelData,
    AdminCreateCharacterData,
    AdminDeleteCharacterData,
    AdminManageIpBansData,
} from '@/types/protocol'

export const useAccountsStore = defineStore('accounts', () => {
    const ipBans = ref<IpBan[]>([])
    const loading = ref(false)

    async function createAccount(username: string, password: string, adminLevel?: number): Promise<string> {
        const connection = useConnectionStore()
        const msg = makeAdminCreateAccount(username, password, adminLevel)
        const resp = await connection.sendRequest(msg.type, msg.data)
        const data = resp.data as unknown as AdminCreateAccountData
        return `Account "${data.username}" created (ID: ${data.account_id})`
    }

    async function changePassword(username: string, newPassword: string): Promise<string> {
        const connection = useConnectionStore()
        const msg = makeAdminChangePassword(username, newPassword)
        const resp = await connection.sendRequest(msg.type, msg.data)
        const data = resp.data as unknown as AdminChangePasswordData
        return `Password changed for "${data.username}"`
    }

    async function setAdminLevel(username: string, adminLevel: number): Promise<string> {
        const connection = useConnectionStore()
        const msg = makeAdminSetAdminLevel(username, adminLevel)
        const resp = await connection.sendRequest(msg.type, msg.data)
        const data = resp.data as unknown as AdminSetAdminLevelData
        return `Admin level for "${data.username}" set to ${data.admin_level} (${data.level_name})`
    }

    async function createCharacter(
        username: string,
        name: string,
        gender: number,
        hairStyle?: number,
        hairColor?: number,
        skinColor?: number,
        underwearColor?: number,
    ): Promise<string> {
        const connection = useConnectionStore()
        const msg = makeAdminCreateCharacter(username, name, gender, hairStyle, hairColor, skinColor, underwearColor)
        const resp = await connection.sendRequest(msg.type, msg.data)
        const data = resp.data as unknown as AdminCreateCharacterData
        return `Character "${data.character_name}" created for "${data.username}" (ID: ${data.character_id})`
    }

    async function deleteCharacter(username: string, characterName: string): Promise<string> {
        const connection = useConnectionStore()
        const msg = makeAdminDeleteCharacter(username, characterName)
        const resp = await connection.sendRequest(msg.type, msg.data)
        const data = resp.data as unknown as AdminDeleteCharacterData
        return data.deleted
            ? `Character "${data.character_name}" deleted from "${data.username}"`
            : `Failed to delete character "${data.character_name}"`
    }

    async function manageIpBans(action: string, ip?: string, reason?: string): Promise<string> {
        const connection = useConnectionStore()
        const msg = makeAdminManageIpBans(action, ip, reason)
        const resp = await connection.sendRequest(msg.type, msg.data)
        const data = resp.data as unknown as AdminManageIpBansData

        if (data.banned_ips) {
            ipBans.value = data.banned_ips.map(b => ({
                ip: b.ip,
                reason: b.reason,
                bannedAt: b.banned_at,
            }))
        }

        if (action === 'list') return `${ipBans.value.length} IP ban(s)`
        if (action === 'add') return `IP "${ip}" banned`
        if (action === 'remove') return `IP "${ip}" unbanned`
        return `IP ban action: ${action}`
    }

    async function fetchIpBans(): Promise<void> {
        loading.value = true
        try {
            await manageIpBans('list')
        } finally {
            loading.value = false
        }
    }

    return {
        ipBans,
        loading,
        createAccount,
        changePassword,
        setAdminLevel,
        createCharacter,
        deleteCharacter,
        manageIpBans,
        fetchIpBans,
    }
})
