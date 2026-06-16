#pragma once

// spawn_point.h
// NPC spawn point configuration

#include "core/types.h"
#include "world/position.h"

#include <algorithm>
#include <chrono>
#include <vector>
#include <random>

namespace hb::npc
{

// Spawn point for NPCs
struct spawn_point
{
    npc_id npc_type{};              // NPC template ID
    map_id map{};                   // Map to spawn on
    hb::world::position center{};   // Center of spawn area
    int16_t radius{5};              // Spawn radius from center
    int16_t max_count{1};           // Max spawned at once
    int32_t respawn_time_ms{60000}; // Per-monster respawn delay

    int16_t current_count{0}; // Currently alive

    // Per-individual respawn timers: each entry is the time at which ONE dead
    // monster from this point should come back. Killing one schedules exactly one
    // timer, independent of every other monster — so respawns are not gated on
    // clearing the whole group and are not reset by later kills.
    std::vector<std::chrono::steady_clock::time_point> respawn_queue;

    void on_spawn() { ++current_count; }

    void on_death()
    {
        if (current_count > 0)
        {
            --current_count;
        }
        respawn_queue.push_back(std::chrono::steady_clock::now() +
                                std::chrono::milliseconds(respawn_time_ms));
    }

    // Slots that were never populated yet (initial fill on map load / activation).
    // Steady state after the first fill keeps current_count + respawn_queue == max_count,
    // so this is only > 0 before a point is first filled.
    [[nodiscard]] auto initial_deficit() const -> int
    {
        return std::max(0, static_cast<int>(max_count) - static_cast<int>(current_count) -
                               static_cast<int>(respawn_queue.size()));
    }

    // If a queued per-monster respawn timer has elapsed, consume the earliest one
    // and return true (caller should then spawn one NPC).
    [[nodiscard]] auto pop_due_respawn(std::chrono::steady_clock::time_point now) -> bool
    {
        auto it = std::min_element(respawn_queue.begin(), respawn_queue.end());
        if (it != respawn_queue.end() && *it <= now)
        {
            respawn_queue.erase(it);
            return true;
        }
        return false;
    }

    [[nodiscard]] auto get_spawn_position() const -> hb::world::position
    {
        // Generate random offset within spawn radius
        static thread_local std::mt19937 rng{std::random_device{}()};
        std::uniform_int_distribution<int16_t> dist(-radius, radius);

        int16_t offset_x = dist(rng);
        int16_t offset_y = dist(rng);

        return hb::world::position{static_cast<int16_t>(center.x + offset_x),
                                   static_cast<int16_t>(center.y + offset_y)};
    }
};

// Spawn group - multiple spawn points that work together
struct spawn_group
{
    std::vector<spawn_point> points;
    bool active{true};

    void activate() { active = true; }
    void deactivate() { active = false; }
};

} // namespace hb::npc
