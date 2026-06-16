#include "gameplay/dialog_callbacks.hpp"
#include "gameplay/game_state.hpp"
#include "entity/entity.hpp"
#include "ui/dialog_manager.hpp"
#include "ui/managed_dialog.hpp"
#include "ui/dialogs/icon_panel_dialog.hpp"
#include "ui/dialogs/system_menu_dialog.hpp"
#include "core/config.hpp"
#include "network/messages.hpp"
#include "debug/debug_stats.hpp"
#include <spdlog/spdlog.h>

namespace hb
{

void dialog_callbacks::initialize(game_state_manager& game)
{
    game_ = &game;
}

void dialog_callbacks::setup_callbacks()
{
    auto& ui = game_->ui();
    auto& network = game_->network();
    // inventory interactions are handled by ui_system's cross-dialog drag system
    auto& magic = game_->magic();
    auto& sounds = game_->sounds();

    // Login is now handled by sprite-based screen_manager, not widget dialogs
    // The callbacks are set up in initialize() via screens_.get_login_screen()

    // Character select dialog
    if (auto* select_dlg = dynamic_cast<character_select_dialog*>(ui.get_dialog(dialog_type::character_select)))
    {
        select_dlg->set_on_enter(
            [this](int32_t index)
            {
                const auto& chars = game_->characters();
                if (index >= 0 && index < static_cast<int32_t>(chars.size()))
                {
                    int32_t character_id = chars[index].id;
                    spdlog::info("Entering game with character '{}' (ID: {})", chars[index].name, character_id);
                    game_->request_enter_game(character_id);
                }
            });

        select_dlg->set_on_create(
            [this]()
            {
                spdlog::info("Opening character creation");
                game_->change_state(game_state::create_character);
            });

        select_dlg->set_on_delete(
            [](int32_t index)
            {
                spdlog::info("Delete character requested: {}", index);
                // TODO: Implement delete character request
            });
    }

    // Character create dialog
    if (auto* create_dlg = dynamic_cast<character_create_dialog*>(ui.get_dialog(dialog_type::character_create)))
    {
        create_dlg->set_on_create(
            [this](const character_create_dialog::character_data& data)
            {
                spdlog::info("Creating character: {} ({}, {})",
                             data.name,
                             data.warrior ? "Warrior" : "Mage",
                             data.gender == 0 ? "Male" : "Female");
                game_->change_state(game_state::select_character);
            });

        create_dlg->set_on_cancel([this]() { game_->change_state(game_state::select_character); });
    }

    // Character dialog — wire static data sources and callbacks
    // Note: set_player() and set_paperdoll_renderer() are called from ws_auth_handlers
    // after the player entity is created (setup_callbacks runs before enter_game)
    if (auto* char_dlg = dynamic_cast<character_dialog*>(ui.get_dialog(dialog_type::character_info)))
    {
        char_dlg->set_inventory(&game_->inventory());
        char_dlg->set_sprite_manager(&game_->sprites());

        // Stat allocation
        char_dlg->set_on_add_stat([&network](int stat_index) { network.request_add_stat(stat_index); });

        // Action buttons
        char_dlg->set_on_quest([this]() { game_->ui().toggle_dialog(dialog_type::quest); });
        char_dlg->set_on_party([this]() { game_->ui().toggle_dialog(dialog_type::party); });
        char_dlg->set_on_level_settings([this]() { game_->ui().toggle_dialog(dialog_type::level_up_settings); });
    }

    // Inventory dialog drag handled by ui_system cross-dialog drag system (wired in game_state)

    // Spellbook dialog - single click to cast
    if (auto* spell_dlg = dynamic_cast<spellbook_dialog*>(ui.get_dialog(dialog_type::spellbook)))
    {
        spell_dlg->set_on_spell_click(
            [&magic, &ui](uint16_t spell_id)
            {
                spdlog::info("Casting spell {} from spellbook", spell_id);
                magic.set_pending_spell(spell_id);
                ui.close_dialog(dialog_type::spellbook);
            });
    }

    // Skills dialog - skill usage
    if (auto* skill_dlg = dynamic_cast<skills_dialog*>(ui.get_dialog(dialog_type::skills)))
    {
        skill_dlg->set_on_skill_click([](uint16_t skill_id) { spdlog::debug("Skill {} clicked", skill_id); });
    }

    // Chat dialog - no callbacks needed; input is handled by chat_input_overlay

    // Shop dialog - buy/sell
    if (auto* shop_dlg = dynamic_cast<shop_dialog*>(ui.get_dialog(dialog_type::shop)))
    {
        shop_dlg->set_on_buy(
            [&network](size_t item_index, uint32_t quantity)
            { network.request_buy(static_cast<uint16_t>(item_index), static_cast<int32_t>(quantity)); });
    }

    // Bank dialog - deposit/withdraw
    if (auto* bank_dlg = dynamic_cast<bank_dialog*>(ui.get_dialog(dialog_type::bank)))
    {
        bank_dlg->set_on_withdraw([&network](int32_t slot) { network.request_bank_withdraw(slot); });
    }

    // Party dialog - party actions
    if (auto* party_dlg = dynamic_cast<party_dialog*>(ui.get_dialog(dialog_type::party)))
    {
        party_dlg->set_on_invite([&network](std::string_view name) { network.request_party_invite(name); });

        party_dlg->set_on_leave([&network]() { network.request_party_leave(); });
    }

    // Guild dialog - guild actions
    if (auto* guild_dlg = dynamic_cast<guild_dialog*>(ui.get_dialog(dialog_type::guild)))
    {
        auto& ws = game_->ws_handler();
        auto& guild = game_->guild();

        guild_dlg->set_on_create([&ws](std::string_view name, std::string_view tag)
                                 { ws.request_guild_create(name, tag); });

        guild_dlg->set_on_invite([&ws](std::string_view target) { ws.request_guild_invite(target); });

        guild_dlg->set_on_kick([&ws](std::string_view target) { ws.request_guild_kick(target); });

        guild_dlg->set_on_promote([&ws](std::string_view target) { ws.request_guild_promote(target); });

        guild_dlg->set_on_demote([&ws](std::string_view target) { ws.request_guild_demote(target); });

        guild_dlg->set_on_leave([&ws]() { ws.request_guild_leave(); });

        guild_dlg->set_on_disband([&ws]() { ws.request_guild_disband(); });

        guild_dlg->set_on_set_motd([&ws](std::string_view motd) { ws.request_guild_set_motd(motd); });

        guild_dlg->set_on_accept_invite([&ws]() { ws.request_guild_invite_respond(true); });

        guild_dlg->set_on_decline_invite([&ws]() { ws.request_guild_invite_respond(false); });

        // Refresh guild dialog when guild state changes
        guild.set_on_change(
            [this]()
            {
                auto* dlg = dynamic_cast<guild_dialog*>(game_->ui().get_dialog(dialog_type::guild));
                if (!dlg)
                    return;

                auto& g = game_->guild();
                if (g.in_guild())
                {
                    dlg->set_mode(guild_dialog_mode::guild_view);
                    dlg->set_guild_name(g.guild_name());
                    dlg->set_guild_tag(g.guild_tag());
                    dlg->set_guild_master(g.master_name());
                    dlg->set_motd(g.motd());
                    dlg->set_local_rank(g.rank());

                    std::vector<guild_dialog::member_display_info> display_members;
                    for (const auto& m : g.members())
                    {
                        display_members.push_back({
                            .name = m.name,
                            .rank_name = m.rank_name,
                            .rank_id = m.rank_id,
                            .is_online = m.is_online,
                        });
                    }
                    dlg->set_members(display_members);
                }
                else
                {
                    dlg->set_mode(guild_dialog_mode::no_guild);
                    dlg->clear_members();
                }

                if (g.has_pending_invite())
                {
                    const auto& inv = g.pending_invite();
                    dlg->set_pending_invite(inv.guild_name, inv.guild_tag, inv.inviter_name, inv.time_remaining);
                }
                else
                {
                    dlg->clear_pending_invite();
                }
            });

        // Request guild_info when dialog opens and player is in a guild
        // (guild_dialog visibility is toggled by the G hotkey)
    }

    // NPC dialog - conversation responses
    if (auto* npc_dlg = dynamic_cast<npc_dialog*>(ui.get_dialog(dialog_type::npc_dialog)))
    {
        npc_dlg->set_on_option_select([&network](int32_t option_id) { network.send_npc_response(option_id); });
    }

    // Trade dialog - player trading
    if (auto* trade_dlg = dynamic_cast<trade_dialog*>(ui.get_dialog(dialog_type::trade)))
    {
        trade_dlg->set_on_add_item([&network](int32_t slot) { network.request_trade_add_item(slot, slot); });

        trade_dlg->set_on_remove_item([&network](int32_t slot) { network.request_trade_remove_item(slot); });

        trade_dlg->set_on_confirm([&network]() { network.request_trade_confirm(); });

        trade_dlg->set_on_cancel([&network]() { network.request_trade_cancel(); });

        trade_dlg->set_on_set_gold([&network](uint32_t amount) { network.request_trade_set_gold(amount); });
    }

    // Craft dialog - item manufacturing
    if (auto* craft_dlg = dynamic_cast<craft_dialog*>(ui.get_dialog(dialog_type::manufacture)))
    {
        craft_dlg->set_on_craft([&network](int32_t recipe_index) { network.request_craft_item(recipe_index); });

        craft_dlg->set_on_add_ingredient([](int32_t slot)
                                         { spdlog::debug("Adding ingredient to craft slot {}", slot); });

        craft_dlg->set_on_remove_ingredient([](int32_t slot)
                                            { spdlog::debug("Removing ingredient from craft slot {}", slot); });
    }

    // Repair dialog - item repair
    if (auto* repair_dlg = dynamic_cast<repair_dialog*>(ui.get_dialog(dialog_type::repair)))
    {
        repair_dlg->set_on_repair([&network](int32_t inventory_slot) { network.request_repair_item(inventory_slot); });

        repair_dlg->set_on_repair_all([&network]() { network.request_repair_all(); });
    }

    // Map dialog - click on location walks the player there
    if (auto* map_dlg = dynamic_cast<map_dialog*>(ui.get_dialog(dialog_type::map)))
    {
        map_dlg->set_on_click_location(
            [this](int32_t x, int32_t y)
            {
                spdlog::debug("Map walk-to ({}, {})", x, y);
                game_->set_move_dest(x, y);
            });
    }

    // Helper lambda to open settings dialog directly (used by both icon panel types)
    auto open_settings = [this]()
    {
        if (auto* settings = dynamic_cast<settings_dialog*>(game_->ui().get_dialog(dialog_type::options)))
        {
            settings->set_ui_style(game_->ui().style());

            // Center the dialog based on current renderer dimensions
            if (auto* rend = game_->get_renderer())
            {
                auto b = settings->bounds();
                int32_t new_x = (static_cast<int32_t>(rend->width()) - b.width) / 2;
                int32_t new_y = (static_cast<int32_t>(rend->height()) - b.height) / 2;
                settings->set_position(new_x, new_y);
            }
        }
        game_->ui().toggle_dialog(dialog_type::options);
    };

    // Icon panel - bottom HUD buttons
    if (auto* panel = ui.get_icon_panel())
    {
        panel->set_on_character([this]() { game_->ui().toggle_dialog(dialog_type::character_info); });
        panel->set_on_inventory([this]() { game_->ui().toggle_dialog(dialog_type::inventory); });
        panel->set_on_spellbook([this]() { game_->ui().toggle_dialog(dialog_type::spellbook); });
        panel->set_on_skills([this]() { game_->ui().toggle_dialog(dialog_type::skills); });
        panel->set_on_chat_history([this]() { game_->ui().toggle_dialog(dialog_type::chat); });
        panel->set_on_system_menu(open_settings);
        panel->set_on_combat_indicator(
            [this]()
            {
                game_->toggle_combat_mode();
                spdlog::debug("Combat mode toggled via click: {}", game_->is_combat_mode() ? "attack" : "peace");
            });
        panel->set_on_button_sound([&sounds]() { sounds.play_ui_sound(14); });
    }
    // Extra initialization for code-based icon panel
    if (auto* icon_dlg = dynamic_cast<icon_panel_dialog*>(ui.get_dialog(dialog_type::icon_panel)))
    {
        icon_dlg->set_ui_style(ui.style());
        icon_dlg->set_sprite_manager(&game_->sprites());
    }

    // Settings dialog - tabbed game configuration
    if (auto* settings_dlg = dynamic_cast<settings_dialog*>(ui.get_dialog(dialog_type::options)))
    {
        // === Initialize from config ===
        const auto& video = config::instance().video();
        settings_dlg->set_resolution(video.screen_width, video.screen_height);
        settings_dlg->set_display_mode(video.fullscreen, video.borderless);
        settings_dlg->set_monitor_index(video.monitor_index);
        settings_dlg->set_vsync(video.vsync);
        settings_dlg->set_framerate(video.framerate_limit);
        settings_dlg->set_remember_position(video.remember_position);
        settings_dlg->set_show_debug_stats(video.show_debug_stats);
        settings_dlg->set_show_entity_info(video.show_entity_info);
        settings_dlg->set_show_fps(video.show_fps);
        settings_dlg->set_aspect_mode(video.aspect_mode);
        settings_dlg->set_scale_filter(video.scale_filter);
        settings_dlg->set_ui_scale(video.ui_scale);

        const auto& audio_cfg = config::instance().audio();
        settings_dlg->set_master_volume(audio_cfg.master_volume);
        settings_dlg->set_music_volume(audio_cfg.music_volume);
        settings_dlg->set_sound_volume(audio_cfg.sfx_volume);
        settings_dlg->set_music_enabled(audio_cfg.music_enabled);
        settings_dlg->set_sfx_enabled(audio_cfg.sfx_enabled);

        const auto& game_cfg = config::instance().game();
        settings_dlg->set_type_to_chat(game_cfg.type_to_chat);
        settings_dlg->set_show_damage_numbers(game_cfg.show_damage_numbers);
        settings_dlg->set_show_names(game_cfg.show_names);
        settings_dlg->set_show_guild_names(game_cfg.show_guild_names);
        settings_dlg->set_show_hp_bars(game_cfg.show_hp_bars);
        settings_dlg->set_camera_shake(game_cfg.camera_shake);
        settings_dlg->set_show_weather(game_cfg.show_weather);
        game_->weather().set_visible(game_cfg.show_weather);
        settings_dlg->set_show_tint(game_cfg.show_tint);
        game_->game_world().set_tint_visible(game_cfg.show_tint);
        settings_dlg->set_use_large_ground_items(game_cfg.use_large_ground_items);

        const auto& chat_cfg = config::instance().chat();
        settings_dlg->set_show_timestamps(chat_cfg.show_timestamps);
        settings_dlg->set_filter_profanity(chat_cfg.filter_profanity);
        settings_dlg->set_block_spam(chat_cfg.block_spam);

        // === Game tab callbacks ===
        settings_dlg->set_on_style_change(
            [this](ui_style style)
            {
                game_->set_ui_style(style);
                spdlog::info("UI style preview: {}", style == ui_style::classic ? "classic" : "modern");
            });

        settings_dlg->set_on_show_damage_numbers_change(
            [](bool v)
            {
                config::instance().game().show_damage_numbers = v;
                config::instance().save();
                spdlog::info("Show damage numbers: {}", v ? "ON" : "OFF");
            });

        settings_dlg->set_on_show_names_change(
            [](bool v)
            {
                config::instance().game().show_names = v;
                config::instance().save();
                spdlog::info("Show names: {}", v ? "ON" : "OFF");
            });

        settings_dlg->set_on_show_guild_names_change(
            [](bool v)
            {
                config::instance().game().show_guild_names = v;
                config::instance().save();
                spdlog::info("Show guild names: {}", v ? "ON" : "OFF");
            });

        settings_dlg->set_on_show_hp_bars_change(
            [](bool v)
            {
                config::instance().game().show_hp_bars = v;
                config::instance().save();
                spdlog::info("Show HP bars: {}", v ? "ON" : "OFF");
            });

        settings_dlg->set_on_camera_shake_change(
            [](bool v)
            {
                config::instance().game().camera_shake = v;
                config::instance().save();
                spdlog::info("Camera shake: {}", v ? "ON" : "OFF");
            });

        settings_dlg->set_on_show_weather_change(
            [this](bool v)
            {
                config::instance().game().show_weather = v;
                game_->weather().set_visible(v);
                config::instance().save();
                spdlog::info("Show weather: {}", v ? "ON" : "OFF");
            });

        settings_dlg->set_on_show_tint_change(
            [this](bool v)
            {
                config::instance().game().show_tint = v;
                game_->game_world().set_tint_visible(v);
                config::instance().save();
                spdlog::info("Show day/night tint: {}", v ? "ON" : "OFF");
            });

        settings_dlg->set_on_type_to_chat_change(
            [this](bool enabled)
            {
                spdlog::info("Type to chat: {}", enabled ? "ON" : "OFF");
                config::instance().game().type_to_chat = enabled;
                game_->chat_input().set_type_to_chat(enabled);
                config::instance().save();
            });

        settings_dlg->set_on_use_large_ground_items_change(
            [](bool enabled)
            {
                spdlog::info("Large ground items: {}", enabled ? "ON" : "OFF");
                config::instance().game().use_large_ground_items = enabled;
                config::instance().save();
            });

        // === Video tab callbacks ===
        settings_dlg->set_on_resolution_change(
            [this](
                uint32_t width, uint32_t height, bool fullscreen, bool borderless, int32_t monitor_x, int32_t monitor_y)
            {
                const char* mode = fullscreen ? "fullscreen" : (borderless ? "borderless" : "windowed");
                spdlog::info("Resolution change requested: {}x{} {}", width, height, mode);
                if (game_->change_resolution(width, height, fullscreen, borderless, monitor_x, monitor_y))
                {
                    spdlog::info("Resolution changed successfully");
                }
                else
                {
                    spdlog::warn("Failed to change resolution");
                }
            });

        settings_dlg->set_on_framerate_change(
            [this](uint32_t fps)
            {
                spdlog::info("Framerate limit changed to: {}", fps == 0 ? "unlimited" : std::to_string(fps));
                config::instance().video().framerate_limit = fps;
                if (auto* rend = game_->get_renderer(); rend && !config::instance().video().vsync)
                {
                    rend->window().setFramerateLimit(fps);
                }
            });

        settings_dlg->set_on_vsync_change(
            [this](bool vsync)
            {
                spdlog::info("VSync changed to: {}", vsync ? "enabled" : "disabled");
                auto& v = config::instance().video();
                v.vsync = vsync;
                if (auto* rend = game_->get_renderer())
                {
                    rend->window().setVerticalSyncEnabled(vsync);
                    rend->window().setFramerateLimit(vsync ? 0 : v.framerate_limit);
                }
            });

        settings_dlg->set_on_remember_position_change(
            [](bool remember)
            {
                spdlog::info("Remember window position: {}", remember ? "enabled" : "disabled");
                config::instance().video().remember_position = remember;
            });

        settings_dlg->set_on_apply(
            []()
            {
                spdlog::info("Settings applied");
                config::instance().save();
            });

        // === Audio tab callbacks ===
        settings_dlg->set_on_master_volume_change(
            [this](float volume)
            {
                if (auto* a = game_->get_audio())
                {
                    a->set_master_volume(volume);
                }
                config::instance().audio().master_volume = volume;
            });

        settings_dlg->set_on_music_volume_change(
            [this](float volume)
            {
                if (auto* a = game_->get_audio())
                {
                    a->set_music_volume(volume);
                }
                config::instance().audio().music_volume = volume;
            });

        settings_dlg->set_on_sound_volume_change(
            [this](float volume)
            {
                if (auto* a = game_->get_audio())
                {
                    a->set_sound_volume(volume);
                }
                config::instance().audio().sfx_volume = volume;
            });

        settings_dlg->set_on_music_enabled_change(
            [this](bool enabled)
            {
                spdlog::info("Music: {}", enabled ? "enabled" : "disabled");
                config::instance().audio().music_enabled = enabled;
                game_->sounds().set_music_enabled(enabled);
                config::instance().save();
            });

        settings_dlg->set_on_sfx_enabled_change(
            [this](bool enabled)
            {
                spdlog::info("SFX: {}", enabled ? "enabled" : "disabled");
                config::instance().audio().sfx_enabled = enabled;
                game_->sounds().set_sfx_enabled(enabled);
                config::instance().save();
            });

        // === Social tab callbacks ===
        settings_dlg->set_on_show_timestamps_change(
            [](bool v)
            {
                config::instance().chat().show_timestamps = v;
                config::instance().save();
            });

        settings_dlg->set_on_filter_profanity_change(
            [this](bool v)
            {
                config::instance().chat().filter_profanity = v;
                config::instance().save();
                // Tell the server to filter (or stop filtering) profanity for us
                auto msg = make_set_chat_preferences_request(v);
                game_->ws_connection().send(msg);
            });

        settings_dlg->set_on_block_spam_change(
            [](bool v)
            {
                config::instance().chat().block_spam = v;
                config::instance().save();
            });

        // === Debug tab callbacks ===
        settings_dlg->set_on_show_debug_stats_change(
            [](bool show)
            {
                spdlog::info("Debug stats: {}", show ? "ON" : "OFF");
                config::instance().video().show_debug_stats = show;
                debug::debug_stats::instance().set_visible(show);
                config::instance().save();
            });

        settings_dlg->set_on_show_fps_change(
            [](bool show)
            {
                spdlog::info("Show FPS: {}", show ? "ON" : "OFF");
                config::instance().video().show_fps = show;
                config::instance().save();
            });

        settings_dlg->set_on_show_entity_info_change(
            [](bool show)
            {
                spdlog::info("Entity info: {}", show ? "ON" : "OFF");
                debug::debug_stats::instance().set_entity_info_visible(show);
                config::instance().video().show_entity_info = show;
                config::instance().save();
            });

        settings_dlg->set_on_verbose_logging_change(
            [](bool verbose)
            {
                spdlog::info("Verbose logging: {}", verbose ? "ON" : "OFF");
                spdlog::set_level(verbose ? spdlog::level::debug : spdlog::level::info);
            });

        // === System tab callbacks ===
        settings_dlg->set_on_logout(
            [this]()
            {
                spdlog::info("Logout requested");
                game_->ws_connection().disconnect();
                game_->change_state(game_state::login);
            });

        settings_dlg->set_on_exit(
            [this]()
            {
                spdlog::info("Exit game requested");
                game_->change_state(game_state::quit);
            });

        // === Help tab callback ===
        settings_dlg->set_on_help(
            [this]()
            {
                game_->ui().close_dialog(dialog_type::options);
                auto* help_dlg = game_->ui().dialogs().create_help_dialog();
                if (help_dlg)
                {
                    help_dlg->open();
                }
                else
                {
                    game_->ui().open_dialog(dialog_type::help);
                }
            });
    }
}

} // namespace hb
