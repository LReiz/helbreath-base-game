// Headless end-to-end auth test against the Helbreath server.
// Connects over WebSocket, registers an account, then logs in.
// Usage: node ws_test.mjs [username] [password]

const user = process.argv[2] || "test";
const pass = process.argv[3] || "test1234";
const url = "ws://127.0.0.1:2848";

let seq = 1;
const ws = new WebSocket(url);

const send = (type, data) => {
  const msg = { type, seq: seq++, data };
  console.log("--> " + JSON.stringify(msg));
  ws.send(JSON.stringify(msg));
};

const timeout = setTimeout(() => {
  console.log("!! timeout — no conclusive response");
  process.exit(2);
}, 8000);

ws.addEventListener("open", () => {
  console.log("[open] connected to " + url);
  // First try to create the account (ok if it already exists)
  send("create_account_request", { username: user, password: pass });
});

ws.addEventListener("message", (ev) => {
  const text = typeof ev.data === "string" ? ev.data : ev.data.toString();
  console.log("<-- " + text);
  let m;
  try { m = JSON.parse(text); } catch { return; }

  if (m.type === "create_account_response") {
    // Whether it succeeded or "already exists", proceed to login
    send("login_request", { username: user, password: pass });
  } else if (m.type === "login_response") {
    const ok = m.data && (m.data.success === true || m.data.status === "ok" || m.data.session_id || m.data.token);
    console.log(ok ? "\n✅ LOGIN SUCCEEDED — end-to-end auth works." : "\n⚠️ login_response received (see fields above).");
    clearTimeout(timeout);
    ws.close();
    process.exit(ok ? 0 : 1);
  } else if (m.type === "error") {
    console.log("\n⚠️ server error: " + JSON.stringify(m.data));
  }
});

ws.addEventListener("error", (e) => {
  console.log("[error] " + (e.message || e));
  clearTimeout(timeout);
  process.exit(3);
});

ws.addEventListener("close", () => console.log("[close]"));
