export type HealthStatus = 'good' | 'warning' | 'critical'

export type ImportanceLevel = 0 | 1 | 2 | 3 | 4

export interface TimingMetric {
    name: string
    importance: number
    status: HealthStatus
    avgMs: number
    minMs: number
    maxMs: number
    p99Ms: number
    samples: number
}

export interface CounterMetric {
    name: string
    importance: number
    status: HealthStatus
    total: number
    perSecond: number
}

export interface GaugeMetric {
    name: string
    value: number
    status: HealthStatus
}

export interface PerformanceStats {
    timings: TimingMetric[]
    counters: CounterMetric[]
    gauges: GaugeMetric[]
    serverHealth: HealthStatus
}
