import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { WebSocketClient } from '@/protocol/client'
import { makeLoginRequest, makeEnterAdminMode, makePing } from '@/protocol/messages'
import { createMessageHandler } from '@/protocol/handlers'
import { useChatStore } from '@/stores/chat'
import { usePlayersStore } from '@/stores/players'
import { useEventsStore } from '@/stores/events'
import { useSpectatorStore } from '@/stores/spectator'
import type {
    BaseMessage,
    LoginResponseData,
    EnterAdminModeResponseData,
    PongData,
    ErrorData,
} from '@/types/protocol'

export type ConnectionStatus = 'disconnected' | 'connecting' | 'authenticating' | 'entering_admin' | 'admin_dashboard'

const SESSION_KEY = 'hb-admin-session'

interface StoredSession {
    url: string
    username: string
    password: string
}

function loadSession(): StoredSession | null {
    try {
        const raw = sessionStorage.getItem(SESSION_KEY)
        if (!raw) return null
        return JSON.parse(raw) as StoredSession
    } catch {
        return null
    }
}

function saveSession(url: string, user: string, password: string): void {
    sessionStorage.setItem(SESSION_KEY, JSON.stringify({ url, username: user, password }))
}

function clearSession(): void {
    sessionStorage.removeItem(SESSION_KEY)
}

export const useConnectionStore = defineStore('connection', () => {
    const stored = loadSession()
    const status = ref<ConnectionStatus>('disconnected')
    const sessionToken = ref<string | null>(null)
    const username = ref(stored?.username ?? '')
    const adminLevel = ref(0)
    const latency = ref(0)
    const error = ref<string | null>(null)
    const serverUrl = ref(stored?.url ?? 'ws://localhost:2848')

    const isConnected = computed(() => status.value === 'admin_dashboard')
    const statusText = computed(() => {
        switch (status.value) {
            case 'disconnected': return 'Disconnected'
            case 'connecting': return 'Connecting...'
            case 'authenticating': return 'Authenticating...'
            case 'entering_admin': return 'Entering admin mode...'
            case 'admin_dashboard': return 'Connected'
        }
    })

    let client: WebSocketClient | null = null
    let pingInterval: ReturnType<typeof setInterval> | null = null
    let lastPingSent = 0

    function getClient(): WebSocketClient {
        if (!client) throw new Error('Not connected')
        return client
    }

    function handlePong(_data: PongData): void {
        if (lastPingSent > 0) {
            latency.value = Date.now() - lastPingSent
        }
    }

    function handleError(data: ErrorData): void {
        error.value = `[${data.error_code}] ${data.message}`
    }

    function startPing(): void {
        stopPing()
        pingInterval = setInterval(() => {
            if (client && status.value === 'admin_dashboard') {
                const ping = makePing()
                lastPingSent = Date.now()
                client.send(ping.type, ping.data)
            }
        }, 15000)
    }

    function stopPing(): void {
        if (pingInterval) {
            clearInterval(pingInterval)
            pingInterval = null
        }
    }

    async function connect(url: string, user: string, password: string): Promise<void> {
        error.value = null
        serverUrl.value = url
        username.value = user

        // Create client
        client = new WebSocketClient()

        // Wire up message handler using other stores
        const chatStore = useChatStore()
        const playersStore = usePlayersStore()
        const eventsStore = useEventsStore()
        const spectatorStore = useSpectatorStore()
        const handler = createMessageHandler({
            chatAddMessage: (data) => chatStore.addMessage(data),
            playersHandleConnected: (data) => playersStore.handlePlayerConnected(data),
            playersHandleDisconnected: (data) => playersStore.handlePlayerDisconnected(data),
            connectionHandlePong: handlePong,
            connectionHandleError: handleError,
            eventsLogPlayerConnect: (data) => eventsStore.logPlayerConnect(data.name, data.level, data.map),
            eventsLogPlayerDisconnect: (data) => eventsStore.logPlayerDisconnect(data.name),
            eventsLogChat: (data) => eventsStore.logChat(data.channel, data.sender, data.content),
            eventsLogError: (data) => eventsStore.logError(data.error_code, data.message),
            spectatorHandleInit: (data) => spectatorStore.handleSpectatorInit(data),
            spectatorHandlePositionUpdate: (data) => spectatorStore.handlePositionUpdate(data),
            spectatorHandleNpcSpawn: (data) => spectatorStore.handleNpcSpawn(data),
            spectatorHandleNpcMove: (data) => spectatorStore.handleNpcMove(data),
            spectatorHandleEntityDeath: (data) => spectatorStore.handleEntityDeath(data),
            spectatorHandleEntityHpUpdate: (data) => spectatorStore.handleEntityHpUpdate(data),
            spectatorHandleNpcDespawn: (id) => spectatorStore.handleNpcDespawn(id),
        })
        client.onMessage = handler

        // Step 1: Connect
        status.value = 'connecting'
        await new Promise<void>((resolve, reject) => {
            const c = client!
            c.onOpen = () => resolve()
            c.onError = () => reject(new Error('Connection failed'))
            c.onClose = (code, reason) => {
                if (status.value !== 'admin_dashboard') {
                    reject(new Error(reason || `Connection closed (code ${code})`))
                } else {
                    // Lost connection while in dashboard
                    eventsStore.logSystem('Connection lost')
                    status.value = 'disconnected'
                    stopPing()
                }
            }
            c.connect(url, false) // no auto-reconnect during auth
        })

        // Step 2: Login
        status.value = 'authenticating'
        const loginMsg = makeLoginRequest(user, password)
        const loginResp = await client.request(loginMsg.type, loginMsg.data)
        const loginData = loginResp.data as unknown as LoginResponseData

        if (!loginData.success) {
            eventsStore.logSystem(`Login failed: ${loginData.error ?? 'unknown error'}`)
            disconnect()
            throw new Error(loginData.error ?? 'Login failed')
        }

        sessionToken.value = loginData.session_token ?? null

        // Step 3: Enter admin mode
        status.value = 'entering_admin'
        const adminMsg = makeEnterAdminMode()
        const adminResp = await client.request(adminMsg.type, adminMsg.data)
        const adminData = adminResp.data as unknown as EnterAdminModeResponseData

        if (!adminData.success) {
            eventsStore.logSystem(`Admin mode denied: ${adminData.error ?? 'insufficient permissions'}`)
            disconnect()
            throw new Error(adminData.error ?? 'Failed to enter admin mode (insufficient permissions?)')
        }

        adminLevel.value = adminData.admin_level ?? 0

        // Success - set up reconnect handling and ping
        client.onClose = (_code, _reason) => {
            eventsStore.logSystem('Connection lost')
            status.value = 'disconnected'
            stopPing()
        }

        status.value = 'admin_dashboard'
        eventsStore.logSystem(`Connected to ${url} as ${user}`)
        saveSession(url, user, password)
        startPing()
    }

    async function sendRequest(type: string, data: Record<string, unknown> = {}): Promise<BaseMessage> {
        return getClient().request(type, data)
    }

    async function reconnectFromSession(): Promise<boolean> {
        const session = loadSession()
        if (!session) return false
        try {
            await connect(session.url, session.username, session.password)
            return true
        } catch {
            clearSession()
            return false
        }
    }

    function disconnect(): void {
        stopPing()
        client?.close()
        client = null
        status.value = 'disconnected'
        sessionToken.value = null
        error.value = null
        clearSession()
    }

    return {
        status,
        sessionToken,
        username,
        adminLevel,
        latency,
        error,
        serverUrl,
        isConnected,
        statusText,
        connect,
        reconnectFromSession,
        sendRequest,
        disconnect,
    }
})
