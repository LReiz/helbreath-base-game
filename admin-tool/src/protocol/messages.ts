export function makeLoginRequest(username: string, password: string) {
    return {
        type: 'login_request',
        data: { username, password },
    }
}

export function makeEnterAdminMode() {
    return {
        type: 'enter_admin_mode_request',
        data: {},
    }
}

export function makeAdminServerStats() {
    return {
        type: 'admin_server_stats_request',
        data: {},
    }
}

export function makeAdminListPlayers() {
    return {
        type: 'admin_list_players_request',
        data: {},
    }
}

export function makeAdminGetPlayer(playerName: string) {
    return {
        type: 'admin_get_player_request',
        data: { player_name: playerName },
    }
}

export function makeAdminKickPlayer(playerName: string, reason?: string) {
    return {
        type: 'admin_kick_player_request',
        data: { player_name: playerName, reason: reason ?? 'No reason given' },
    }
}

export function makeAdminBanPlayer(playerName: string, durationHours?: number, reason?: string) {
    return {
        type: 'admin_ban_player_request',
        data: {
            player_name: playerName,
            duration_hours: durationHours ?? 0,
            reason: reason ?? 'No reason given',
        },
    }
}

export function makeAdminUnbanPlayer(playerName: string) {
    return {
        type: 'admin_unban_player_request',
        data: { player_name: playerName },
    }
}

export function makeAdminTeleportPlayer(playerName: string, destMap: string, destX?: number, destY?: number) {
    return {
        type: 'admin_teleport_player_request',
        data: {
            player_name: playerName,
            dest_map: destMap,
            ...(destX !== undefined && { dest_x: destX }),
            ...(destY !== undefined && { dest_y: destY }),
        },
    }
}

export function makeAdminModifyPlayer(playerName: string, modifications: Record<string, unknown>) {
    return {
        type: 'admin_modify_player_request',
        data: { player_name: playerName, modifications },
    }
}

export function makeAdminListMaps() {
    return {
        type: 'admin_list_maps_request',
        data: {},
    }
}

export function makeAdminGetMap(mapName: string) {
    return {
        type: 'admin_get_map_request',
        data: { map_name: mapName },
    }
}

export function makeAdminSpawnNpc(npcName: string, mapName: string, x?: number, y?: number, count?: number) {
    return {
        type: 'admin_spawn_npc_request',
        data: {
            npc_name: npcName,
            map_name: mapName,
            ...(x !== undefined && { x }),
            ...(y !== undefined && { y }),
            ...(count !== undefined && { count }),
        },
    }
}

export function makeAdminKillNpc(entityId: number) {
    return {
        type: 'admin_kill_npc_request',
        data: { entity_id: entityId },
    }
}

export function makeAdminGetInventory(playerName: string) {
    return {
        type: 'admin_get_inventory_request',
        data: { player_name: playerName },
    }
}

export function makeAdminGiveItem(playerName: string, itemTemplateId: number, count?: number) {
    return {
        type: 'admin_give_item_request',
        data: {
            player_name: playerName,
            item_template_id: itemTemplateId,
            ...(count !== undefined && { count }),
        },
    }
}

export function makeAdminRemoveItem(playerName: string, inventorySlot: number, count?: number) {
    return {
        type: 'admin_remove_item_request',
        data: {
            player_name: playerName,
            inventory_slot: inventorySlot,
            ...(count !== undefined && { count }),
        },
    }
}

export function makeAdminListGuilds() {
    return {
        type: 'admin_list_guilds_request',
        data: {},
    }
}

export function makeAdminGetGuild(guildName: string) {
    return {
        type: 'admin_get_guild_request',
        data: { guild_name: guildName },
    }
}

export function makeAdminGetAccount(username: string) {
    return {
        type: 'admin_get_account_request',
        data: { username },
    }
}

export function makeAdminSubscribeMap(mapName: string) {
    return {
        type: 'admin_subscribe_map_request',
        data: { map_name: mapName },
    }
}

export function makeAdminSubscribePlayer(playerName: string) {
    return {
        type: 'admin_subscribe_player_request',
        data: { player_name: playerName },
    }
}

export function makeAdminUnsubscribe() {
    return {
        type: 'admin_unsubscribe_request',
        data: {},
    }
}

export function makeAdminAnnounce(message: string) {
    return {
        type: 'admin_broadcast_request',
        data: { message },
    }
}

export function makeAdminMutePlayer(playerName: string, durationMinutes?: number) {
    return {
        type: 'admin_mute_player_request',
        data: {
            player_name: playerName,
            ...(durationMinutes !== undefined && { duration_minutes: durationMinutes }),
        },
    }
}

export function makeAdminListItemTemplates(query?: string) {
    return {
        type: 'admin_list_item_templates_request',
        data: {
            ...(query !== undefined && { query }),
        },
    }
}

export function makeAdminListNpcTemplates(query?: string) {
    return {
        type: 'admin_list_npc_templates_request',
        data: {
            ...(query !== undefined && { query }),
        },
    }
}

export function makeAdminWarStatus() {
    return {
        type: 'admin_get_war_status_request',
        data: {},
    }
}

export function makeAdminGetAuditLog(count?: number, executorName?: string) {
    return {
        type: 'admin_get_audit_log_request',
        data: {
            ...(count !== undefined && { count }),
            ...(executorName !== undefined && { executor_name: executorName }),
        },
    }
}

export function makeAdminGetConfig() {
    return {
        type: 'admin_get_config_request',
        data: {},
    }
}

export function makeAdminSetConfig(values: Record<string, unknown>) {
    return {
        type: 'admin_set_config_request',
        data: { values },
    }
}

export function makeAdminReloadConfig() {
    return {
        type: 'admin_reload_config_request',
        data: {},
    }
}

export function makeAdminListScheduledTasks() {
    return {
        type: 'admin_list_scheduled_tasks_request',
        data: {},
    }
}

export function makeAdminCancelScheduledTask(tag: string) {
    return {
        type: 'admin_cancel_scheduled_task_request',
        data: { tag },
    }
}

export function makeAdminStartTask(tag: string, intervalMs?: number) {
    return {
        type: 'admin_start_task_request',
        data: {
            tag,
            ...(intervalMs !== undefined && { interval_ms: intervalMs }),
        },
    }
}

export function makeAdminRunQuery(queryName: string, params?: Record<string, unknown>) {
    return {
        type: 'admin_run_query_request',
        data: {
            query_name: queryName,
            ...(params !== undefined && { params }),
        },
    }
}

export function makeAdminListMapNpcs(mapName: string) {
    return {
        type: 'admin_list_map_npcs_request',
        data: { map_name: mapName },
    }
}

export function makeAdminListMapGroundItems(mapName: string) {
    return {
        type: 'admin_list_map_ground_items_request',
        data: { map_name: mapName },
    }
}

export function makeAdminRemoveGroundItem(mapName: string, x: number, y: number, itemId: number) {
    return {
        type: 'admin_remove_ground_item_request',
        data: { map_name: mapName, x, y, item_id: itemId },
    }
}

export function makeAdminGuildAction(guildName: string, action: string, targetPlayer?: string, rank?: number) {
    return {
        type: 'admin_guild_action_request',
        data: {
            guild_name: guildName,
            action,
            ...(targetPlayer !== undefined && { target_player: targetPlayer }),
            ...(rank !== undefined && { rank }),
        },
    }
}

export function makeAdminMessagePlayer(playerName: string, message: string) {
    return {
        type: 'admin_message_player_request',
        data: { player_name: playerName, message },
    }
}

export function makeAdminSetEnvironment(mapName?: string, weather?: number, hour?: number, minute?: number) {
    return {
        type: 'admin_set_environment_request',
        data: {
            ...(mapName !== undefined && { map_name: mapName }),
            ...(weather !== undefined && { weather }),
            ...(hour !== undefined && { hour }),
            ...(minute !== undefined && { minute }),
        },
    }
}

export function makeAdminShutdownServer(countdownSeconds?: number, reason?: string, cancel?: boolean) {
    return {
        type: 'admin_shutdown_server_request',
        data: {
            ...(countdownSeconds !== undefined && { countdown_seconds: countdownSeconds }),
            ...(reason !== undefined && { reason }),
            ...(cancel !== undefined && { cancel }),
        },
    }
}

export function makeAdminUnmutePlayer(playerName: string) {
    return {
        type: 'admin_unmute_player_request',
        data: { player_name: playerName },
    }
}

export function makeAdminGetItemTemplate(itemId?: number, itemName?: string) {
    return {
        type: 'admin_get_item_template_request',
        data: {
            ...(itemId !== undefined && { item_id: itemId }),
            ...(itemName !== undefined && { item_name: itemName }),
        },
    }
}

export function makeAdminGetNpcTemplate(npcId?: number, npcName?: string) {
    return {
        type: 'admin_get_npc_template_request',
        data: {
            ...(npcId !== undefined && { npc_id: npcId }),
            ...(npcName !== undefined && { npc_name: npcName }),
        },
    }
}

export function makeAdminListParties() {
    return {
        type: 'admin_list_parties_request',
        data: {},
    }
}

export function makeAdminSearchPlayers(
    query: string,
    levelMin?: number,
    levelMax?: number,
    mapName?: string,
    faction?: string,
    guildName?: string,
) {
    return {
        type: 'admin_search_players_request',
        data: {
            query,
            ...(levelMin !== undefined && { level_min: levelMin }),
            ...(levelMax !== undefined && { level_max: levelMax }),
            ...(mapName !== undefined && { map_name: mapName }),
            ...(faction !== undefined && { faction }),
            ...(guildName !== undefined && { guild_name: guildName }),
        },
    }
}

export function makeAdminModifySkills(playerName: string, action: string, skillType?: number, value?: number) {
    return {
        type: 'admin_modify_skills_request',
        data: {
            player_name: playerName,
            action,
            ...(skillType !== undefined && { skill_type: skillType }),
            ...(value !== undefined && { value }),
        },
    }
}

export function makeAdminModifySpells(playerName: string, action: string, spellId?: number) {
    return {
        type: 'admin_modify_spells_request',
        data: {
            player_name: playerName,
            action,
            ...(spellId !== undefined && { spell_id: spellId }),
        },
    }
}

export function makeAdminGetPlayerQuests(playerName: string) {
    return {
        type: 'admin_get_player_quests_request',
        data: { player_name: playerName },
    }
}

export function makeAdminQuestAction(playerName: string, action: string, questId: number) {
    return {
        type: 'admin_quest_action_request',
        data: { player_name: playerName, action, quest_id: questId },
    }
}

export function makeAdminRemoveEffects(playerName: string, mode: string, group?: string, effectId?: number) {
    return {
        type: 'admin_remove_effects_request',
        data: {
            player_name: playerName,
            mode,
            ...(group !== undefined && { group }),
            ...(effectId !== undefined && { effect_id: effectId }),
        },
    }
}

export function makeAdminCreateAccount(username: string, password: string, adminLevel?: number) {
    return {
        type: 'admin_create_account_request',
        data: {
            username,
            password,
            ...(adminLevel !== undefined && { admin_level: adminLevel }),
        },
    }
}

export function makeAdminChangePassword(username: string, newPassword: string) {
    return {
        type: 'admin_change_password_request',
        data: { username, new_password: newPassword },
    }
}

export function makeAdminSetAdminLevel(username: string, adminLevel: number) {
    return {
        type: 'admin_set_admin_level_request',
        data: { username, admin_level: adminLevel },
    }
}

export function makeAdminListSpawnPoints(mapName: string) {
    return {
        type: 'admin_list_spawn_points_request',
        data: { map_name: mapName },
    }
}

export function makeAdminListSpellTemplates() {
    return {
        type: 'admin_list_spell_templates_request',
        data: {},
    }
}

export function makeAdminGetSpellTemplate(spellId?: number, spellName?: string) {
    return {
        type: 'admin_get_spell_template_request',
        data: {
            ...(spellId !== undefined && { spell_id: spellId }),
            ...(spellName !== undefined && { spell_name: spellName }),
        },
    }
}

export function makeAdminSetMaintenanceMode(enabled: boolean, message?: string) {
    return {
        type: 'admin_set_maintenance_mode_request',
        data: {
            enabled,
            ...(message !== undefined && { message }),
        },
    }
}

export function makeAdminCreateCharacter(
    username: string,
    name: string,
    gender: number,
    hairStyle?: number,
    hairColor?: number,
    skinColor?: number,
    underwearColor?: number,
) {
    return {
        type: 'admin_create_character_request_admin',
        data: {
            username,
            name,
            gender,
            ...(hairStyle !== undefined && { hair_style: hairStyle }),
            ...(hairColor !== undefined && { hair_color: hairColor }),
            ...(skinColor !== undefined && { skin_color: skinColor }),
            ...(underwearColor !== undefined && { underwear_color: underwearColor }),
        },
    }
}

export function makeAdminDeleteCharacter(username: string, characterName: string) {
    return {
        type: 'admin_delete_character_request_admin',
        data: { username, character_name: characterName },
    }
}

export function makeAdminManageIpBans(action: string, ip?: string, reason?: string) {
    return {
        type: 'admin_manage_ip_bans_request',
        data: {
            action,
            ...(ip !== undefined && { ip }),
            ...(reason !== undefined && { reason }),
        },
    }
}

export function makeAdminPerfStats(includeTimings = true, includeCounters = true, includeGauges = true) {
    return {
        type: 'admin_perf_stats_request',
        data: {
            include_timing: includeTimings,
            include_counters: includeCounters,
            include_gauges: includeGauges,
        },
    }
}

export function makeAdminGetMapData(mapName: string) {
    return {
        type: 'admin_get_map_data_request',
        data: { map_name: mapName },
    }
}

export function makePing() {
    return {
        type: 'ping',
        data: {},
    }
}

export function makeAdminReadGameFile(file: string) {
    return {
        type: 'admin_read_game_file_request',
        data: { file },
    }
}

export function makeAdminWriteGameFile(file: string, content: string) {
    return {
        type: 'admin_write_game_file_request',
        data: { file, content },
    }
}
