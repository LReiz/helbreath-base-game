import { defineStore } from 'pinia'
import { ref } from 'vue'
import { useConnectionStore } from '@/stores/connection'
import { makeAdminServerStats, makeAdminWarStatus, makeAdminAnnounce, makeAdminSetMaintenanceMode } from '@/protocol/messages'
import type { ServerStats, WarStatus } from '@/types/admin'
import type { AdminServerStatsData, AdminWarStatusData, AdminSetMaintenanceModeData } from '@/types/protocol'

export const useServerStore = defineStore('server', () => {
    const stats = ref<ServerStats | null>(null)
    const warStatus = ref<WarStatus | null>(null)
    const maintenanceMode = ref<{ enabled: boolean; message: string } | null>(null)
    const lastUpdated = ref<Date | null>(null)
    const loading = ref(false)

    let refreshTimer: ReturnType<typeof setInterval> | null = null
    let tickTimer: ReturnType<typeof setInterval> | null = null

    async function refresh(): Promise<void> {
        const connection = useConnectionStore()
        if (!connection.isConnected) return

        loading.value = true
        try {
            const msg = makeAdminServerStats()
            const resp = await connection.sendRequest(msg.type, msg.data)
            const data = resp.data as unknown as AdminServerStatsData

            stats.value = {
                uptimeSeconds: data.uptime_seconds,
                playerCount: data.player_count,
                npcCount: data.npc_count,
                mapCount: data.map_count,
                guildCount: data.guild_count,
                partyCount: data.party_count,
                connectionCount: data.connection_count,
                gameHour: data.game_hour,
                gameMinute: data.game_minute,
                isDay: data.game_is_day,
                gameDay: data.game_day,
                scheduledTasks: data.scheduled_tasks,
                totalGold: data.total_gold,
                activeAdminCount: data.active_admin_count,
            }
            lastUpdated.value = new Date()
        } catch {
            // ignore - will retry on next interval
        }

        // Fetch war status (non-critical, ignore errors)
        try {
            const warMsg = makeAdminWarStatus()
            const warResp = await connection.sendRequest(warMsg.type, warMsg.data)
            const wd = warResp.data as unknown as AdminWarStatusData
            warStatus.value = {
                wars: wd.wars.map(w => ({
                    id: w.id,
                    type: w.type,
                    state: w.state,
                    phase: w.phase,
                    elapsedSeconds: w.elapsed_seconds,
                    participantCount: w.participant_count,
                    aresdenScore: {
                        kills: w.aresden_score.kills,
                        deaths: w.aresden_score.deaths,
                        objectives: w.aresden_score.objectives,
                        totalScore: w.aresden_score.total_score,
                        participantCount: w.aresden_score.participant_count,
                    },
                    elvineScore: {
                        kills: w.elvine_score.kills,
                        deaths: w.elvine_score.deaths,
                        objectives: w.elvine_score.objectives,
                        totalScore: w.elvine_score.total_score,
                        participantCount: w.elvine_score.participant_count,
                    },
                })),
                count: wd.count,
            }
        } catch {
            // ignore
        }

        loading.value = false
    }

    async function sendAnnouncement(message: string): Promise<void> {
        const connection = useConnectionStore()
        const msg = makeAdminAnnounce(message)
        await connection.sendRequest(msg.type, msg.data)
    }

    async function setMaintenanceMode(enabled: boolean, message?: string): Promise<string> {
        const connection = useConnectionStore()
        const msg = makeAdminSetMaintenanceMode(enabled, message)
        const resp = await connection.sendRequest(msg.type, msg.data)
        const data = resp.data as unknown as AdminSetMaintenanceModeData
        maintenanceMode.value = { enabled: data.enabled, message: data.message }
        return data.enabled ? `Maintenance mode ON: ${data.message}` : 'Maintenance mode OFF'
    }

    function tick(): void {
        if (!stats.value) return

        // Uptime: +1 real second
        stats.value.uptimeSeconds++

        // Game clock: 1 real second = 1 game minute (time_scale 60)
        stats.value.gameMinute++
        if (stats.value.gameMinute >= 60) {
            stats.value.gameMinute = 0
            stats.value.gameHour = (stats.value.gameHour + 1) % 24
            // Day = 6:00-17:59, Night = 18:00-5:59
            stats.value.isDay = stats.value.gameHour >= 6 && stats.value.gameHour < 18
        }
    }

    function startAutoRefresh(): void {
        stopAutoRefresh()
        refresh()
        refreshTimer = setInterval(refresh, 10000)
        tickTimer = setInterval(tick, 1000)
    }

    function stopAutoRefresh(): void {
        if (refreshTimer) {
            clearInterval(refreshTimer)
            refreshTimer = null
        }
        if (tickTimer) {
            clearInterval(tickTimer)
            tickTimer = null
        }
    }

    return {
        stats,
        warStatus,
        maintenanceMode,
        lastUpdated,
        loading,
        refresh,
        sendAnnouncement,
        setMaintenanceMode,
        startAutoRefresh,
        stopAutoRefresh,
    }
})
