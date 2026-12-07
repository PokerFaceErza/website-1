// ============ iPod-style YouTube music player ============
// `url` = main YouTube video (official artist/label uploads where possible),
// `backup` = another upload that plays if the main one is blocked.
// Visitors can add extra songs themselves; those are saved in their browser.
const SONGS = [
  { title: "Snow Fairy", artist: "FUNKIST · Opening 1", url: "https://www.youtube.com/watch?v=sCxyiE1pI0k", backup: "https://www.youtube.com/watch?v=9jvVBVcZ0-Y" },
  { title: "Ft.", artist: "FUNKIST · Opening 3", url: "https://www.youtube.com/watch?v=HxtMh-MpRog", backup: "https://www.youtube.com/watch?v=T60pzAKu60Q" },
  { title: "R.P.G. ~Rockin' Playing Game~", artist: "SuG · Opening 4", url: "https://www.youtube.com/watch?v=-5BXWqQMWSo", backup: "https://www.youtube.com/watch?v=ugaPUPV7NwM" },
  { title: "Egao no Mahou", artist: "Magic Party · Opening 5", url: "https://www.youtube.com/watch?v=MAlYO3kydRQ", backup: "https://www.youtube.com/watch?v=KQNBhCHL2TY" },
  { title: "Fiesta", artist: "+Plus · Opening 6", url: "https://www.youtube.com/watch?v=hqE2fOyHYl8", backup: "https://www.youtube.com/watch?v=BCHmqhZKwAM" },
  { title: "Hajimari no Sora", artist: "+Plus · Opening 11", url: "https://www.youtube.com/watch?v=nk_4c5SQ2KA", backup: "https://www.youtube.com/watch?v=V5VLaEMrFBQ" },
  { title: "Strike Back", artist: "BACK-ON · Opening 16", url: "https://www.youtube.com/watch?v=2snm79cxw_8", backup: "https://www.youtube.com/watch?v=rr5GGUaqCTE" },
  { title: "Kanpeki Gu~ no Ne", artist: "Watarirouka Hashiritai · Ending 1", url: "https://www.youtube.com/watch?v=MpwA_GNEloc", backup: "https://www.youtube.com/watch?v=Zx3xPgBcBvk" },
  { title: "Gomen ne, Watashi", artist: "Shiho Nanba · Ending 3", url: "https://www.youtube.com/watch?v=GoNE6dqBJf8", backup: "https://www.youtube.com/watch?v=9LswXbofcUs" },
  { title: "Holy Shine", artist: "Daisy×Daisy · Ending 5", url: "https://www.youtube.com/watch?v=Xm4lpatRGD0", backup: "https://www.youtube.com/watch?v=bmdyyLxg1rU" },
  { title: "Be As One", artist: "w-inds. · Ending 6", url: "https://www.youtube.com/watch?v=WLzJkfb-0ko", backup: "https://www.youtube.com/watch?v=o1sbinw0xJ8" },
  { title: "Boys be Ambitious!!", artist: "Hi-Fi CAMP · Ending 10", url: "https://www.youtube.com/watch?v=pIvpO4i0kbQ", backup: "https://www.youtube.com/watch?v=b3G0NnFxQrw" },
  { title: "Glitter", artist: "Another Infinity · Ending 11", url: "https://www.youtube.com/watch?v=gACMdvJBZ6k", backup: "https://www.youtube.com/watch?v=CffUHb-Se5g" },
  { title: "Main Theme", artist: "Yasuharu Takanashi · OST", url: "https://www.youtube.com/watch?v=lf901W4KUjw", backup: "https://www.youtube.com/watch?v=m6kb96YWXMA" },
];

const music = (() => {
  // built-in songs always come from SONGS; only songs a visitor added are stored
  const extra = JSON.parse(localStorage.getItem("ft-extra-songs") || "[]");
  const songs = [...SONGS.map((s) => ({ ...s })), ...extra];
  let idx = 0, player = null, ready = false, playing = false, pending = null, usingBackup = false;

  const list = document.getElementById("songList");
  const screenTitle = document.getElementById("npTitle");
  const vidWrap = document.getElementById("vidWrap");
  const save = () => localStorage.setItem("ft-extra-songs", JSON.stringify(songs.slice(SONGS.length)));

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
    usingBackup = false;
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
          // main video blocked/removed → try the backup, then skip to the next song
          onError: () => {
            const b = parseId(songs[idx].backup);
            if (b && !usingBackup) { usingBackup = true; player.loadVideoById(b); }
            else setTimeout(() => step(1), 600);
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
