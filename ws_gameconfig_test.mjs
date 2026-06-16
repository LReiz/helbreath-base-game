// Verifies the new admin_read_game_file / admin_write_game_file handlers.
// Flow: login (test/test1234, admin_level 20) -> enter_admin_mode -> read items
//       -> read invalid file (expect rejection) -> write+read roundtrip on fishing.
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

const fail = (m) => { console.log("\n❌ " + m); process.exit(1); };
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
    console.log("✅ login ok");

    const adm = await req("enter_admin_mode_request", {});
    if (!(adm.data && adm.data.success)) fail("enter_admin_mode failed: " + JSON.stringify(adm.data));
    console.log("✅ admin mode (level " + adm.data.admin_level + ")");

    // 1) read a real file
    const items = await req("admin_read_game_file_request", { file: "items" });
    if (!(items.data && items.data.success && typeof items.data.content === "string" && items.data.content.length > 100))
        fail("read items failed: " + JSON.stringify(items).slice(0, 300));
    console.log("✅ read items.yaml — " + items.data.content.length + " bytes, first line: " +
        JSON.stringify(items.data.content.split("\n")[0]));

    // 2) reject an unknown / traversal file
    const bad = await req("admin_read_game_file_request", { file: "../server" });
    const rejected = bad.type === "error" || (bad.data && bad.data.success === false);
    if (!rejected) fail("traversal NOT rejected: " + JSON.stringify(bad).slice(0, 300));
    console.log("✅ rejected invalid file '../server'");

    // 3) write+read roundtrip on fishing.yaml (append a harmless comment, then restore)
    const orig = (await req("admin_read_game_file_request", { file: "fishing" })).data.content;
    const marker = "\n# roundtrip-test-marker\n";
    const w = await req("admin_write_game_file_request", { file: "fishing", content: orig + marker });
    if (!(w.data && w.data.success)) fail("write failed: " + JSON.stringify(w).slice(0, 300));
    const back = (await req("admin_read_game_file_request", { file: "fishing" })).data.content;
    if (!back.endsWith(marker)) fail("roundtrip content mismatch");
    console.log("✅ write+read roundtrip ok (" + w.data.bytes + " bytes written)");
    // restore original
    await req("admin_write_game_file_request", { file: "fishing", content: orig });
    console.log("✅ restored fishing.yaml to original");

    clearTimeout(t);
    console.log("\n🎉 ALL CHECKS PASSED");
    ws.close();
    process.exit(0);
});
