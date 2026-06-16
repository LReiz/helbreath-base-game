export interface ScheduledTask {
    id: number
    tag: string
    nextFireMs: number
    intervalMs: number
    repeating: boolean
}

export interface TaskDefinition {
    tag: string
    description: string
    defaultIntervalMs: number
    repeating: boolean
    running: boolean
}

export interface TasksState {
    tasks: ScheduledTask[]
    definitions: TaskDefinition[]
}
