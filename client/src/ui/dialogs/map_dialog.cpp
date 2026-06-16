#include "ui/dialogs/map_dialog.hpp"
#include "graphics/renderer.hpp"
#include "input/input.hpp"
#include "core/constants.hpp"
#include "world/map.hpp"
#include "world/tile.hpp"
#include "assets/tile_sprite_registry.hpp"
#include "assets/sprite.hpp"
#include <SFML/Graphics/Image.hpp>
#include <SFML/Graphics/Sprite.hpp>
#include <algorithm>
#include <format>
#include <cmath>

namespace hb
{

map_dialog::map_dialog() : dialog(dialog_type::map)
{
    set_title("World Map");
    set_bounds({100, 60, 440, 380});
    set_draggable(true);
    set_closeable(true);
    set_visible(false);
}

void map_dialog::update(float delta_time, const input& inp)
{
    dialog::update(delta_time, inp);
}

void map_dialog::render(renderer& rend)
{
    if (!visible_)
        return;

    dialog::render(rend);

    int32_t x = bounds_.x + 10;
    int32_t y = bounds_.y + 32;

    // Map name and coordinates
    rend.draw_text(map_name_, x, y, sf::Color(200, 200, 100));
    y += 18;

    std::string coords = std::format("Position: ({}, {})", player_x_, player_y_);
    rend.draw_text(coords, x, y, sf::Color(180, 180, 180), 11);
    y += 18;

    // Map display area
    map_area_x_ = x;
    map_area_y_ = y;
    map_area_w_ = bounds_.width - 20;
    map_area_h_ = 240;

    render_map_area(rend, map_area_x_, map_area_y_, map_area_w_, map_area_h_);
    y += map_area_h_ + 8;

    // Legend
    render_legend(rend, x, y);

    // Zoom controls
    int32_t zoom_x = bounds_.x + bounds_.width - 80;
    int32_t zoom_y = bounds_.y + bounds_.height - 35;

    rend.draw_rect(zoom_x, zoom_y, 30, 24, sf::Color(50, 50, 65), true);
    rend.draw_rect(zoom_x, zoom_y, 30, 24, sf::Color(80, 80, 100), false);
    rend.draw_text("-", zoom_x + 11, zoom_y + 4, sf::Color::White);

    rend.draw_rect(zoom_x + 35, zoom_y, 30, 24, sf::Color(50, 50, 65), true);
    rend.draw_rect(zoom_x + 35, zoom_y, 30, 24, sf::Color(80, 80, 100), false);
    rend.draw_text("+", zoom_x + 45, zoom_y + 4, sf::Color::White);

    // Zoom level indicator
    std::string zoom_text = std::format("{:.0f}%", zoom_level_ * 100.0f);
    rend.draw_text(zoom_text, zoom_x - 40, zoom_y + 6, sf::Color(150, 150, 150), 11);

    // Hovered location tooltip
    if (hovered_location_.has_value())
    {
        auto [hx, hy] = hovered_location_.value();
        std::string tooltip = std::format("({}, {})", hx, hy);
        rend.draw_rect(map_area_x_ + map_area_w_ - 60, map_area_y_ + 4, 55, 16, sf::Color(0, 0, 0, 180), true);
        rend.draw_text(tooltip, map_area_x_ + map_area_w_ - 58, map_area_y_ + 6, sf::Color::White, 10);
    }
}

// Sample a representative (average) color for a tile/object sprite, cached by id.
sf::Color map_dialog::terrain_color(int16_t sprite_id)
{
    if (auto it = terrain_color_cache_.find(sprite_id); it != terrain_color_cache_.end())
        return it->second;

    sf::Color result(72, 110, 64); // fallback ground green
    if (tiles_)
    {
        if (const sprite* spr = tiles_->get_sprite(sprite_id); spr && spr->frame_count() > 0)
        {
            const sf::Image img = spr->texture().copyToImage();
            const auto size = img.getSize();
            if (size.x > 0 && size.y > 0)
            {
                uint64_t r = 0, g = 0, b = 0, n = 0;
                // Sample a coarse grid of pixels, ignoring fully transparent ones.
                const unsigned step_x = std::max(1u, size.x / 8);
                const unsigned step_y = std::max(1u, size.y / 8);
                for (unsigned py = 0; py < size.y; py += step_y)
                {
                    for (unsigned px = 0; px < size.x; px += step_x)
                    {
                        sf::Color p = img.getPixel({px, py});
                        if (p.a < 16)
                            continue;
                        r += p.r;
                        g += p.g;
                        b += p.b;
                        ++n;
                    }
                }
                if (n > 0)
                    result = sf::Color(static_cast<std::uint8_t>(r / n),
                                       static_cast<std::uint8_t>(g / n),
                                       static_cast<std::uint8_t>(b / n));
            }
        }
    }
    terrain_color_cache_.emplace(sprite_id, result);
    return result;
}

void map_dialog::build_minimap()
{
    minimap_ready_ = false;
    if (!map_ptr_ || !map_ptr_->is_loaded())
        return;

    const int32_t w = map_ptr_->width();
    const int32_t h = map_ptr_->height();
    if (w <= 0 || h <= 0)
        return;

    sf::Image img;
    img.resize({static_cast<unsigned>(w), static_cast<unsigned>(h)}, sf::Color(12, 16, 20));

    auto blend = [](sf::Color a, sf::Color b, float t) -> sf::Color
    {
        return sf::Color(static_cast<std::uint8_t>(a.r + (b.r - a.r) * t),
                         static_cast<std::uint8_t>(a.g + (b.g - a.g) * t),
                         static_cast<std::uint8_t>(a.b + (b.b - a.b) * t));
    };

    for (int32_t ty = 0; ty < h; ++ty)
    {
        for (int32_t tx = 0; tx < w; ++tx)
        {
            const tile& t = map_ptr_->get_tile(tx, ty);

            // Base = the actual terrain sprite's average color (authentic look).
            sf::Color c = terrain_color(t.terrain_id);

            // Overlay objects (buildings, trees, decorations) with their own color.
            if (t.object_id != 0)
                c = blend(c, terrain_color(t.object_id), 0.65f);

            // Semantic tints for special tiles so they stand out.
            if (t.is_water())
                c = blend(c, sf::Color(46, 78, 140), 0.5f);
            if (t.is_teleport())
                c = sf::Color(190, 90, 205);

            img.setPixel({static_cast<unsigned>(tx), static_cast<unsigned>(ty)}, c);
        }
    }

    minimap_ready_ = minimap_tex_.loadFromImage(img);
    minimap_tex_.setSmooth(true);
    minimap_for_ = std::string(map_ptr_->name());
}

void map_dialog::render_map_area(renderer& rend, int32_t x, int32_t y, int32_t width, int32_t height)
{
    // Background
    rend.draw_rect(x, y, width, height, sf::Color(20, 30, 40), true);

    // (Re)build the terrain minimap when the map changes
    if (map_ptr_ && map_ptr_->is_loaded() && minimap_for_ != std::string(map_ptr_->name()))
        build_minimap();

    const bool have_terrain = minimap_ready_ && map_ptr_ && map_ptr_->width() > 0 && map_ptr_->height() > 0;
    const int32_t mw = have_terrain ? map_ptr_->width() : map_width_;
    const int32_t mh = have_terrain ? map_ptr_->height() : map_height_;

    if (have_terrain)
    {
        sf::Sprite spr(minimap_tex_);
        spr.setPosition({static_cast<float>(x), static_cast<float>(y)});
        spr.setScale({static_cast<float>(width) / mw, static_cast<float>(height) / mh});
        rend.window().draw(spr);
    }
    else
    {
        // No terrain yet — faint grid as a placeholder
        sf::Color grid_color(40, 50, 60);
        for (int32_t gx = x; gx < x + width; gx += 32)
            rend.draw_line(gx, y, gx, y + height, grid_color);
        for (int32_t gy = y; gy < y + height; gy += 32)
            rend.draw_line(x, gy, x + width, gy, grid_color);
    }

    rend.draw_rect(x, y, width, height, sf::Color(60, 70, 80), false); // border

    // Whole-map projection: tile (tx,ty) -> pixel within the area
    auto to_area = [&](int32_t tx, int32_t ty) -> std::pair<int32_t, int32_t>
    {
        int32_t ax = x + (mw > 0 ? static_cast<int32_t>(static_cast<float>(tx) / mw * width) : 0);
        int32_t ay = y + (mh > 0 ? static_cast<int32_t>(static_cast<float>(ty) / mh * height) : 0);
        return {ax, ay};
    };

    // Render markers (party / enemies / npcs / teleports)
    for (const auto& marker : markers_)
    {
        bool should_show = false;
        switch (marker.type)
        {
        case 0: should_show = true; break;
        case 1: should_show = show_party_; break;
        case 2: should_show = show_enemies_; break;
        case 3: should_show = show_npcs_; break;
        case 4: should_show = show_teleports_; break;
        }
        if (!should_show)
            continue;

        // marker.x/y are tile coordinates
        auto [mx, my] = to_area(marker.x, marker.y);
        if (mx >= x && mx < x + width && my >= y && my < y + height)
        {
            int32_t size = (marker.type == 0) ? 6 : 4;
            rend.draw_rect(mx - size / 2, my - size / 2, size, size, marker.color, true);
            if (marker.type <= 1 && !marker.name.empty())
                rend.draw_text(
                    marker.name, mx - static_cast<int32_t>(marker.name.length() * 2), my - 12, marker.color, 9);
        }
    }

    // Draw the player at its true position on the whole map
    auto [px, py] = to_area(player_x_, player_y_);
    px = std::clamp(px, x, x + width - 1);
    py = std::clamp(py, y, y + height - 1);
    rend.draw_rect(px - 3, py - 3, 7, 7, sf::Color(120, 255, 120), true);
    rend.draw_rect(px - 4, py - 4, 9, 9, sf::Color::White, false);
}

map_dialog::rect_i map_dialog::docked_rect(int32_t screen_w, int32_t screen_h)
{
    constexpr int32_t w = 192;
    constexpr int32_t h = 152;
    constexpr int32_t margin = 8;
    (void)screen_h;
    return rect_i{screen_w - w - margin, margin, w, h};
}

void map_dialog::render_docked(renderer& rend)
{
    const auto r = docked_rect(static_cast<int32_t>(rend.width()), static_cast<int32_t>(rend.height()));

    // Frame + background
    rend.draw_rect(r.x - 2, r.y - 2, r.w + 4, r.h + 4, sf::Color(20, 18, 14, 230), true);
    rend.draw_rect(r.x - 2, r.y - 2, r.w + 4, r.h + 4, sf::Color(120, 96, 60), false);

    // (Re)build terrain when the map changes
    if (map_ptr_ && map_ptr_->is_loaded() && minimap_for_ != std::string(map_ptr_->name()))
        build_minimap();

    const bool have_terrain = minimap_ready_ && map_ptr_ && map_ptr_->width() > 0 && map_ptr_->height() > 0;
    const int32_t mw = have_terrain ? map_ptr_->width() : map_width_;
    const int32_t mh = have_terrain ? map_ptr_->height() : map_height_;

    if (have_terrain)
    {
        sf::Sprite spr(minimap_tex_);
        spr.setPosition({static_cast<float>(r.x), static_cast<float>(r.y)});
        spr.setScale({static_cast<float>(r.w) / mw, static_cast<float>(r.h) / mh});
        rend.window().draw(spr);
    }
    else
    {
        rend.draw_rect(r.x, r.y, r.w, r.h, sf::Color(20, 30, 40), true);
    }

    // Player marker at true position
    if (mw > 0 && mh > 0)
    {
        int32_t px = std::clamp(r.x + static_cast<int32_t>(static_cast<float>(player_x_) / mw * r.w), r.x, r.x + r.w - 1);
        int32_t py = std::clamp(r.y + static_cast<int32_t>(static_cast<float>(player_y_) / mh * r.h), r.y, r.y + r.h - 1);
        rend.draw_rect(px - 2, py - 2, 5, 5, sf::Color(120, 255, 120), true);
        rend.draw_rect(px - 3, py - 3, 7, 7, sf::Color::White, false);
    }

    // Map name label
    rend.draw_text(map_name_, r.x + 3, r.y + 2, sf::Color(230, 220, 160), 10);
}

bool map_dialog::handle_docked_click(int32_t mx, int32_t my, int32_t screen_w, int32_t screen_h)
{
    const auto r = docked_rect(screen_w, screen_h);
    if (mx < r.x || mx >= r.x + r.w || my < r.y || my >= r.y + r.h)
        return false;

    const int32_t mw = (map_ptr_ && map_ptr_->is_loaded()) ? map_ptr_->width() : map_width_;
    const int32_t mh = (map_ptr_ && map_ptr_->is_loaded()) ? map_ptr_->height() : map_height_;
    if (mw > 0 && mh > 0 && on_click_location_)
    {
        int32_t tile_x = (mx - r.x) * mw / r.w;
        int32_t tile_y = (my - r.y) * mh / r.h;
        on_click_location_(tile_x, tile_y);
    }
    return true;
}

void map_dialog::render_legend(renderer& rend, int32_t x, int32_t y)
{
    rend.draw_text("Legend:", x, y, sf::Color(180, 180, 180), 11);

    int32_t legend_x = x + 50;
    int32_t spacing = 65;

    // Player
    rend.draw_rect(legend_x, y + 2, 8, 8, sf::Color(100, 200, 100), true);
    rend.draw_text("You", legend_x + 12, y, sf::Color(100, 200, 100), 10);
    legend_x += spacing;

    // Party
    if (show_party_)
    {
        rend.draw_rect(legend_x, y + 2, 6, 6, sf::Color(100, 150, 255), true);
        rend.draw_text("Party", legend_x + 10, y, sf::Color(100, 150, 255), 10);
        legend_x += spacing;
    }

    // Enemies
    if (show_enemies_)
    {
        rend.draw_rect(legend_x, y + 2, 6, 6, sf::Color(255, 100, 100), true);
        rend.draw_text("Enemy", legend_x + 10, y, sf::Color(255, 100, 100), 10);
        legend_x += spacing;
    }

    // NPCs
    if (show_npcs_)
    {
        rend.draw_rect(legend_x, y + 2, 6, 6, sf::Color(255, 220, 100), true);
        rend.draw_text("NPC", legend_x + 10, y, sf::Color(255, 220, 100), 10);
        legend_x += spacing;
    }

    // Teleports
    if (show_teleports_)
    {
        rend.draw_rect(legend_x, y + 2, 6, 6, sf::Color(200, 100, 255), true);
        rend.draw_text("Warp", legend_x + 10, y, sf::Color(200, 100, 255), 10);
    }
}

std::pair<int32_t, int32_t> map_dialog::world_to_map(
    int32_t world_x, int32_t world_y, int32_t area_x, int32_t area_y, int32_t area_w, int32_t area_h) const
{
    // Calculate visible world area based on zoom and pan
    float visible_world_w = map_width_ / zoom_level_;
    float visible_world_h = map_height_ / zoom_level_;

    // Center on player with pan offset
    float center_x = static_cast<float>(player_x_) + pan_x_;
    float center_y = static_cast<float>(player_y_) + pan_y_;

    float world_left = center_x - visible_world_w / 2.0f;
    float world_top = center_y - visible_world_h / 2.0f;

    // Convert world position to map area position
    float rel_x = (world_x - world_left) / visible_world_w;
    float rel_y = (world_y - world_top) / visible_world_h;

    int32_t map_x = area_x + static_cast<int32_t>(rel_x * area_w);
    int32_t map_y = area_y + static_cast<int32_t>(rel_y * area_h);

    return {map_x, map_y};
}

std::optional<std::pair<int32_t, int32_t>>
map_dialog::map_to_world(int32_t mx, int32_t my, int32_t area_x, int32_t area_y, int32_t area_w, int32_t area_h) const
{
    if (mx < area_x || mx >= area_x + area_w || my < area_y || my >= area_y + area_h)
    {
        return std::nullopt;
    }

    float visible_world_w = map_width_ / zoom_level_;
    float visible_world_h = map_height_ / zoom_level_;

    float center_x = static_cast<float>(player_x_) + pan_x_;
    float center_y = static_cast<float>(player_y_) + pan_y_;

    float world_left = center_x - visible_world_w / 2.0f;
    float world_top = center_y - visible_world_h / 2.0f;

    float rel_x = static_cast<float>(mx - area_x) / area_w;
    float rel_y = static_cast<float>(my - area_y) / area_h;

    int32_t world_x = static_cast<int32_t>(world_left + rel_x * visible_world_w);
    int32_t world_y = static_cast<int32_t>(world_top + rel_y * visible_world_h);

    return std::make_pair(world_x, world_y);
}

bool map_dialog::handle_mouse_down(int32_t x, int32_t y, sf::Mouse::Button btn)
{
    if (!visible_)
        return false;

    // Zoom buttons
    int32_t zoom_x = bounds_.x + bounds_.width - 80;
    int32_t zoom_y = bounds_.y + bounds_.height - 35;

    ui_rect zoom_out_btn{zoom_x, zoom_y, 30, 24};
    if (zoom_out_btn.contains(x, y) && btn == sf::Mouse::Button::Left)
    {
        zoom_out();
        return true;
    }

    ui_rect zoom_in_btn{zoom_x + 35, zoom_y, 30, 24};
    if (zoom_in_btn.contains(x, y) && btn == sf::Mouse::Button::Left)
    {
        zoom_in();
        return true;
    }

    // Map area click
    ui_rect map_area{map_area_x_, map_area_y_, map_area_w_, map_area_h_};
    if (map_area.contains(x, y))
    {
        if (btn == sf::Mouse::Button::Left)
        {
            // Whole-map projection inverse (matches the terrain render)
            const int32_t mw = (map_ptr_ && map_ptr_->is_loaded()) ? map_ptr_->width() : map_width_;
            const int32_t mh = (map_ptr_ && map_ptr_->is_loaded()) ? map_ptr_->height() : map_height_;
            if (mw > 0 && mh > 0 && map_area_w_ > 0 && map_area_h_ > 0 && on_click_location_)
            {
                int32_t tile_x = (x - map_area_x_) * mw / map_area_w_;
                int32_t tile_y = (y - map_area_y_) * mh / map_area_h_;
                on_click_location_(tile_x, tile_y);
            }
        }
        else if (btn == sf::Mouse::Button::Right)
        {
            // Start panning
            dragging_ = true;
            drag_start_x_ = x;
            drag_start_y_ = y;
        }
        return true;
    }

    return dialog::handle_mouse_down(x, y, btn);
}

bool map_dialog::handle_mouse_move(int32_t x, int32_t y)
{
    if (!visible_)
        return false;

    // Update hovered location
    auto world_pos = map_to_world(x, y, map_area_x_, map_area_y_, map_area_w_, map_area_h_);
    hovered_location_ = world_pos;

    // Handle panning
    if (dragging_)
    {
        float scale = map_width_ / (map_area_w_ * zoom_level_);
        pan_x_ -= static_cast<int32_t>((x - drag_start_x_) * scale);
        pan_y_ -= static_cast<int32_t>((y - drag_start_y_) * scale);
        drag_start_x_ = x;
        drag_start_y_ = y;
        return true;
    }

    return dialog::handle_mouse_move(x, y);
}

bool map_dialog::handle_key_press(sf::Keyboard::Key key)
{
    if (!visible_)
        return false;

    if (key == sf::Keyboard::Key::Add || key == sf::Keyboard::Key::Equal)
    {
        zoom_in();
        return true;
    }

    if (key == sf::Keyboard::Key::Subtract || key == sf::Keyboard::Key::Hyphen)
    {
        zoom_out();
        return true;
    }

    if (key == sf::Keyboard::Key::Home)
    {
        reset_zoom();
        pan_x_ = 0;
        pan_y_ = 0;
        return true;
    }

    return false;
}

void map_dialog::zoom_in()
{
    zoom_level_ = std::min(zoom_level_ * 1.25f, 4.0f);
}

void map_dialog::zoom_out()
{
    zoom_level_ = std::max(zoom_level_ / 1.25f, 0.25f);
}

} // namespace hb
