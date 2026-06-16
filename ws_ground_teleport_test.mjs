// Proves a GROUND teleport fires: enter game as HELLena, admin-teleport her next
// to a real ARESDEN south gate, step onto the gate tile, confirm she warps to middleland.
const URL = "ws://127.0.0.1:2848";

function conn() {
    const ws = new WebSocket(URL);
    let seq = 1;
    const pending = new Map();
    const log = [];
    ws.addEventListener("message", (ev) => {
        const m = JSON.parse(typeof ev.data === "string" ? ev.data : ev.data.toString());
        log.push(m);
        if (m.seq && pending.has(m.seq)) { const r = pending.get(m.seq); pending.delete(m.seq); r(m); }
    });
    return {
        ws, log,
        open: () => new Promise((res) => ws.addEventListener("open", res)),
        req: (type, data) => new Promise((res) => { const s = seq++; pending.set(s, res); ws.send(JSON.stringify({ type, seq: s, data })); }),
        send: (type, data) => { ws.send(JSON.stringify({ type, seq: seq++, data })); },
    };
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const fail = (m) => { console.log("\n❌ " + m); process.exit(1); };

const P = conn(), A = conn();
setTimeout(() => fail("timeout"), 15000);

await Promise.all([P.open(), A.open()]);

// Admin session
if (!(await A.req("login_request", { username: "test", password: "test1234" })).data) fail("admin login");
const adm = await A.req("enter_admin_mode_request", {});
if (!adm.data?.success) fail("enter_admin_mode: " + JSON.stringify(adm.data));
console.log("✅ admin session ready (level " + adm.data.admin_level + ")");

// Player session
if (!(await P.req("login_request", { username: "test", password: "test1234" })).data) fail("player login");
const eg = await P.req("enter_game_request", { character_id: 1, force_disconnect: true });
if (!eg.data || eg.data.success === false) fail("enter_game: " + JSON.stringify(eg.data));
console.log("✅ HELLena entered game");
await sleep(500);

// Place her one tile NORTH of the ARESDEN south gate (gate row y=279, walkable at y=278)
const tp = await A.req("admin_teleport_player_request", { player_name: "HELLena", dest_map: "ARESDEN", dest_x: 33, dest_y: 278 });
if (!tp.data?.success) fail("admin teleport to ARESDEN: " + JSON.stringify(tp.data));
await sleep(500);
let before = await A.req("admin_get_player_request", { player_name: "HELLena" });
const mapBefore = before.data?.map;
console.log("   position before step: map=" + mapBefore + " (" + before.data?.x + "," + before.data?.y + ")");

// Step SOUTH from current (33,278): server computes target = (33,279) = gate tile -> teleport
P.send("player_move_request", { x: 33, y: 278, direction: 4, is_running: false });
await sleep(1200);

// Verify her map changed
let after = await A.req("admin_get_player_request", { player_name: "HELLena" });
const mapAfter = after.data?.map;
const px = after.data?.x;
const py = after.data?.y;
console.log("   position after step:  map=" + mapAfter + " (" + px + "," + py + ")");

// Did the player connection see a map change / teleport message?
const teleMsg = P.log.find((m) => /map_change|enter_game|teleport|map_data|change_map/i.test(m.type) && m !== eg);
console.log("   player-side messages after move: " + [...new Set(P.log.slice(-8).map(m => m.type))].join(", "));

if (mapAfter && mapBefore && mapAfter.toLowerCase() === "middleland" && mapAfter !== mapBefore) {
    console.log("\n🎉 GROUND TELEPORT FIRED: ARESDEN (33,279) gate -> " + mapAfter + " (" + px + "," + py + ")");
    process.exit(0);
} else {
    fail("no warp: map stayed '" + mapAfter + "' (expected middleland). Raw after=" + JSON.stringify(after.data).slice(0, 300));
}
