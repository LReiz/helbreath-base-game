import type { ChatChannel } from '@/types/protocol'
import { AdminLevel } from '@/types/player'
import type { EventCategory } from '@/types/events'

export function formatTimestamp(date: Date): string {
    return date.toLocaleTimeString('en-US', {
        hour12: false,
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
    })
}

export function formatDuration(seconds: number): string {
    const s = seconds % 60
    const minutes = Math.floor(seconds / 60)
    const m = minutes % 60
    const hours = Math.floor(minutes / 60)
    const h = hours % 24
    const days = Math.floor(hours / 24)

    const ss = String(s).padStart(2, '0')
    const mm = String(m).padStart(2, '0')
    const hh = String(h).padStart(2, '0')

    if (days > 0) return `${days}d ${hh}:${mm}:${ss}`
    return `${hh}:${mm}:${ss}`
}

export function formatGameClock(hour: number, minute: number, isDay: boolean): string {
    const h = String(hour).padStart(2, '0')
    const m = String(minute).padStart(2, '0')
    return `${h}:${m} ${isDay ? 'Day' : 'Night'}`
}

const CHANNEL_COLORS: Record<ChatChannel, string> = {
    local: 'text-chat-local',
    shout: 'text-chat-shout',
    whisper: 'text-chat-whisper',
    guild: 'text-chat-guild',
    party: 'text-chat-party',
    gm: 'text-chat-gm',
    trade: 'text-chat-trade',
    global: 'text-chat-global',
    emote: 'text-chat-emote',
    faction: 'text-chat-faction',
    system: 'text-warning',
}

const CHANNEL_BG_COLORS: Record<ChatChannel, string> = {
    local: 'bg-chat-local/20',
    shout: 'bg-chat-shout/20',
    whisper: 'bg-chat-whisper/20',
    guild: 'bg-chat-guild/20',
    party: 'bg-chat-party/20',
    gm: 'bg-chat-gm/20',
    trade: 'bg-chat-trade/20',
    global: 'bg-chat-global/20',
    emote: 'bg-chat-emote/20',
    faction: 'bg-chat-faction/20',
    system: 'bg-warning/20',
}

const CHANNEL_LABELS: Record<ChatChannel, string> = {
    local: 'Local',
    shout: 'Shout',
    whisper: 'Whisper',
    guild: 'Guild',
    party: 'Party',
    gm: 'GM',
    trade: 'Trade',
    global: 'Global',
    emote: 'Emote',
    faction: 'Faction',
    system: 'System',
}

export function channelColor(channel: ChatChannel): string {
    return CHANNEL_COLORS[channel] ?? 'text-text-primary'
}

export function channelBgColor(channel: ChatChannel): string {
    return CHANNEL_BG_COLORS[channel] ?? 'bg-bg-tertiary'
}

export function channelLabel(channel: ChatChannel): string {
    return CHANNEL_LABELS[channel] ?? channel
}

// -- Event category formatting --

const EVENT_LABELS: Record<EventCategory, string> = {
    player_connect: 'Connect',
    player_disconnect: 'Disconnect',
    chat: 'Chat',
    admin_action: 'Admin',
    error: 'Error',
    system: 'System',
}

const EVENT_COLORS: Record<EventCategory, string> = {
    player_connect: 'text-success',
    player_disconnect: 'text-warning',
    chat: 'text-accent',
    admin_action: 'text-chat-gm',
    error: 'text-error',
    system: 'text-text-secondary',
}

const EVENT_BG_COLORS: Record<EventCategory, string> = {
    player_connect: 'bg-success/20',
    player_disconnect: 'bg-warning/20',
    chat: 'bg-accent/20',
    admin_action: 'bg-chat-gm/20',
    error: 'bg-error/20',
    system: 'bg-bg-tertiary',
}

export function eventLabel(category: EventCategory): string {
    return EVENT_LABELS[category] ?? category
}

export function eventColor(category: EventCategory): string {
    return EVENT_COLORS[category] ?? 'text-text-primary'
}

export function eventBgColor(category: EventCategory): string {
    return EVENT_BG_COLORS[category] ?? 'bg-bg-tertiary'
}

export function adminLevelLabel(level: number): string {
    if (level >= AdminLevel.Administrator) return 'Administrator'
    if (level >= AdminLevel.GameMaster) return 'Game Master'
    return 'Player'
}

export function adminAccessType(level: number): 'full' | 'read-only' | 'none' {
    if (level >= AdminLevel.Administrator) return 'full'
    if (level >= AdminLevel.GameMaster) return 'read-only'
    return 'none'
}

// -- Performance metric formatting --

export function formatMilliseconds(ms: number): string {
    if (ms < 0.001) return '0 µs'
    if (ms < 1) return `${(ms * 1000).toFixed(0)} µs`
    if (ms < 1000) return `${ms.toFixed(2)} ms`
    return `${(ms / 1000).toFixed(2)} s`
}

export function formatBytes(bytes: number): string {
    if (bytes < 1024) return `${bytes} B`
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
    if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
    return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`
}

export function formatNumber(n: number): string {
    if (n < 1000) return String(n)
    if (n < 1_000_000) return `${(n / 1000).toFixed(1)}k`
    if (n < 1_000_000_000) return `${(n / 1_000_000).toFixed(1)}M`
    return `${(n / 1_000_000_000).toFixed(1)}B`
}

export function formatRate(perSecond: number): string {
    if (perSecond < 0.1) return `${(perSecond * 60).toFixed(1)}/min`
    if (perSecond < 1000) return `${perSecond.toFixed(1)}/s`
    return `${formatNumber(perSecond)}/s`
}

// -- Importance level formatting --

export function importanceLabel(level: number): string {
    switch (level) {
        case 0:
            return 'Critical'
        case 1:
            return 'High'
        case 2:
            return 'Medium'
        case 3:
            return 'Low'
        case 4:
            return 'Info'
        default:
            return 'Unknown'
    }
}
