import { ref } from 'vue'
import { useConnectionStore } from '@/stores/connection'
import { usePlayersStore } from '@/stores/players'
import { useServerStore } from '@/stores/server'
import { useTemplatesStore } from '@/stores/templates'
import { useEventsStore } from '@/stores/events'
import { useAuditStore } from '@/stores/audit'
import { useConfigStore } from '@/stores/config'
import { useSchedulerStore } from '@/stores/scheduler'
import { useDatabaseStore, AVAILABLE_QUERIES } from '@/stores/database'
import { useWorldStore } from '@/stores/world'
import { useAccountsStore } from '@/stores/accounts'
import {
    makeAdminAnnounce,
    makeAdminMutePlayer,
    makeAdminUnmutePlayer,
    makeAdminUnbanPlayer,
    makeAdminGuildAction,
    makeAdminMessagePlayer,
    makeAdminSetEnvironment,
    makeAdminShutdownServer,
    makeAdminSearchPlayers,
    makeAdminListParties,
    makeAdminListMaps,
    makeAdminGetMap,
    makeAdminSpawnNpc,
    makeAdminKillNpc,
    makeAdminGiveItem,
    makeAdminRemoveItem,
    makeAdminListGuilds,
    makeAdminGetGuild,
    makeAdminGetAccount,
} from '@/protocol/messages'
import { inferBuild, nationName } from '@/types/player'
import type { CommandHistoryEntry } from '@/types/admin'

interface CommandDef {
    name: string
    description: string
    usage: string
    execute: (args: string[]) => Promise<string>
}

export function useCommands() {
    const history = ref<CommandHistoryEntry[]>([])

    function getConnection() {
        return useConnectionStore()
    }

    function getPlayers() {
        return usePlayersStore()
    }

    function getServer() {
        return useServerStore()
    }

    function getTemplates() {
        return useTemplatesStore()
    }

    function getAudit() {
        return useAuditStore()
    }

    function getConfig() {
        return useConfigStore()
    }

    function getScheduler() {
        return useSchedulerStore()
    }

    function getDatabase() {
        return useDatabaseStore()
    }

    function getWorld() {
        return useWorldStore()
    }

    function getAccounts() {
        return useAccountsStore()
    }

    const commands: CommandDef[] = [
        {
            name: 'kick',
            description: 'Kick a player from the server',
            usage: 'kick <player_name> [reason]',
            async execute(args) {
                if (args.length < 1) return 'Usage: kick <player_name> [reason]'
                const reason = args.slice(1).join(' ') || undefined
                return await getPlayers().kickPlayer(args[0], reason)
            },
        },
        {
            name: 'ban',
            description: 'Ban a player',
            usage: 'ban <player_name> [duration_hours] [reason]',
            async execute(args) {
                if (args.length < 1) return 'Usage: ban <player_name> [duration_hours] [reason]'
                const durationHours = args.length > 1 ? parseInt(args[1], 10) : undefined
                const reason = args.slice(2).join(' ') || undefined
                return await getPlayers().banPlayer(args[0], durationHours, reason)
            },
        },
        {
            name: 'teleport',
            description: 'Teleport a player to a location',
            usage: 'teleport <player_name> <dest_map> [x] [y]',
            async execute(args) {
                if (args.length < 2) return 'Usage: teleport <player_name> <dest_map> [x] [y]'
                const destMap = args[1]
                const destX = args.length > 2 ? parseInt(args[2], 10) : undefined
                const destY = args.length > 3 ? parseInt(args[3], 10) : undefined
                return await getPlayers().teleportPlayer(args[0], destMap, destX, destY)
            },
        },
        {
            name: 'heal',
            description: 'Heal a player to full HP/MP/SP',
            usage: 'heal <player_name>',
            async execute(args) {
                if (args.length < 1) return 'Usage: heal <player_name>'
                return await getPlayers().modifyPlayer(args[0], { heal: true })
            },
        },
        {
            name: 'setlevel',
            description: 'Set a player\'s level',
            usage: 'setlevel <player_name> <level>',
            async execute(args) {
                if (args.length < 2) return 'Usage: setlevel <player_name> <level>'
                const level = parseInt(args[1], 10)
                if (isNaN(level) || level < 1 || level > 180) return 'Level must be 1-180'
                return await getPlayers().modifyPlayer(args[0], { level })
            },
        },
        {
            name: 'setgold',
            description: 'Set a player\'s gold',
            usage: 'setgold <player_name> <amount>',
            async execute(args) {
                if (args.length < 2) return 'Usage: setgold <player_name> <amount>'
                const gold = parseInt(args[1], 10)
                if (isNaN(gold) || gold < 0) return 'Gold must be >= 0'
                return await getPlayers().modifyPlayer(args[0], { gold })
            },
        },
        {
            name: 'inspect',
            description: 'View detailed player info',
            usage: 'inspect <player_name>',
            async execute(args) {
                if (args.length < 1) return 'Usage: inspect <player_name>'
                await getPlayers().inspectPlayer(args[0])
                const detail = getPlayers().selectedPlayerDetail
                if (!detail) return 'Failed to load player details'
                return [
                    `${detail.name} [Lv.${detail.level} ${inferBuild(detail.stats)}]`,
                    `Nation: ${nationName(detail.faction)} | Map: ${detail.map} (${detail.x}, ${detail.y})`,
                    `HP: ${detail.hp}/${detail.hpMax} | MP: ${detail.mp}/${detail.mpMax} | SP: ${detail.sp}/${detail.spMax}`,
                    `STR:${detail.stats.str} VIT:${detail.stats.vit} DEX:${detail.stats.dex} INT:${detail.stats.int} MAG:${detail.stats.mag} CHA:${detail.stats.cha}`,
                    `Gold: ${detail.gold} | EXP: ${detail.experience} | PK: ${detail.pkCount}`,
                    detail.guild ? `Guild: ${detail.guild}` : '',
                ].filter(Boolean).join('\n')
            },
        },
        {
            name: 'stats',
            description: 'Refresh server stats',
            usage: 'stats',
            async execute() {
                const connection = getConnection()
                const resp = await connection.sendRequest('admin_server_stats_request')
                const d = resp.data as Record<string, unknown>
                return `Players: ${d.player_count} | NPCs: ${d.npc_count} | Maps: ${d.map_count} | Guilds: ${d.guild_count}`
            },
        },
        {
            name: 'players',
            description: 'Refresh and list online players',
            usage: 'players',
            async execute() {
                await getPlayers().refreshList()
                const chars = getPlayers().activeCharacters
                if (chars.length === 0) return 'No players online'
                return chars.map(c => `  ${c.name} [Lv.${c.level}] ${c.map} (${c.x ?? '?'},${c.y ?? '?'})`).join('\n')
            },
        },
        {
            name: 'announce',
            description: 'Send a server-wide announcement',
            usage: 'announce <message>',
            async execute(args) {
                if (args.length < 1) return 'Usage: announce <message>'
                const message = args.join(' ')
                const msg = makeAdminAnnounce(message)
                await getConnection().sendRequest(msg.type, msg.data)
                return `Announcement sent: ${message}`
            },
        },
        {
            name: 'mute',
            description: 'Mute a player',
            usage: 'mute <player> [minutes]',
            async execute(args) {
                if (args.length < 1) return 'Usage: mute <player> [minutes]'
                const duration = args.length > 1 ? parseInt(args[1], 10) : undefined
                const msg = makeAdminMutePlayer(args[0], duration)
                const resp = await getConnection().sendRequest(msg.type, msg.data)
                const data = resp.data as Record<string, unknown>
                const dur = data.duration_minutes ? ` for ${data.duration_minutes}m` : ''
                return `Muted ${data.player_name}${dur}`
            },
        },
        {
            name: 'unmute',
            description: 'Unmute a player',
            usage: 'unmute <player>',
            async execute(args) {
                if (args.length < 1) return 'Usage: unmute <player>'
                const msg = makeAdminUnmutePlayer(args[0])
                const resp = await getConnection().sendRequest(msg.type, msg.data)
                const data = resp.data as Record<string, unknown>
                return `Unmuted ${data.player_name}`
            },
        },
        {
            name: 'search',
            description: 'Search online players by name',
            usage: 'search <query>',
            async execute(args) {
                if (args.length < 1) return 'Usage: search <query>'
                const query = args.join(' ')
                const msg = makeAdminSearchPlayers(query)
                const resp = await getConnection().sendRequest(msg.type, msg.data)
                const data = resp.data as Record<string, unknown>
                const players = data.players as { name: string; level: number; map: string; faction: number; guild?: string }[]
                if (!players || players.length === 0) return `No players matching "${query}"`
                return players.map(p => {
                    const guild = p.guild ? ` [${p.guild}]` : ''
                    return `  ${p.name} Lv.${p.level} ${p.map}${guild}`
                }).join('\n')
            },
        },
        {
            name: 'parties',
            description: 'List active parties',
            usage: 'parties',
            async execute() {
                const msg = makeAdminListParties()
                const resp = await getConnection().sendRequest(msg.type, msg.data)
                const data = resp.data as Record<string, unknown>
                const parties = data.parties as { id: number; member_count: number; members: { name: string; level: number; is_leader: boolean }[] }[]
                if (!parties || parties.length === 0) return 'No active parties'
                return parties.map(p => {
                    const members = p.members.map(m => `${m.is_leader ? '*' : ' '}${m.name} Lv.${m.level}`).join(', ')
                    return `  Party #${p.id} (${p.member_count}): ${members}`
                }).join('\n')
            },
        },
        {
            name: 'items',
            description: 'Search item templates',
            usage: 'items [search]',
            async execute(args) {
                const store = getTemplates()
                if (store.items.length === 0) await store.fetchItems()
                const query = args.join(' ').toLowerCase()
                const matches = query
                    ? store.items.filter(i => i.name.toLowerCase().includes(query))
                    : store.items.slice(0, 20)
                if (matches.length === 0) return 'No matching items'
                const lines = matches.slice(0, 20).map(i => `  [${i.templateId}] ${i.name} (type:${i.type} equip:${i.equipPos})`)
                const suffix = matches.length > 20 ? `\n  ... and ${matches.length - 20} more` : ''
                return lines.join('\n') + suffix
            },
        },
        {
            name: 'npcs',
            description: 'Search NPC templates',
            usage: 'npcs [search]',
            async execute(args) {
                const store = getTemplates()
                if (store.npcs.length === 0) await store.fetchNpcs()
                const query = args.join(' ').toLowerCase()
                const matches = query
                    ? store.npcs.filter(n => n.name.toLowerCase().includes(query))
                    : store.npcs.slice(0, 20)
                if (matches.length === 0) return 'No matching NPCs'
                const lines = matches.slice(0, 20).map(n => `  [${n.npcId}] ${n.name} (type:${n.type} lv:${n.level})`)
                const suffix = matches.length > 20 ? `\n  ... and ${matches.length - 20} more` : ''
                return lines.join('\n') + suffix
            },
        },
        {
            name: 'itemdetail',
            description: 'Show full item template details',
            usage: 'itemdetail <id_or_name>',
            async execute(args) {
                if (args.length < 1) return 'Usage: itemdetail <id_or_name>'
                const input = args.join(' ')
                const id = parseInt(input, 10)
                const store = getTemplates()
                const detail = isNaN(id)
                    ? await store.getItemDetail(undefined, input)
                    : await store.getItemDetail(id)
                if (!detail) return 'Item template not found'
                return Object.entries(detail)
                    .filter(([k]) => k !== 'success')
                    .map(([k, v]) => `  ${k}: ${JSON.stringify(v)}`)
                    .join('\n')
            },
        },
        {
            name: 'npcdetail',
            description: 'Show full NPC template details',
            usage: 'npcdetail <id_or_name>',
            async execute(args) {
                if (args.length < 1) return 'Usage: npcdetail <id_or_name>'
                const input = args.join(' ')
                const id = parseInt(input, 10)
                const store = getTemplates()
                const detail = isNaN(id)
                    ? await store.getNpcDetail(undefined, input)
                    : await store.getNpcDetail(id)
                if (!detail) return 'NPC template not found'
                return Object.entries(detail)
                    .filter(([k]) => k !== 'success')
                    .map(([k, v]) => `  ${k}: ${JSON.stringify(v)}`)
                    .join('\n')
            },
        },
        {
            name: 'war',
            description: 'Show war/crusade status',
            usage: 'war',
            async execute() {
                const server = getServer()
                await server.refresh()
                const ws = server.warStatus
                if (!ws) return 'War status unavailable'
                if (ws.wars.length === 0) return 'Status: Peace (no active wars)'
                return ws.wars.map(w => {
                    const a = w.aresdenScore
                    const e = w.elvineScore
                    return `  ${w.type} [${w.state}/${w.phase}] ${w.elapsedSeconds}s | A:${a.totalScore} E:${e.totalScore} (${w.participantCount} players)`
                }).join('\n')
            },
        },
        {
            name: 'audit',
            description: 'View audit log',
            usage: 'audit [count] [player]',
            async execute(args) {
                const count = args.length > 0 ? parseInt(args[0], 10) : undefined
                const executor = args.length > 1 ? args[1] : undefined
                const store = getAudit()
                await store.fetch(isNaN(count as number) ? undefined : count, executor)
                if (store.entries.length === 0) return 'No audit log entries'
                return store.entries.slice(0, 20).map(e => {
                    const status = e.success ? '+' : '-'
                    return `  [${status}] ${e.timestamp} ${e.executor}: ${e.command} → ${e.result}`
                }).join('\n')
            },
        },
        {
            name: 'config',
            description: 'View server config',
            usage: 'config [search]',
            async execute(args) {
                const store = getConfig()
                if (!store.config) await store.fetchConfig()
                const entries = store.flatEntries
                const query = args.join(' ').toLowerCase()
                const matches = query
                    ? entries.filter(e => e.key.toLowerCase().includes(query))
                    : entries
                if (matches.length === 0) return 'No matching config entries'
                return matches.slice(0, 30).map(e => {
                    const v = e.value === '***' ? '***' : JSON.stringify(e.value)
                    return `  ${e.key} = ${v}`
                }).join('\n') + (matches.length > 30 ? `\n  ... and ${matches.length - 30} more` : '')
            },
        },
        {
            name: 'setconfig',
            description: 'Set a config value',
            usage: 'setconfig <key> <value>',
            async execute(args) {
                if (args.length < 2) return 'Usage: setconfig <key> <value>'
                const key = args[0]
                let value: unknown = args.slice(1).join(' ')
                // Try to parse as JSON (numbers, booleans, etc.)
                try { value = JSON.parse(value as string) } catch { /* keep as string */ }
                const result = await getConfig().setConfig({ [key]: value })
                const parts: string[] = []
                if (result.applied.length) parts.push(`Applied: ${result.applied.join(', ')}`)
                if (result.skipped.length) parts.push(`Skipped: ${result.skipped.join(', ')}`)
                if (result.restartRequiredFor.length) parts.push(`Restart required: ${result.restartRequiredFor.join(', ')}`)
                return parts.join('\n') || 'No changes'
            },
        },
        {
            name: 'reloadconfig',
            description: 'Reload server config from disk',
            usage: 'reloadconfig',
            async execute() {
                const result = await getConfig().reloadConfig()
                if (!result.reloaded) return 'Config reload failed'
                const parts = ['Config reloaded']
                if (result.hotApplied.length) parts.push(`Hot-applied: ${result.hotApplied.join(', ')}`)
                if (result.restartRequiredFor.length) parts.push(`Restart required: ${result.restartRequiredFor.join(', ')}`)
                return parts.join('\n')
            },
        },
        {
            name: 'tasks',
            description: 'List scheduled tasks',
            usage: 'tasks',
            async execute() {
                const store = getScheduler()
                await store.fetchTasks()
                if (store.tasks.length === 0) return 'No scheduled tasks'
                return store.tasks.map(t => {
                    const next = t.nextFireMs > 0 ? `${(t.nextFireMs / 1000).toFixed(1)}s` : 'now'
                    const interval = t.intervalMs > 0 ? ` every ${(t.intervalMs / 1000).toFixed(1)}s` : ''
                    const rep = t.repeating ? ' (repeating)' : ''
                    return `  [${t.id}] ${t.tag} — next: ${next}${interval}${rep}`
                }).join('\n')
            },
        },
        {
            name: 'canceltask',
            description: 'Cancel a scheduled task',
            usage: 'canceltask <tag>',
            async execute(args) {
                if (args.length < 1) return 'Usage: canceltask <tag>'
                const cancelled = await getScheduler().cancelTask(args[0])
                return cancelled ? `Task "${args[0]}" cancelled` : `Failed to cancel task "${args[0]}"`
            },
        },
        {
            name: 'query',
            description: 'Run a predefined database query',
            usage: 'query <name> [param=value...]',
            async execute(args) {
                if (args.length < 1) {
                    return 'Available queries:\n' + AVAILABLE_QUERIES.map(q =>
                        `  ${q.name} — ${q.description}${q.params.length ? ' (' + q.params.map(p => p.name).join(', ') + ')' : ''}`
                    ).join('\n')
                }
                const queryName = args[0]
                const params: Record<string, unknown> = {}
                for (const arg of args.slice(1)) {
                    const eq = arg.indexOf('=')
                    if (eq > 0) {
                        const k = arg.substring(0, eq)
                        let v: unknown = arg.substring(eq + 1)
                        try { v = JSON.parse(v as string) } catch { /* keep as string */ }
                        params[k] = v
                    }
                }
                const store = getDatabase()
                await store.runQuery(queryName, Object.keys(params).length > 0 ? params : undefined)
                const r = store.result
                if (!r) return 'Query returned no results'
                if (r.rows.length === 0) return `Query "${r.queryName}": 0 rows`
                const header = r.columns.join(' | ')
                const rows = r.rows.slice(0, 20).map(row => row.map(String).join(' | '))
                const suffix = r.rowCount > 20 ? `\n  ... ${r.rowCount} total rows` : ''
                return `${r.queryName} (${r.rowCount} rows):\n  ${header}\n  ${rows.join('\n  ')}${suffix}`
            },
        },
        {
            name: 'mapnpcs',
            description: 'List NPCs on a map',
            usage: 'mapnpcs <map_name>',
            async execute(args) {
                if (args.length < 1) return 'Usage: mapnpcs <map_name>'
                const store = getWorld()
                await store.fetchNpcs(args[0])
                if (store.npcs.length === 0) return `No NPCs on ${args[0]}`
                return store.npcs.slice(0, 30).map(n => {
                    const alive = n.isAlive ? '' : ' [DEAD]'
                    return `  [${n.entityId}] ${n.name} Lv.${n.level} HP:${n.hp}/${n.maxHp} (${n.x},${n.y}) ${n.category}${alive}`
                }).join('\n') + (store.npcs.length > 30 ? `\n  ... ${store.npcs.length} total` : '')
            },
        },
        {
            name: 'grounditems',
            description: 'List ground items on a map',
            usage: 'grounditems <map_name>',
            async execute(args) {
                if (args.length < 1) return 'Usage: grounditems <map_name>'
                const store = getWorld()
                await store.fetchGroundItems(args[0])
                if (store.groundItems.length === 0) return `No ground items on ${args[0]}`
                return store.groundItems.slice(0, 30).map(i =>
                    `  [${i.itemId}] ${i.name} (${i.x},${i.y}) age:${i.ageSeconds}s`
                ).join('\n') + (store.groundItems.length > 30 ? `\n  ... ${store.groundItems.length} total` : '')
            },
        },
        {
            name: 'removeitem',
            description: 'Remove a ground item from a map',
            usage: 'removeitem <map> <x> <y> <item_id>',
            async execute(args) {
                if (args.length < 4) return 'Usage: removeitem <map> <x> <y> <item_id>'
                const [mapName, xStr, yStr, idStr] = args
                const x = parseInt(xStr, 10)
                const y = parseInt(yStr, 10)
                const itemId = parseInt(idStr, 10)
                if (isNaN(x) || isNaN(y) || isNaN(itemId)) return 'x, y, and item_id must be numbers'
                const removed = await getWorld().removeGroundItem(mapName, x, y, itemId)
                return removed ? `Removed item ${itemId} at (${x},${y}) on ${mapName}` : 'Failed to remove item'
            },
        },
        {
            name: 'guild',
            description: 'Guild management actions',
            usage: 'guild <disband|kick|setrank> <guild> [player] [rank]',
            async execute(args) {
                if (args.length < 2) return 'Usage: guild <disband|kick|setrank> <guild_name> [player] [rank]'
                const action = args[0].toLowerCase()
                const guildName = args[1]
                if (!['disband', 'kick', 'setrank'].includes(action)) {
                    return 'Action must be: disband, kick, or setrank'
                }
                if ((action === 'kick' || action === 'setrank') && args.length < 3) {
                    return `Usage: guild ${action} <guild_name> <player>${action === 'setrank' ? ' <rank>' : ''}`
                }
                const targetPlayer = args.length > 2 ? args[2] : undefined
                const rank = action === 'setrank' && args.length > 3 ? parseInt(args[3], 10) : undefined
                const msg = makeAdminGuildAction(guildName, action, targetPlayer, rank)
                const resp = await getConnection().sendRequest(msg.type, msg.data)
                const data = resp.data as Record<string, unknown>
                return `Guild ${action}: ${data.guild_name ?? guildName}${data.target_player ? ` (${data.target_player})` : ''}`
            },
        },
        {
            name: 'msg',
            description: 'Send a message to a player',
            usage: 'msg <player> <message>',
            async execute(args) {
                if (args.length < 2) return 'Usage: msg <player> <message>'
                const playerName = args[0]
                const message = args.slice(1).join(' ')
                const msg = makeAdminMessagePlayer(playerName, message)
                const resp = await getConnection().sendRequest(msg.type, msg.data)
                const data = resp.data as Record<string, unknown>
                return data.delivered ? `Message sent to ${playerName}` : `Failed to deliver message to ${playerName}`
            },
        },
        {
            name: 'env',
            description: 'Set environment (weather/time)',
            usage: 'env [map] [weather=N] [hour=N] [minute=N]',
            async execute(args) {
                let mapName: string | undefined
                let weather: number | undefined
                let hour: number | undefined
                let minute: number | undefined

                for (const arg of args) {
                    if (arg.startsWith('weather=')) weather = parseInt(arg.split('=')[1], 10)
                    else if (arg.startsWith('hour=')) hour = parseInt(arg.split('=')[1], 10)
                    else if (arg.startsWith('minute=')) minute = parseInt(arg.split('=')[1], 10)
                    else if (!mapName) mapName = arg
                }

                if (weather === undefined && hour === undefined && minute === undefined) {
                    return 'Usage: env [map_name] [weather=N] [hour=N] [minute=N]'
                }

                const msg = makeAdminSetEnvironment(mapName, weather, hour, minute)
                const resp = await getConnection().sendRequest(msg.type, msg.data)
                const data = resp.data as Record<string, unknown>
                const parts: string[] = []
                if (data.time_set) parts.push('Time updated')
                if (data.weather_set) parts.push('Weather updated')
                parts.push(`${data.maps_affected} map(s) affected`)
                return parts.join(', ')
            },
        },
        {
            name: 'shutdown',
            description: 'Shutdown server or cancel shutdown',
            usage: 'shutdown <seconds> [reason] / shutdown cancel',
            async execute(args) {
                if (args.length < 1) return 'Usage: shutdown <seconds> [reason] OR shutdown cancel'
                if (args[0].toLowerCase() === 'cancel') {
                    const msg = makeAdminShutdownServer(undefined, undefined, true)
                    await getConnection().sendRequest(msg.type, msg.data)
                    return 'Shutdown cancelled'
                }
                const seconds = parseInt(args[0], 10)
                if (isNaN(seconds) || seconds < 0) return 'Countdown must be a positive number'
                const reason = args.slice(1).join(' ') || undefined
                const msg = makeAdminShutdownServer(seconds, reason)
                await getConnection().sendRequest(msg.type, msg.data)
                return `Server shutdown in ${seconds}s${reason ? `: ${reason}` : ''}`
            },
        },
        {
            name: 'inventory',
            description: 'View player inventory and bank',
            usage: 'inventory <player>',
            async execute(args) {
                if (args.length < 1) return 'Usage: inventory <player>'
                const store = getPlayers()
                await store.fetchInventory(args[0])
                const inv = store.inventory
                const equip = store.equipment
                const bnk = store.bank
                const invLines = inv.length > 0
                    ? inv.map(i => `  [${i.slot}] ${i.name} x${i.count}`).join('\n')
                    : '  (empty)'
                const equipLines = equip.length > 0
                    ? equip.map(i => `  [${i.slot}] ${i.name}${i.durability != null ? ` dur:${i.durability}/${i.maxDurability}` : ''}`).join('\n')
                    : '  (empty)'
                const bnkLines = bnk.length > 0
                    ? bnk.map(i => `  [${i.slot}] ${i.name} x${i.count}`).join('\n')
                    : '  (empty)'
                return `Inventory (${inv.length}):\n${invLines}\nEquipment (${equip.length}):\n${equipLines}\nBank (${bnk.length}):\n${bnkLines}`
            },
        },
        {
            name: 'quests',
            description: 'View player quests',
            usage: 'quests <player>',
            async execute(args) {
                if (args.length < 1) return 'Usage: quests <player>'
                const store = getPlayers()
                await store.fetchQuests(args[0])
                const q = store.playerQuests
                if (!q) return 'Failed to load quests'
                if (q.active.length === 0) return `No active quests (${q.completedCount} completed)`
                const lines = q.active.map(quest => {
                    const objs = quest.objectives.map(o =>
                        `    ${o.complete ? '[x]' : '[ ]'} ${o.description} (${o.current}/${o.required})`
                    ).join('\n')
                    return `  ${quest.name} [${quest.status}] (ID:${quest.questId})\n${objs}`
                })
                return `Active quests (${q.completedCount} completed):\n${lines.join('\n')}`
            },
        },
        {
            name: 'spawns',
            description: 'List spawn points on a map',
            usage: 'spawns <map_name>',
            async execute(args) {
                if (args.length < 1) return 'Usage: spawns <map_name>'
                const store = getWorld()
                await store.fetchSpawnPoints(args[0])
                if (store.spawnPoints.length === 0) return `No spawn points on ${args[0]}`
                return store.spawnPoints.map(s =>
                    `  ${s.npcName} (type:${s.npcType}) at (${s.centerX},${s.centerY}) r:${s.radius} count:${s.currentCount}/${s.maxCount} respawn:${s.respawnTimeMs}ms`
                ).join('\n')
            },
        },
        {
            name: 'spells',
            description: 'Search spell templates',
            usage: 'spells [search]',
            async execute(args) {
                const store = getTemplates()
                if (store.spells.length === 0) await store.fetchSpells()
                const query = args.join(' ').toLowerCase()
                const matches = query
                    ? store.spells.filter(s => s.name.toLowerCase().includes(query) || s.category.toLowerCase().includes(query))
                    : store.spells.slice(0, 20)
                if (matches.length === 0) return 'No matching spells'
                const lines = matches.slice(0, 20).map(s => `  [${s.id}] ${s.name} (${s.category} ${s.element}) mana:${s.manaCost} lv:${s.levelRequirement}`)
                const suffix = matches.length > 20 ? `\n  ... and ${matches.length - 20} more` : ''
                return lines.join('\n') + suffix
            },
        },
        {
            name: 'spelldetail',
            description: 'Show full spell template details',
            usage: 'spelldetail <id_or_name>',
            async execute(args) {
                if (args.length < 1) return 'Usage: spelldetail <id_or_name>'
                const input = args.join(' ')
                const id = parseInt(input, 10)
                const store = getTemplates()
                const detail = isNaN(id)
                    ? await store.getSpellDetail(undefined, input)
                    : await store.getSpellDetail(id)
                if (!detail) return 'Spell template not found'
                return Object.entries(detail)
                    .filter(([k]) => k !== 'success')
                    .map(([k, v]) => `  ${k}: ${JSON.stringify(v)}`)
                    .join('\n')
            },
        },
        {
            name: 'ipbans',
            description: 'List IP bans',
            usage: 'ipbans',
            async execute() {
                const store = getAccounts()
                await store.fetchIpBans()
                if (store.ipBans.length === 0) return 'No IP bans'
                return store.ipBans.map(b =>
                    `  ${b.ip} — ${b.reason}${b.bannedAt ? ` (${b.bannedAt})` : ''}`
                ).join('\n')
            },
        },
        {
            name: 'skill',
            description: 'Modify player skills',
            usage: 'skill <set|reset|reset_all|add_exp> <player> [type] [value]',
            async execute(args) {
                if (args.length < 2) return 'Usage: skill <set|reset|reset_all|add_exp> <player> [type] [value]'
                const action = args[0]
                const player = args[1]
                const skillType = args.length > 2 ? parseInt(args[2], 10) : undefined
                const value = args.length > 3 ? parseInt(args[3], 10) : undefined
                return await getPlayers().modifySkills(player, action, skillType, value)
            },
        },
        {
            name: 'spellmod',
            description: 'Modify player spells',
            usage: 'spellmod <learn|forget|level_up|reset_cooldowns> <player> [spell_id]',
            async execute(args) {
                if (args.length < 2) return 'Usage: spellmod <learn|forget|level_up|reset_cooldowns> <player> [spell_id]'
                const action = args[0]
                const player = args[1]
                const spellId = args.length > 2 ? parseInt(args[2], 10) : undefined
                return await getPlayers().modifySpells(player, action, spellId)
            },
        },
        {
            name: 'questmod',
            description: 'Manipulate player quests',
            usage: 'questmod <accept|abandon|complete> <player> <quest_id>',
            async execute(args) {
                if (args.length < 3) return 'Usage: questmod <accept|abandon|complete> <player> <quest_id>'
                const action = args[0]
                const player = args[1]
                const questId = parseInt(args[2], 10)
                if (isNaN(questId)) return 'quest_id must be a number'
                return await getPlayers().questAction(player, action, questId)
            },
        },
        {
            name: 'removeeffect',
            description: 'Remove effects from a player',
            usage: 'removeeffect <player> <all|group|single> [id]',
            async execute(args) {
                if (args.length < 2) return 'Usage: removeeffect <player> <all|group|single> [id]'
                const player = args[0]
                const mode = args[1]
                const group = mode === 'group' && args.length > 2 ? args[2] : undefined
                const effectId = mode === 'single' && args.length > 2 ? parseInt(args[2], 10) : undefined
                return await getPlayers().removeEffects(player, mode, group, effectId)
            },
        },
        {
            name: 'createaccount',
            description: 'Create a new account',
            usage: 'createaccount <username> <password> [admin_level]',
            async execute(args) {
                if (args.length < 2) return 'Usage: createaccount <username> <password> [admin_level]'
                const adminLevel = args.length > 2 ? parseInt(args[2], 10) : undefined
                return await getAccounts().createAccount(args[0], args[1], adminLevel)
            },
        },
        {
            name: 'resetpassword',
            description: 'Reset account password',
            usage: 'resetpassword <username> <new_password>',
            async execute(args) {
                if (args.length < 2) return 'Usage: resetpassword <username> <new_password>'
                return await getAccounts().changePassword(args[0], args[1])
            },
        },
        {
            name: 'setadminlevel',
            description: 'Set account admin level',
            usage: 'setadminlevel <username> <level>',
            async execute(args) {
                if (args.length < 2) return 'Usage: setadminlevel <username> <level>'
                const level = parseInt(args[1], 10)
                if (isNaN(level)) return 'Level must be a number'
                return await getAccounts().setAdminLevel(args[0], level)
            },
        },
        {
            name: 'maintenance',
            description: 'Toggle maintenance mode',
            usage: 'maintenance <on|off> [message]',
            async execute(args) {
                if (args.length < 1) return 'Usage: maintenance <on|off> [message]'
                const enabled = args[0].toLowerCase() === 'on'
                const message = args.slice(1).join(' ') || undefined
                return await getServer().setMaintenanceMode(enabled, message)
            },
        },
        {
            name: 'createchar',
            description: 'Create a character for an account',
            usage: 'createchar <username> <name> <gender> [hair_style] [hair_color] [skin_color] [underwear_color]',
            async execute(args) {
                if (args.length < 3) return 'Usage: createchar <username> <name> <gender> [hair_style] [hair_color] [skin_color] [underwear_color]'
                const gender = parseInt(args[2], 10)
                if (isNaN(gender)) return 'Gender must be a number (1=male, 2=female)'
                const hairStyle = args.length > 3 ? parseInt(args[3], 10) : undefined
                const hairColor = args.length > 4 ? parseInt(args[4], 10) : undefined
                const skinColor = args.length > 5 ? parseInt(args[5], 10) : undefined
                const underwearColor = args.length > 6 ? parseInt(args[6], 10) : undefined
                return await getAccounts().createCharacter(args[0], args[1], gender, hairStyle, hairColor, skinColor, underwearColor)
            },
        },
        {
            name: 'deletechar',
            description: 'Delete a character from an account',
            usage: 'deletechar <username> <character_name>',
            async execute(args) {
                if (args.length < 2) return 'Usage: deletechar <username> <character_name>'
                return await getAccounts().deleteCharacter(args[0], args[1])
            },
        },
        {
            name: 'ipban',
            description: 'Add or remove an IP ban',
            usage: 'ipban <add|remove> <ip> [reason]',
            async execute(args) {
                if (args.length < 2) return 'Usage: ipban <add|remove> <ip> [reason]'
                const action = args[0].toLowerCase()
                if (action !== 'add' && action !== 'remove') return 'Action must be: add or remove'
                const ip = args[1]
                const reason = args.slice(2).join(' ') || undefined
                return await getAccounts().manageIpBans(action, ip, reason)
            },
        },
        {
            name: 'unban',
            description: 'Unban a player',
            usage: 'unban <player_name>',
            async execute(args) {
                if (args.length < 1) return 'Usage: unban <player_name>'
                const msg = makeAdminUnbanPlayer(args[0])
                const resp = await getConnection().sendRequest(msg.type, msg.data)
                const data = resp.data as Record<string, unknown>
                return `Unbanned ${data.username ?? args[0]}`
            },
        },
        {
            name: 'maps',
            description: 'List all maps',
            usage: 'maps',
            async execute() {
                const msg = makeAdminListMaps()
                const resp = await getConnection().sendRequest(msg.type, msg.data)
                const data = resp.data as Record<string, unknown>
                const maps = data.maps as { id: number; name: string; player_count: number; npc_count: number; width: number; height: number }[]
                if (!maps || maps.length === 0) return 'No maps'
                return maps.map(m =>
                    `  ${m.name} (${m.width}x${m.height}) players:${m.player_count} npcs:${m.npc_count}`
                ).join('\n')
            },
        },
        {
            name: 'mapinfo',
            description: 'Get detailed map info',
            usage: 'mapinfo <map_name>',
            async execute(args) {
                if (args.length < 1) return 'Usage: mapinfo <map_name>'
                const msg = makeAdminGetMap(args[0])
                const resp = await getConnection().sendRequest(msg.type, msg.data)
                const data = resp.data as Record<string, unknown>
                return Object.entries(data)
                    .filter(([k]) => k !== 'success')
                    .map(([k, v]) => `  ${k}: ${JSON.stringify(v)}`)
                    .join('\n')
            },
        },
        {
            name: 'spawn',
            description: 'Spawn NPC(s) on a map',
            usage: 'spawn <npc_name> <map_name> [x] [y] [count]',
            async execute(args) {
                if (args.length < 2) return 'Usage: spawn <npc_name> <map_name> [x] [y] [count]'
                const npcName = args[0]
                const mapName = args[1]
                const x = args.length > 2 ? parseInt(args[2], 10) : undefined
                const y = args.length > 3 ? parseInt(args[3], 10) : undefined
                const count = args.length > 4 ? parseInt(args[4], 10) : undefined
                const msg = makeAdminSpawnNpc(npcName, mapName, x, y, count)
                const resp = await getConnection().sendRequest(msg.type, msg.data)
                const data = resp.data as Record<string, unknown>
                return data.spawned ? `Spawned ${npcName} on ${mapName}` : `Failed to spawn ${npcName}`
            },
        },
        {
            name: 'killnpc',
            description: 'Kill an NPC by entity ID',
            usage: 'killnpc <entity_id>',
            async execute(args) {
                if (args.length < 1) return 'Usage: killnpc <entity_id>'
                const entityId = parseInt(args[0], 10)
                if (isNaN(entityId)) return 'entity_id must be a number'
                const msg = makeAdminKillNpc(entityId)
                const resp = await getConnection().sendRequest(msg.type, msg.data)
                const data = resp.data as Record<string, unknown>
                return `Killed NPC ${data.npc_name ?? entityId}`
            },
        },
        {
            name: 'give',
            description: 'Give an item to a player',
            usage: 'give <player> <item_template_id> [count]',
            async execute(args) {
                if (args.length < 2) return 'Usage: give <player> <item_template_id> [count]'
                const templateId = parseInt(args[1], 10)
                if (isNaN(templateId)) return 'item_template_id must be a number'
                const count = args.length > 2 ? parseInt(args[2], 10) : undefined
                const msg = makeAdminGiveItem(args[0], templateId, count)
                const resp = await getConnection().sendRequest(msg.type, msg.data)
                const data = resp.data as Record<string, unknown>
                return `Gave ${data.count ?? 1}x ${data.item_name} to ${data.player_name}`
            },
        },
        {
            name: 'take',
            description: 'Remove an item from a player\'s inventory',
            usage: 'take <player> <inventory_slot> [count]',
            async execute(args) {
                if (args.length < 2) return 'Usage: take <player> <inventory_slot> [count]'
                const slot = parseInt(args[1], 10)
                if (isNaN(slot)) return 'inventory_slot must be a number'
                const count = args.length > 2 ? parseInt(args[2], 10) : undefined
                const msg = makeAdminRemoveItem(args[0], slot, count)
                const resp = await getConnection().sendRequest(msg.type, msg.data)
                const data = resp.data as Record<string, unknown>
                return `Removed ${data.item_name} from ${data.player_name}`
            },
        },
        {
            name: 'guilds',
            description: 'List all guilds',
            usage: 'guilds',
            async execute() {
                const msg = makeAdminListGuilds()
                const resp = await getConnection().sendRequest(msg.type, msg.data)
                const data = resp.data as Record<string, unknown>
                const guilds = data.guilds as { id: number; name: string; tag: string; member_count: number; master_id: number }[]
                if (!guilds || guilds.length === 0) return 'No guilds'
                return guilds.map(g =>
                    `  [${g.tag}] ${g.name} (${g.member_count} members, master:${g.master_id})`
                ).join('\n')
            },
        },
        {
            name: 'guildinfo',
            description: 'Get detailed guild info',
            usage: 'guildinfo <guild_name>',
            async execute(args) {
                if (args.length < 1) return 'Usage: guildinfo <guild_name>'
                const msg = makeAdminGetGuild(args.join(' '))
                const resp = await getConnection().sendRequest(msg.type, msg.data)
                const data = resp.data as Record<string, unknown>
                const members = data.members as { name: string; rank: number; online: boolean; contribution?: number }[] | undefined
                const header = `Guild: [${data.tag}] ${data.name}${data.motd ? ` — ${data.motd}` : ''}`
                if (!members || members.length === 0) return header + '\n  No members'
                const memberLines = members.map(m =>
                    `  ${m.online ? '*' : ' '}${m.name} (rank:${m.rank}${m.contribution ? ` contrib:${m.contribution}` : ''})`
                ).join('\n')
                return `${header}\nMembers (${data.member_count}):\n${memberLines}`
            },
        },
        {
            name: 'starttask',
            description: 'Start a scheduled task',
            usage: 'starttask <tag> [interval_ms]',
            async execute(args) {
                if (args.length < 1) {
                    // Show available definitions
                    const store = getScheduler()
                    await store.fetchTasks()
                    if (store.definitions.length === 0) return 'No task definitions available'
                    return 'Available tasks:\n' + store.definitions.map(d =>
                        `  ${d.tag} — ${d.description} (${d.running ? 'RUNNING' : 'stopped'}, default: ${d.defaultIntervalMs}ms${d.repeating ? ', repeating' : ''})`
                    ).join('\n')
                }
                const intervalMs = args.length > 1 ? parseInt(args[1], 10) : undefined
                return await getScheduler().startTask(args[0], intervalMs)
            },
        },
        {
            name: 'account',
            description: 'Get account details',
            usage: 'account <username>',
            async execute(args) {
                if (args.length < 1) return 'Usage: account <username>'
                const msg = makeAdminGetAccount(args[0])
                const resp = await getConnection().sendRequest(msg.type, msg.data)
                const data = resp.data as Record<string, unknown>
                const chars = data.characters as { name: string; level: number; map: string; active: boolean }[] | undefined
                const lines = [
                    `Account: ${data.username}`,
                    `Admin Level: ${data.admin_level ?? 0}`,
                    data.created_at ? `Created: ${data.created_at}` : '',
                    data.last_login ? `Last Login: ${data.last_login}` : '',
                    data.banned ? `BANNED: ${data.ban_reason ?? 'no reason'}` : '',
                ].filter(Boolean)
                if (chars && chars.length > 0) {
                    lines.push('Characters:')
                    for (const c of chars) {
                        lines.push(`  ${c.active ? '*' : ' '}${c.name} Lv.${c.level} ${c.map}`)
                    }
                }
                return lines.join('\n')
            },
        },
        {
            name: 'help',
            description: 'Show available commands',
            usage: 'help',
            async execute() {
                return commands.map(c => `  ${c.usage.padEnd(45)} ${c.description}`).join('\n')
            },
        },
    ]

    function getSuggestions(input: string): CommandDef[] {
        const trimmed = input.trim().toLowerCase()
        if (!trimmed) return commands
        return commands.filter(c => c.name.startsWith(trimmed) || c.usage.startsWith(trimmed))
    }

    async function execute(input: string): Promise<void> {
        const trimmed = input.trim()
        if (!trimmed) return

        const parts = trimmed.split(/\s+/)
        const cmdName = parts[0].toLowerCase()
        const args = parts.slice(1)

        const cmd = commands.find(c => c.name === cmdName)

        let response: string
        let success = true

        if (!cmd) {
            response = `Unknown command: ${cmdName}. Type "help" for available commands.`
            success = false
        } else {
            try {
                response = await cmd.execute(args)
            } catch (err) {
                response = err instanceof Error ? err.message : 'Command failed'
                success = false
            }
        }

        history.value.push({
            input: trimmed,
            response,
            timestamp: new Date(),
            success,
        })

        // Log non-read-only commands to events
        const readOnlyCommands = new Set(['inspect', 'stats', 'players', 'help', 'items', 'npcs', 'war', 'audit', 'config', 'tasks', 'query', 'mapnpcs', 'grounditems', 'search', 'parties', 'itemdetail', 'npcdetail', 'inventory', 'quests', 'spawns', 'spells', 'spelldetail', 'ipbans', 'maps', 'mapinfo', 'guilds', 'guildinfo', 'account'])
        if (!readOnlyCommands.has(cmdName)) {
            const eventsStore = useEventsStore()
            eventsStore.logAdminAction(cmdName, args[0], success, response)
        }
    }

    function clearHistory(): void {
        history.value = []
    }

    return {
        history,
        getSuggestions,
        execute,
        clearHistory,
    }
}
