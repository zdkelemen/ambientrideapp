// Signing up with Google. Nothing is asked of Google until somebody taps the button.
(() => {
  const box = document.querySelector("[data-google]");
  const { api, key, client, words } = JSON.parse(box.dataset.google);
  const form = document.querySelector("[data-invite]");
  const start = box.querySelector("button");
  const place = box.querySelector("div");
  const state = document.getElementById("ask-state");
  const say = (text) => { state.textContent = text; };
  const post = async (path, body) => {
    const answer = await fetch(`${api}${path}`, {
      method: "POST", headers: { "Content-Type": "application/json", apikey: key, Authorization: `Bearer ${key}` },
      body: JSON.stringify(body), signal: AbortSignal.timeout(15000),
    });
    if (!answer.ok) throw new Error(answer.status);
    return answer.json();
  };
  const script = () => new Promise((done, failed) => {
    if (window.google?.accounts) { done(); return; }
    const tag = document.createElement("script");
    tag.src = "https://accounts.google.com/gsi/client";
    tag.onload = done;
    tag.onerror = failed;
    document.head.append(tag);
  });

  start.addEventListener("click", async () => {
    start.disabled = true;
    try {
      await script();
      // Google signs the hash, our server gets the number itself: an answer cannot be used twice elsewhere.
      const nonce = crypto.randomUUID();
      const hash = new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(nonce)));
      google.accounts.id.initialize({
        client_id: client,
        nonce: Array.from(hash, (byte) => byte.toString(16).padStart(2, "0")).join(""),
        callback: async ({ credential }) => {
          say(words.google_wait);
          try {
            // The account is made here. The page keeps nothing of it.
            const { user } = await post("/auth/v1/token?grant_type=id_token", { provider: "google", id_token: credential, nonce });
            await post("/rest/v1/rpc/ask_invite", { p_email: user.email, p_lang: document.documentElement.lang });
            form.classList.add("done");
            box.hidden = true;
            say(words.google_done);
          } catch { say(words.ask_failed); }
        },
      });
      start.hidden = true;
      google.accounts.id.renderButton(place, { size: "large", shape: "pill", text: "continue_with", locale: document.documentElement.lang });
      // The account they are signed in with, one tap away, where the browser allows it.
      google.accounts.id.prompt();
    } catch { say(words.ask_failed); } finally { start.disabled = false; }
  });
})();
