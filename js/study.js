// ============ STUDY: pomodoro timer ============
// 25 min focus → 5 min break, and a 15 min long break after every 4 focus sessions.
const study = (() => {
  const MODES = {
    focus: { label: "FOCUS", min: 25 },
    short: { label: "SHORT BREAK", min: 5 },
    long: { label: "LONG BREAK", min: 15 },
  };
  const el = (id) => document.getElementById(id);
  const box = el("study"), timeEl = el("stTime"), modeEl = el("stMode"), startBtn = el("stStart");
  const dots = [...el("stDots").children];
  const baseTitle = document.title;

  let mode = "focus";
  let remaining = MODES.focus.min * 60 * 1000;
  let endAt = 0, running = false, timer = null;
  let done = Number(localStorage.getItem("ft-study-done") || 0) % 4; // focus sessions in this round
  let sound = localStorage.getItem("ft-study-sound") !== "off";
  if (localStorage.getItem("ft-study-min") === "1") box.classList.add("min");

  const fmt = (ms) => {
    const s = Math.max(0, Math.ceil(ms / 1000));
    return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
  };

  function render() {
    const left = running ? endAt - Date.now() : remaining;
    timeEl.textContent = fmt(left);
    modeEl.textContent = MODES[mode].label;
    box.dataset.mode = mode;
    box.classList.toggle("running", running);
    startBtn.textContent = running ? "PAUSE" : remaining < MODES[mode].min * 60000 ? "RESUME" : "START";
    dots.forEach((d, i) => d.classList.toggle("on", i < done));
    el("stSound").classList.toggle("off", !sound);
    document.title = running ? `${fmt(left)} · ${MODES[mode].label} — ${baseTitle}` : baseTitle;
  }

  function start() {
    if (running) return;
    running = true;
    endAt = Date.now() + remaining;
    timer = setInterval(tickTimer, 250);
    unlockAudio();
    render();
  }
  function pause() {
    if (!running) return;
    remaining = Math.max(0, endAt - Date.now());
    running = false;
    clearInterval(timer);
    render();
  }
  function setMode(m) {
    pause();
    mode = m;
    remaining = MODES[m].min * 60 * 1000;
    render();
  }
  function reset() { setMode(mode); }

  // move to the next step of the cycle; `finished` = the timer really ran out
  function next(finished) {
    if (mode === "focus") {
      if (finished) { done++; localStorage.setItem("ft-study-done", done); }
      if (done >= 4) setMode("long");
      else setMode("short");
    } else {
      if (mode === "long") { done = 0; localStorage.setItem("ft-study-done", 0); }
      setMode("focus");
    }
  }

  function tickTimer() {
    if (endAt - Date.now() <= 0) {
      const was = mode;
      running = false; clearInterval(timer); remaining = 0;
      celebrate(was);
      next(true);
      return;
    }
    render();
  }

  // ---- end-of-session: chime + the guild cheers ----
  let actx = null;
  function unlockAudio() {
    if (!actx) { try { actx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {} }
    actx?.resume?.();
  }
  function chime() {
    if (!sound || !actx) return;
    [659, 784, 988, 1319].forEach((f, i) => {
      const o = actx.createOscillator(), g = actx.createGain(), t = actx.currentTime + i * 0.16;
      o.type = "square"; o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.12, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.3);
      o.connect(g).connect(actx.destination); o.start(t); o.stop(t + 0.32);
    });
  }
  const CHEERS = {
    focus: ["Great work! Break time!", "Aye sir! You did it!", "That's the Fairy Tail spirit!"],
    short: ["Back to work!", "I'm all fired up!", "Let's go, nakama!"],
    long: ["New round! Let's go!", "Requip: study mode!"],
  };
  function celebrate(was) {
    chime();
    box.classList.remove("done"); void box.offsetWidth; box.classList.add("done");
    if (typeof actors !== "undefined") {
      const list = CHEERS[was];
      const who = [...actors].sort(() => Math.random() - 0.5).slice(0, 3);
      who.forEach((a, i) => setTimeout(() => {
        a.jump = 1;
        tossHearts(a.x, a.y - 30 - a.alt);
        state.bubbles.push({ a, text: list[i % list.length], age: 0, life: 3000 });
      }, i * 350));
    }
    if (document.hidden && "Notification" in window && Notification.permission === "granted") {
      new Notification("PLAY FAIRY TAIL", { body: was === "focus" ? "Focus done — take a break!" : "Break over — back to focus!" });
    }
  }

  startBtn.onclick = () => {
    if (running) return pause();
    if ("Notification" in window && Notification.permission === "default") Notification.requestPermission();
    start();
  };
  el("stReset").onclick = reset;
  el("stSkip").onclick = () => next(false);
  el("stSound").onclick = () => { sound = !sound; localStorage.setItem("ft-study-sound", sound ? "on" : "off"); unlockAudio(); render(); };
  el("stToggle").onclick = () => { box.classList.toggle("min"); localStorage.setItem("ft-study-min", box.classList.contains("min") ? "1" : "0"); };

  render();
  return { start, pause, reset, next, _state: () => ({ mode, remaining, running, done }) };
})();
