import { defineStore } from 'pinia'
import { ref } from 'vue'
import { useConnectionStore } from '@/stores/connection'
import { makeAdminPerfStats } from '@/protocol/messages'
import type { PerformanceStats, TimingMetric, CounterMetric, GaugeMetric, HealthStatus } from '@/types/performance'
import type { AdminPerfStatsData } from '@/types/protocol'

const MAX_HISTORY = 120

export const usePerformanceStore = defineStore('performance', () => {
    const stats = ref<PerformanceStats | null>(null)
    const history = ref<PerformanceStats[]>([])
    const lastUpdated = ref<Date | null>(null)
    const loading = ref(false)
    const refreshInterval = ref(3000) // milliseconds

    let refreshTimer: ReturnType<typeof setInterval> | null = null

    function parseHealth(raw: string | undefined): HealthStatus {
        if (raw === 'warning' || raw === 'critical') return raw
        return 'good'
    }

    async function refresh(): Promise<void> {
        const connection = useConnectionStore()
        if (!connection.isConnected) return

        loading.value = true
        try {
            const msg = makeAdminPerfStats()
            const resp = await connection.sendRequest(msg.type, msg.data)
            const data = resp.data as unknown as AdminPerfStatsData

            const gaugeStatuses = data.gauge_statuses ?? {}

            const mapped: PerformanceStats = {
                timings: (data.timing ?? []).map((t): TimingMetric => ({
                    name: t.name,
                    importance: t.importance,
                    status: parseHealth(t.status),
                    avgMs: t.avg_ms,
                    minMs: t.min_ms,
                    maxMs: t.max_ms,
                    p99Ms: t.p99_ms,
                    samples: t.sample_count,
                })),
                counters: (data.counters ?? []).map((c): CounterMetric => ({
                    name: c.name,
                    importance: c.importance,
                    status: parseHealth(c.status),
                    total: c.total,
                    perSecond: c.per_second,
                })),
                gauges: Object.entries(data.gauges ?? {}).map(([name, value]): GaugeMetric => ({
                    name,
                    value,
                    status: parseHealth(gaugeStatuses[name]),
                })),
                serverHealth: parseHealth(data.server_health),
            }

            stats.value = mapped
            history.value.push(mapped)
            if (history.value.length > MAX_HISTORY) {
                history.value.shift()
            }
            lastUpdated.value = new Date()
        } catch {
            // ignore - will retry on next interval
        }
        loading.value = false
    }

    function setRefreshInterval(ms: number): void {
        refreshInterval.value = ms
        if (refreshTimer) {
            stopAutoRefresh()
            startAutoRefresh()
        }
    }

    function startAutoRefresh(): void {
        stopAutoRefresh()
        refresh()
        refreshTimer = setInterval(refresh, refreshInterval.value)
    }

    function stopAutoRefresh(): void {
        if (refreshTimer) {
            clearInterval(refreshTimer)
            refreshTimer = null
        }
    }

    function getTimingHistory(metricName: string): number[] {
        return history.value
            .map(snapshot => snapshot.timings.find(t => t.name === metricName)?.avgMs ?? null)
            .filter((val): val is number => val !== null)
    }

    function getCounterHistory(metricName: string): number[] {
        return history.value
            .map(snapshot => snapshot.counters.find(c => c.name === metricName)?.perSecond ?? null)
            .filter((val): val is number => val !== null)
    }

    function getGaugeHistory(metricName: string): number[] {
        return history.value
            .map(snapshot => snapshot.gauges.find(g => g.name === metricName)?.value ?? null)
            .filter((val): val is number => val !== null)
    }

    return {
        stats,
        history,
        lastUpdated,
        loading,
        refreshInterval,
        refresh,
        setRefreshInterval,
        startAutoRefresh,
        stopAutoRefresh,
        getTimingHistory,
        getCounterHistory,
        getGaugeHistory,
    }
})
