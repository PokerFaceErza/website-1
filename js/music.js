// ============ iPod-style YouTube music player ============
// Put a YouTube link (or video id) in `url` for each song.
// Visitors can also paste links themselves; those are saved in their browser.
const SONGS = [
  { title: "Snow Fairy", artist: "FUNKIST · Opening 1", url: "" },
  { title: "Egao no Mahou", artist: "Magic Party · Opening 2", url: "" },
  { title: "Ft.", artist: "FUNKIST · Opening 3", url: "" },
  { title: "R.P.G. ~Rockin' Playing Game~", artist: "SuG · Opening 4", url: "" },
  { title: "Hajimari no Sora", artist: "+Plus · Opening 5", url: "" },
  { title: "Fiesta", artist: "+Plus · Opening 6", url: "" },
  { title: "Strike Back", artist: "BACK-ON · 2014 Opening 1", url: "" },
  { title: "Main Theme", artist: "Yasuharu Takanashi · OST", url: "" },
];

const music = (() => {
  const saved = JSON.parse(localStorage.getItem("ft-songs") || "null");
  const songs = saved || SONGS.map((s) => ({ ...s }));
  // config links always win over empty saved ones
  SONGS.forEach((s, i) => { if (s.url && songs[i] && !songs[i].url) songs[i].url = s.url; });
  let idx = 0, player = null, ready = false, playing = false, pending = null;

  const list = document.getElementById("songList");
  const screenTitle = document.getElementById("npTitle");
  const vidWrap = document.getElementById("vidWrap");
  const save = () => localStorage.setItem("ft-songs", JSON.stringify(songs));

  function parseId(u) {
    if (!u) return null;
    u = u.trim();
    if (/^[\w-]{11}$/.test(u)) return u;
    const m = u.match(/(?:v=|youtu\.be\/|embed\/|shorts\/|live\/)([\w-]{11})/);
    return m ? m[1] : null;
  }

  function render() {
    list.innerHTML = "";
    songs.forEach((s, i) => {
      const li = document.createElement("li");
      li.className = i === idx ? "on" : "";
      li.innerHTML = `<span><b>${esc(s.title)}</b><small>${esc(s.artist || "")}</small></span><em>${parseId(s.url) ? (i === idx && playing ? "♪" : "›") : "+"}</em>`;
      li.onclick = () => (parseId(s.url) ? play(i) : askLink(i));
      list.appendChild(li);
    });
    const add = document.createElement("li");
    add.className = "add";
    add.innerHTML = `<span><b>+ Add a song</b><small>paste any YouTube link</small></span>`;
    add.onclick = addSong;
    list.appendChild(add);
    document.getElementById("ppIcon").textContent = playing ? "❚❚" : "▶";
  }
  function esc(t) { return String(t).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c])); }

  function askLink(i) {
    const s = songs[i];
    const u = prompt(`Paste a YouTube link for "${s.title}" (${s.artist}).\n\nTip: search it on YouTube, copy the address and paste it here.`);
    if (!u) return;
    if (!parseId(u)) return alert("That doesn't look like a YouTube link.");
    s.url = u.trim(); save(); play(i);
  }
  function addSong() {
    const title = prompt("Song name (e.g. an ending theme):");
    if (!title) return;
    const u = prompt(`YouTube link for "${title}":`);
    if (!parseId(u)) return alert("That doesn't look like a YouTube link.");
    songs.push({ title, artist: "Added by you", url: u.trim() }); save(); play(songs.length - 1);
  }

  function play(i) {
    idx = (i + songs.length) % songs.length;
    const id = parseId(songs[idx].url);
    screenTitle.textContent = songs[idx].title;
    if (!id) { render(); return; }
    vidWrap.hidden = false;
    if (!ready) { pending = id; loadApi(); render(); return; }
    player.loadVideoById(id); playing = true; render();
  }
  function step(d) {
    for (let k = 1; k <= songs.length; k++) {
      const j = (idx + d * k + songs.length * 2) % songs.length;
      if (parseId(songs[j].url)) return play(j);
    }
  }
  function toggle() {
    if (!ready || !player) { const first = songs.findIndex((s) => parseId(s.url)); return first >= 0 ? play(first) : askLink(idx); }
    playing ? player.pauseVideo() : player.playVideo();
  }

  let apiLoading = false;
  function loadApi() {
    if (apiLoading) return; apiLoading = true;
    window.onYouTubeIframeAPIReady = () => {
      player = new YT.Player("ytPlayer", {
        width: 240, height: 135, videoId: pending || undefined,
        playerVars: { playsinline: 1, rel: 0, modestbranding: 1 },
        events: {
          onReady: () => { ready = true; if (pending) { player.playVideo(); playing = true; render(); } },
          onStateChange: (e) => {
            if (e.data === 1) playing = true;
            if (e.data === 2) playing = false;
            if (e.data === 0) { playing = false; step(1); }
            render();
          },
        },
      });
    };
    const s = document.createElement("script"); s.src = "https://www.youtube.com/iframe_api"; document.head.appendChild(s);
  }

  document.getElementById("wPrev").onclick = () => step(-1);
  document.getElementById("wNext").onclick = () => step(1);
  document.getElementById("wPlay").onclick = toggle;
  document.getElementById("wCenter").onclick = toggle;
  document.getElementById("wMenu").onclick = () => { vidWrap.hidden = !vidWrap.hidden; };
  document.getElementById("npToggle").onclick = () => document.getElementById("ipod").classList.toggle("min");
  render();
  return { play, toggle };
})();
