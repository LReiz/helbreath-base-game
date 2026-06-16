<script setup lang="ts">
import { computed, onMounted, onUnmounted } from 'vue'
import { usePerformanceStore } from '@/stores/performance'
import { formatMilliseconds, formatNumber, formatRate, formatBytes } from '@/utils/formatting'
import MetricCard from './MetricCard.vue'
import TimingCard from './TimingCard.vue'
import RefreshIntervalSelector from '@/components/common/RefreshIntervalSelector.vue'

const perf = usePerformanceStore()

const tickTotal = computed(() =>
    perf.stats?.timings.find(t => t.name === 'tick_total') ?? null
)

const dbQuery = computed(() =>
    perf.stats?.timings.find(t => t.name === 'db_query') ?? null
)

const subsystemTimings = computed(() =>
    (perf.stats?.timings ?? []).filter(t => t.name.startsWith('tick_subsystem_'))
)

const hotPathTimings = computed(() =>
    (perf.stats?.timings ?? []).filter(t =>
        !t.name.startsWith('tick_subsystem_') && t.name !== 'tick_total'
    )
)

function findGauge(name: string) {
    return perf.stats?.gauges.find(g => g.name === name) ?? null
}

function findCounter(name: string) {
    return perf.stats?.counters.find(c => c.name === name) ?? null
}

const playerGauge = computed(() => findGauge('players_online'))
const npcGauge = computed(() => findGauge('npcs_alive'))
const connectionGauge = computed(() => findGauge('active_connections'))

const messagesIn = computed(() => findCounter('messages_received'))
const messagesOut = computed(() => findCounter('messages_sent'))
const bytesIn = computed(() => findCounter('bytes_received'))
const bytesOut = computed(() => findCounter('bytes_sent'))

onMounted(() => {
    perf.startAutoRefresh()
})

onUnmounted(() => {
    perf.stopAutoRefresh()
})
</script>

<template>
    <div class="flex h-full flex-col gap-3 overflow-y-auto p-3">
        <!-- Header -->
        <div class="flex items-center justify-between gap-3">
            <div>
                <h2 class="text-lg font-bold text-text-primary">Performance</h2>
                <p class="text-xs text-text-secondary">Server profiling metrics</p>
            </div>
            <div class="flex items-center gap-3">
                <RefreshIntervalSelector
                    :current-interval="perf.refreshInterval"
                    @change="perf.setRefreshInterval"
                />
                <button
                    class="rounded border border-border bg-bg-secondary px-3 py-1.5 text-xs text-text-secondary hover:bg-bg-hover hover:text-text-primary transition-colors"
                    @click="perf.refresh()"
                >
                    Refresh Now
                </button>
            </div>
        </div>

        <template v-if="perf.stats">
            <!-- Critical Overview -->
            <div class="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
                <MetricCard
                    label="Tick Time"
                    :value="tickTotal ? formatMilliseconds(tickTotal.avgMs) : '-'"
                    :subtext="tickTotal ? `max ${formatMilliseconds(tickTotal.maxMs)}` : undefined"
                    :health="tickTotal?.status"
                    sparkline-metric-name="tick_total"
                    sparkline-metric-type="timing"
                />
                <MetricCard
                    label="DB Query"
                    :value="dbQuery ? formatMilliseconds(dbQuery.avgMs) : '-'"
                    :subtext="dbQuery ? `p99 ${formatMilliseconds(dbQuery.p99Ms)}` : undefined"
                    :health="dbQuery?.status"
                    sparkline-metric-name="db_query"
                    sparkline-metric-type="timing"
                />
                <MetricCard
                    label="Players"
                    :value="playerGauge ? formatNumber(playerGauge.value) : '-'"
                    :health="playerGauge?.status"
                    sparkline-metric-name="players_online"
                    sparkline-metric-type="gauge"
                />
                <MetricCard
                    label="NPCs"
                    :value="npcGauge ? formatNumber(npcGauge.value) : '-'"
                    :health="npcGauge?.status"
                    sparkline-metric-name="npcs_alive"
                    sparkline-metric-type="gauge"
                />
                <MetricCard
                    label="Msg/s In"
                    :value="messagesIn ? formatRate(messagesIn.perSecond) : '-'"
                    :subtext="messagesIn ? `${formatNumber(messagesIn.total)} total` : undefined"
                    :health="messagesIn?.status"
                    sparkline-metric-name="messages_received"
                    sparkline-metric-type="counter"
                />
                <MetricCard
                    label="Connections"
                    :value="connectionGauge ? formatNumber(connectionGauge.value) : '-'"
                    :health="connectionGauge?.status"
                    sparkline-metric-name="active_connections"
                    sparkline-metric-type="gauge"
                />
            </div>

            <!-- Subsystem Timings -->
            <div v-if="subsystemTimings.length" class="rounded border border-border p-3">
                <h3 class="mb-2 text-sm font-semibold text-text-primary">Subsystem Timings</h3>
                <div class="grid grid-cols-3 gap-2 lg:grid-cols-5 xl:grid-cols-6">
                    <TimingCard
                        v-for="t in subsystemTimings"
                        :key="t.name"
                        :metric="t"
                        :health="t.status"
                    />
                </div>
            </div>

            <!-- Hot Paths -->
            <div v-if="hotPathTimings.length" class="rounded border border-border p-3">
                <h3 class="mb-2 text-sm font-semibold text-text-primary">Hot Paths</h3>
                <div class="grid grid-cols-3 gap-2 lg:grid-cols-5 xl:grid-cols-6">
                    <TimingCard
                        v-for="t in hotPathTimings"
                        :key="t.name"
                        :metric="t"
                        :health="t.status"
                    />
                </div>
            </div>

            <!-- Throughput Counters -->
            <div v-if="perf.stats.counters.length" class="rounded border border-border p-3">
                <h3 class="mb-2 text-sm font-semibold text-text-primary">Throughput</h3>
                <div class="grid grid-cols-3 gap-2 lg:grid-cols-5 xl:grid-cols-6">
                    <MetricCard
                        v-if="messagesIn"
                        label="Messages In"
                        :value="formatRate(messagesIn.perSecond)"
                        :subtext="`${formatNumber(messagesIn.total)} total`"
                        :health="messagesIn.status"
                        :importance="messagesIn.importance"
                    />
                    <MetricCard
                        v-if="messagesOut"
                        label="Messages Out"
                        :value="formatRate(messagesOut.perSecond)"
                        :subtext="`${formatNumber(messagesOut.total)} total`"
                        :health="messagesOut.status"
                        :importance="messagesOut.importance"
                    />
                    <MetricCard
                        v-if="bytesIn"
                        label="Bytes In"
                        :value="formatRate(bytesIn.perSecond)"
                        :subtext="`${formatBytes(bytesIn.total)} total`"
                        :health="bytesIn.status"
                        :importance="bytesIn.importance"
                    />
                    <MetricCard
                        v-if="bytesOut"
                        label="Bytes Out"
                        :value="formatRate(bytesOut.perSecond)"
                        :subtext="`${formatBytes(bytesOut.total)} total`"
                        :health="bytesOut.status"
                        :importance="bytesOut.importance"
                    />
                    <MetricCard
                        v-for="c in perf.stats.counters"
                        v-show="!['messages_received', 'messages_sent', 'bytes_received', 'bytes_sent'].includes(c.name)"
                        :key="c.name"
                        :label="c.name.replace(/_/g, ' ').replace(/\b\w/g, (ch: string) => ch.toUpperCase())"
                        :value="formatRate(c.perSecond)"
                        :subtext="`${formatNumber(c.total)} total`"
                        :health="c.status"
                        :importance="c.importance"
                    />
                </div>
            </div>

            <!-- Entity Counts (Gauges) -->
            <div v-if="perf.stats.gauges.length" class="rounded border border-border p-3">
                <h3 class="mb-2 text-sm font-semibold text-text-primary">Entity Counts</h3>
                <div class="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
                    <MetricCard
                        v-for="g in perf.stats.gauges"
                        :key="g.name"
                        :label="g.name.replace(/_/g, ' ').replace(/\b\w/g, (ch: string) => ch.toUpperCase())"
                        :value="formatNumber(g.value)"
                        :health="g.status"
                    />
                </div>
            </div>
        </template>

        <!-- Loading / Empty state -->
        <div v-else class="flex flex-1 items-center justify-center text-text-dim text-sm">
            {{ perf.loading ? 'Loading performance data...' : 'No data yet' }}
        </div>
    </div>
</template>
