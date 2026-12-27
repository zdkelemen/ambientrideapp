// Signing up with Google, in this tab. A window of its own lost its way back on phones (error 400 from Google).
(() => {
  const box = document.querySelector("[data-google]");
  const { api, key, client, words } = JSON.parse(box.dataset.google);
  const form = document.querySelector("[data-invite]");
  const start = box.querySelector("button");
  const state = document.getElementById("ask-state");
  const say = (text) => { state.textContent = text; };
  // Google sends people back only to the addresses written down for this client.
  const here = location.origin + location.pathname.replace(/index\.html$/, "");
  const post = async (path, body) => {
    const answer = await fetch(`${api}${path}`, {
      method: "POST", headers: { "Content-Type": "application/json", apikey: key, Authorization: `Bearer ${key}` },
      body: JSON.stringify(body), signal: AbortSignal.timeout(15000),
    });
    if (!answer.ok) throw new Error(answer.status);
    return answer.json();
  };

  start.addEventListener("click", async () => {
    // Google signs the hash, our server gets the number itself: an answer cannot be used twice elsewhere.
    const nonce = crypto.randomUUID();
    const hash = new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(nonce)));
    const asked = crypto.randomUUID();
    sessionStorage.setItem("google", JSON.stringify({ nonce, asked }));
    location.assign(`https://accounts.google.com/o/oauth2/v2/auth?${new URLSearchParams({
      client_id: client, redirect_uri: here, response_type: "id_token", scope: "openid email profile",
      nonce: Array.from(hash, (byte) => byte.toString(16).padStart(2, "0")).join(""),
      state: asked, prompt: "select_account", hl: document.documentElement.lang,
    })}`);
  });

  const back = async () => {
    const answer = new URLSearchParams(location.hash.slice(1));
    if (!answer.has("state") || !(answer.has("id_token") || answer.has("error"))) return;
    // Out of the address and the history before anything else.
    history.replaceState(null, "", location.pathname + location.search);
    const kept = JSON.parse(sessionStorage.getItem("google") ?? "null");
    sessionStorage.removeItem("google");
    state.scrollIntoView({ block: "center" });
    if (answer.get("error") === "access_denied") return;
    if (kept?.asked !== answer.get("state") || !answer.has("id_token")) { say(words.ask_failed); return; }
    say(words.google_wait);
    start.disabled = true;
    try {
      // The account is made here. The page keeps nothing of it.
      const { user } = await post("/auth/v1/token?grant_type=id_token", { provider: "google", id_token: answer.get("id_token"), nonce: kept.nonce });
      await post("/rest/v1/rpc/ask_invite", { p_email: user.email, p_lang: document.documentElement.lang });
      form.classList.add("done");
      box.hidden = true;
      say(words.google_done);
    } catch { start.disabled = false; say(words.ask_failed); }
  };
  back();
})();
