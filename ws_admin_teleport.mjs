// Admin-teleport a named player to a map/coords via the WebSocket admin path.
// Usage: node ws_admin_teleport.mjs <player> <map> <x> <y>
const [, , player = "HELLena", map = "huntzone2", xs = "50", ys = "50"] = process.argv;
const dest_x = parseInt(xs, 10), dest_y = parseInt(ys, 10);

const url = "ws://127.0.0.1:2848";
let seq = 1;
const ws = new WebSocket(url);
const pending = new Map();
const req = (type, data) =>
    new Promise((resolve) => {
        const s = seq++;
        pending.set(s, resolve);
        ws.send(JSON.stringify({ type, seq: s, data }));
    });
const fail = (m) => { console.log("FAIL: " + m); process.exit(1); };
const t = setTimeout(() => fail("timeout"), 10000);

ws.addEventListener("message", (ev) => {
    const m = JSON.parse(typeof ev.data === "string" ? ev.data : ev.data.toString());
    if (m.seq && pending.has(m.seq)) { const r = pending.get(m.seq); pending.delete(m.seq); r(m); }
});
ws.addEventListener("error", (e) => fail("ws error: " + (e.message || e)));

ws.addEventListener("open", async () => {
    const login = await req("login_request", { username: "test", password: "test1234" });
    if (!(login.data && (login.data.success || login.data.session_id || login.data.token)))
        fail("login failed: " + JSON.stringify(login.data));
    console.log("login ok");

    const adm = await req("enter_admin_mode_request", {});
    if (!(adm.data && adm.data.success)) fail("enter_admin_mode failed: " + JSON.stringify(adm.data));
    console.log("admin mode (level " + adm.data.admin_level + ")");

    const tp = await req("admin_teleport_player_request",
        { player_name: player, dest_map: map, dest_x, dest_y });
    if (tp.type === "error" || !(tp.data && tp.data.success))
        fail("teleport failed: " + JSON.stringify(tp).slice(0, 300));
    console.log(`OK: teleported ${player} -> ${map} (${dest_x},${dest_y})`);

    clearTimeout(t);
    ws.close();
    process.exit(0);
});
