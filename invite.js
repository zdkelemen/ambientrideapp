// The one field on the first page: sends the address to our server, and nothing else.
(() => {
  const form = document.querySelector("[data-invite]");
  const { api, key, words } = JSON.parse(form.dataset.invite);
  const state = document.getElementById("ask-state");
  const field = form.elements.email;
  const button = form.querySelector("button");
  const say = (text, isWrong) => { state.textContent = text; field.setAttribute("aria-invalid", isWrong); };

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const email = field.value.trim();
    if (!email || !field.checkValidity()) { say(words.ask_wrong, true); field.focus(); return; }
    button.disabled = true;
    try {
      const answer = await fetch(`${api}/rest/v1/rpc/ask_invite`, {
        method: "POST", headers: { "Content-Type": "application/json", apikey: key, Authorization: `Bearer ${key}` },
        body: JSON.stringify({ p_email: email, p_lang: document.documentElement.lang }),
        signal: AbortSignal.timeout(15000),
      });
      if (!answer.ok) throw new Error(answer.status);
      if (await answer.json()) {
        form.classList.add("done");
        say(words.ask_done, false);
      } else { say(words.ask_wrong, true); field.focus(); }
    } catch { say(words.ask_failed, false); } finally { button.disabled = false; }
  });

  // From the page of a line: straight to the field.
  if (location.hash === "#join") field.focus();
})();
