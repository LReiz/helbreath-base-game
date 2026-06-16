import type { BaseMessage } from '@/types/protocol'

interface PendingRequest {
    resolve: (msg: BaseMessage) => void
    reject: (err: Error) => void
    timer: ReturnType<typeof setTimeout>
}

export type ConnectionState = 'disconnected' | 'connecting' | 'connected' | 'closing'

export class WebSocketClient {
    private ws: WebSocket | null = null
    private seq = 0
    private pending = new Map<number, PendingRequest>()
    private reconnectAttempts = 0
    private reconnectTimer: ReturnType<typeof setTimeout> | null = null
    private _state: ConnectionState = 'disconnected'
    private _url = ''
    private autoReconnect = false

    onMessage: ((msg: BaseMessage) => void) | null = null
    onOpen: (() => void) | null = null
    onClose: ((code: number, reason: string) => void) | null = null
    onError: ((error: Event) => void) | null = null
    onStateChange: ((state: ConnectionState) => void) | null = null

    get state(): ConnectionState {
        return this._state
    }

    get url(): string {
        return this._url
    }

    private setState(state: ConnectionState): void {
        this._state = state
        this.onStateChange?.(state)
    }

    connect(url: string, reconnect = true): void {
        this.close()
        this._url = url
        this.autoReconnect = reconnect
        this.reconnectAttempts = 0
        this.openSocket()
    }

    private openSocket(): void {
        this.setState('connecting')

        try {
            this.ws = new WebSocket(this._url)
        } catch {
            this.setState('disconnected')
            return
        }

        this.ws.onopen = () => {
            this.reconnectAttempts = 0
            this.setState('connected')
            this.onOpen?.()
        }

        this.ws.onmessage = (event: MessageEvent) => {
            try {
                const msg = JSON.parse(event.data as string) as BaseMessage
                // Check if this is a response to a pending request
                if (msg.seq > 0 && this.pending.has(msg.seq)) {
                    const req = this.pending.get(msg.seq)!
                    this.pending.delete(msg.seq)
                    clearTimeout(req.timer)
                    req.resolve(msg)
                } else {
                    // Server-initiated message (broadcast/push)
                    this.onMessage?.(msg)
                }
            } catch {
                // ignore malformed messages
            }
        }

        this.ws.onclose = (event: CloseEvent) => {
            this.setState('disconnected')
            this.rejectAllPending('Connection closed')
            this.onClose?.(event.code, event.reason)

            if (this.autoReconnect && event.code !== 1000) {
                this.scheduleReconnect()
            }
        }

        this.ws.onerror = (event: Event) => {
            this.onError?.(event)
        }
    }

    private scheduleReconnect(): void {
        if (this.reconnectTimer) return

        const delay = Math.min(1000 * Math.pow(2, this.reconnectAttempts), 30000)
        this.reconnectAttempts++

        this.reconnectTimer = setTimeout(() => {
            this.reconnectTimer = null
            if (this._state === 'disconnected') {
                this.openSocket()
            }
        }, delay)
    }

    close(): void {
        this.autoReconnect = false
        if (this.reconnectTimer) {
            clearTimeout(this.reconnectTimer)
            this.reconnectTimer = null
        }
        if (this.ws) {
            this.setState('closing')
            this.ws.onclose = null
            this.ws.onerror = null
            this.ws.onmessage = null
            this.ws.onopen = null
            this.ws.close(1000)
            this.ws = null
            this.setState('disconnected')
        }
        this.rejectAllPending('Client disconnected')
    }

    private rejectAllPending(reason: string): void {
        for (const [, req] of this.pending) {
            clearTimeout(req.timer)
            req.reject(new Error(reason))
        }
        this.pending.clear()
    }

    private nextSeq(): number {
        return ++this.seq
    }

    send(type: string, data: Record<string, unknown> = {}): number {
        const seq = this.nextSeq()
        const msg: BaseMessage = { type, seq, data }

        if (this.ws?.readyState === WebSocket.OPEN) {
            this.ws.send(JSON.stringify(msg))
        }

        return seq
    }

    request(type: string, data: Record<string, unknown> = {}, timeout = 10000): Promise<BaseMessage> {
        return new Promise((resolve, reject) => {
            const seq = this.nextSeq()
            const msg: BaseMessage = { type, seq, data }

            const timer = setTimeout(() => {
                this.pending.delete(seq)
                reject(new Error(`Request ${type} timed out after ${timeout}ms`))
            }, timeout)

            this.pending.set(seq, { resolve, reject, timer })

            if (this.ws?.readyState === WebSocket.OPEN) {
                this.ws.send(JSON.stringify(msg))
            } else {
                this.pending.delete(seq)
                clearTimeout(timer)
                reject(new Error('WebSocket not connected'))
            }
        })
    }
}
