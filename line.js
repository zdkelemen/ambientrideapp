// The page of a line: line.html#ABC234. Reads the two towns and the numbers, nothing else, and sends nothing but the code.
(() => {
  const box = document.querySelector("[data-line]");
  const { api, key, words } = JSON.parse(box.dataset.line);
  const by = (id) => document.getElementById(`line-${id}`);
  const fill = (text, values) => text.replace(/\{(\w+)\}/g, (_, name) => values[name]);
  const say = (title, text) => { by("numbers").hidden = true; by("name").textContent = title; by("state").textContent = text; };

  const stateOf = (line) => {
    if (line.starts_on) {
      // At noon, so that no time zone makes it the day before.
      const day = new Date(`${line.starts_on}T12:00:00`);
      if (day < new Date()) return words.line_runs;
      const text = day.toLocaleDateString(document.documentElement.lang, { weekday: "long", month: "long", day: "numeric" });
      return fill(words.line_starts, { day: text });
    }
    const people = line.goal - line.people;
    return people > 0 ? fill(words.line_missing, { n: people }) : fill(words.line_missing_drivers, { n: line.goal_drivers - line.drivers });
  };

  const show = (line) => {
    const name = `${line.from_town} – ${line.to_town}`;
    document.title = `${name} · AmbientRide`;
    by("name").textContent = name;
    by("state").textContent = stateOf(line);
    by("people").textContent = fill(words.line_people, line);
    by("drivers").textContent = fill(words.line_drivers, line);
    const store = by("join").href;
    // On Android the app if it is there, otherwise Google Play. Elsewhere the link stays as it is.
    if (/Android/.test(navigator.userAgent) && store.startsWith("https:")) {
      by("join").href = `intent://line/${line.code}#Intent;scheme=ambientride;package=com.ambientride.app;` +
        `S.browser_fallback_url=${encodeURIComponent(store)};end`;
    }
    const seats = Array.from({ length: Math.min(60, Math.max(line.goal, line.people)) }, (_, i) => {
      const seat = document.createElement("i");
      if (i < line.people) seat.className = i < line.drivers ? "drives" : "rides";
      return seat;
    });
    by("seats").replaceChildren(...seats);
    by("numbers").hidden = false;
    by("share").onclick = async () => {
      const text = `${name}: ${by("people").textContent}. ${by("state").textContent}`;
      try {
        if (navigator.share) await navigator.share({ title: name, text, url: location.href });
        else {
          await navigator.clipboard.writeText(`${text} ${location.href}`);
          by("share").textContent = words.line_copied;
        }
      } catch { /* Closed without sending. */ }
    };
  };

  const load = async () => {
    const code = location.hash.slice(1).toUpperCase();
    // The other language is about the same line.
    document.querySelectorAll("header a[lang]").forEach((a) => { a.hash = code; });
    if (!/^[A-Z2-9]{6}$/.test(code)) return say(words.line_gone_title, words.line_gone);
    try {
      const answer = await fetch(`${api}/rest/v1/rpc/line`, {
        method: "POST", headers: { "Content-Type": "application/json", apikey: key, Authorization: `Bearer ${key}` },
        body: JSON.stringify({ p_code: code }),
      });
      if (!answer.ok) throw new Error(answer.status);
      const [line] = await answer.json();
      if (line) show(line); else say(words.line_gone_title, words.line_gone);
    } catch { say(words.line_title, words.line_offline); }
  };
  addEventListener("hashchange", load);
  load();
})();
