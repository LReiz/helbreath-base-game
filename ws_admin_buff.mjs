// Buff a player via the WebSocket admin path: max STR+VIT (raises max HP and
// unarmed damage), then fill HP/SP. Two messages because the modify handler
// clamps hp to the OLD max_hp before applying str/vit (recalculate_stats).
// Usage: node ws_admin_buff.mjs <player>
const [, , player = "HELLena"] = process.argv;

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

const modify = async (mods) => {
    const r = await req("admin_modify_player_request", { player_name: player, modifications: mods });
    if (r.type === "error" || !(r.data && r.data.success))
        fail("modify failed: " + JSON.stringify(r).slice(0, 300));
    return r;
};

ws.addEventListener("open", async () => {
    const login = await req("login_request", { username: "test", password: "test1234" });
    if (!(login.data && (login.data.success || login.data.session_id || login.data.token)))
        fail("login failed: " + JSON.stringify(login.data));
    console.log("login ok");

    const adm = await req("enter_admin_mode_request", {});
    if (!(adm.data && adm.data.success)) fail("enter_admin_mode failed: " + JSON.stringify(adm.data));
    console.log("admin mode (level " + adm.data.admin_level + ")");

    // 1) Max STR (bare-hand damage = 1d(STR/12) + STR/12) and VIT (max_hp = 3*VIT + STR + 2*level)
    await modify({ str: 999, vit: 999 });
    console.log("set STR=999, VIT=999 (recalculated max HP / unarmed damage)");

    // 2) Fill HP and SP to the new maximums (clamped server-side)
    await modify({ hp: 999999, sp: 999999 });
    console.log("filled HP and SP to max");

    clearTimeout(t);
    console.log(`OK: buffed ${player}`);
    ws.close();
    process.exit(0);
});
