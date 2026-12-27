// Plays one ride through on the home page. Without this file the steps are a list to read.
(() => {
  const demo = document.querySelector(".demo");
  if (!demo) return;
  // Then nothing moves by itself, but the steps can still be walked through.
  const isCalm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const STEP_MS = 5500, STOP = 0.44;
  const road = demo.querySelector("#demo-road"), car = demo.querySelector(".peter"), anna = demo.querySelector(".anna");
  const ask = demo.querySelector(".ask"), seat = demo.querySelector(".seat"), toggle = demo.querySelector(".toggle");
  const steps = demo.querySelectorAll(".steps li").length, length = road.getTotalLength();
  // Where the car is at the start and at the end of each step, as a part of the road.
  const drive = [[0, 0], [0, 0], [0, 0], [0, STOP], [STOP, 1]];
  let step = 0, from = 0, spent = 0, isPlaying = false, isSeen = false;

  const place = (part) => {
    const at = road.getPointAtLength(part * length), next = road.getPointAtLength(Math.min(length, part * length + 1));
    const back = road.getPointAtLength(Math.max(0, part * length - 1));
    const turn = Math.atan2(next.y - back.y, next.x - back.x) * 180 / Math.PI;
    car.setAttribute("transform", `translate(${at.x} ${at.y}) rotate(${turn})`);
  };
  const show = (now) => {
    step = now; spent = 0;
    demo.querySelectorAll("[data-step]").forEach((e) => e.classList.toggle("on", +e.dataset.step === step));
    ask.classList.toggle("on-map", step < 3);
    seat.classList.toggle("on-map", step === 4);
    anna.style.display = step === 4 ? "none" : "";
    place(drive[step][0]);
  };
  const frame = (time) => {
    if (!isPlaying || !isSeen) { from = 0; return; }
    if (from) spent += Math.min(time - from, 100);
    from = time;
    const t = Math.min(1, spent / (STEP_MS * 0.85)), eased = t * t * (3 - 2 * t);
    place(drive[step][0] + (drive[step][1] - drive[step][0]) * eased);
    if (spent >= STEP_MS) show((step + 1) % steps);
    requestAnimationFrame(frame);
  };
  const play = (on) => {
    isPlaying = on; from = 0;
    toggle.textContent = on ? demo.dataset.pause : demo.dataset.play;
    if (on && isSeen) requestAnimationFrame(frame);
  };

  demo.classList.add("live");
  show(0);
  toggle.addEventListener("click", () => play(!isPlaying));
  demo.querySelector(".next").addEventListener("click", () => { play(false); show((step + 1) % steps); place(drive[step][1]); });
  new IntersectionObserver(([entry]) => {
    const was = isSeen;
    isSeen = entry.isIntersecting;
    if (isSeen && !was && isPlaying) { from = 0; requestAnimationFrame(frame); }
  }, { threshold: 0.35 }).observe(demo);
  play(!isCalm);
})();
