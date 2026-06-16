export type EventCategory =
    | 'player_connect'
    | 'player_disconnect'
    | 'chat'
    | 'admin_action'
    | 'error'
    | 'system'

export const ALL_EVENT_CATEGORIES: EventCategory[] = [
    'player_connect',
    'player_disconnect',
    'chat',
    'admin_action',
    'error',
    'system',
]

export interface EventEntry {
    id: number
    category: EventCategory
    timestamp: Date
    summary: string
    details?: Record<string, unknown>
}
