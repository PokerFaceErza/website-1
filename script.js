// ===== Jewel (puan) sistemi =====
let jewels = Number(localStorage.getItem("ft-jewels") || 0);
const jewelEl = document.getElementById("jewelCount");
jewelEl.textContent = jewels.toLocaleString("tr-TR");
function addJewels(n, msg) {
  jewels += n;
  localStorage.setItem("ft-jewels", jewels);
  jewelEl.textContent = jewels.toLocaleString("tr-TR");
  const box = jewelEl.parentElement;
  box.classList.remove("bump"); void box.offsetWidth; box.classList.add("bump");
  toast(`${msg} +${n.toLocaleString("tr-TR")} J 💎`);
}
function toast(text) {
  const t = document.getElementById("toast");
  t.textContent = text;
  t.classList.add("show");
  clearTimeout(t._h);
  t._h = setTimeout(() => t.classList.remove("show"), 2200);
}

// ===== Büyücüler =====
const mages = [
  { id: "natsu", name: "Natsu Dragneel", icon: "🔥", magic: "Ateş Ejderha Avcısı", color: "linear-gradient(160deg,#ff8a3d,#c0170b)",
    desc: "Ateş yiyen, ulaşımda tutması olan, nakamaları için her şeyi yapacak ejderha avcısı.", stats: [98, 60, 99] },
  { id: "lucy", name: "Lucy Heartfilia", icon: "🔑", magic: "Göksel Ruh Büyüsü", color: "linear-gradient(160deg,#ffd86b,#e26fb4)",
    desc: "Altın anahtarlarla göksel ruhları çağıran, aynı zamanda yazar olan zeki büyücü.", stats: [70, 95, 85] },
  { id: "gray", name: "Gray Fullbuster", icon: "❄️", magic: "Buz Yaratım Büyüsü", color: "linear-gradient(160deg,#9be7ff,#2d5fd3)",
    desc: "Buzdan her şeyi şekillendirebilen... ve tişörtünü sürekli bir yerde unutan büyücü.", stats: [88, 75, 80] },
  { id: "erza", name: "Erza Scarlet", icon: "⚔️", magic: "Requip: Şövalye", color: "linear-gradient(160deg,#ff6b6b,#7a0f2e)",
    desc: "Titania. Yüzlerce zırh ve kılıç arasında anında geçiş yapar. Çilekli keki ellemeyin.", stats: [97, 90, 95] },
  { id: "wendy", name: "Wendy Marvell", icon: "🌪️", magic: "Gökyüzü Ejderha Avcısı", color: "linear-gradient(160deg,#a6ffcb,#1fa2ff)",
    desc: "Rüzgârla iyileştiren ve takımını güçlendiren genç ejderha avcısı.", stats: [65, 88, 90] },
  { id: "happy", name: "Happy", icon: "🐟", magic: "Aera (Kanat)", color: "linear-gradient(160deg,#7ad7ff,#3a4fd1)",
    desc: "Uçan mavi kedi. Balığa bayılır. En sevdiği cevap: \"Aye sir!\"", stats: [30, 70, 100] },
  { id: "gajeel", name: "Gajeel Redfox", icon: "⛓️", magic: "Demir Ejderha Avcısı", color: "linear-gradient(160deg,#9e9e9e,#2b2b3a)",
    desc: "Demir yiyen sert adam. Gizli yeteneği: (tartışmalı) şarkı söylemek. Shoo bee doo bop!", stats: [94, 55, 70] },
  { id: "juvia", name: "Juvia Lockser", icon: "💧", magic: "Su Büyüsü", color: "linear-gradient(160deg,#69d2ff,#2b3fa8)",
    desc: "Bedenini suya dönüştürebilen büyücü. Kalbi Gray-sama'ya ait.", stats: [85, 72, 78] },
];
const statNames = ["Güç", "Zekâ", "Kalp"];
const cardsEl = document.getElementById("mageCards");
mages.forEach((m) => {
  const card = document.createElement("div");
  card.className = "card reveal";
  card.innerHTML = `
    <div class="card-inner">
      <div class="face front" style="background:${m.color}">
        <div class="icon">${m.icon}</div>
        <h3>${m.name}</h3><small>${m.magic}</small>
      </div>
      <div class="face back">
        <h4>${m.name}</h4>
        <p>${m.desc}</p>
        ${m.stats.map((s, i) => `<div class="stat"><span style="width:42px">${statNames[i]}</span><div class="bar"><i style="width:${s}%"></i></div></div>`).join("")}
      </div>
    </div>`;
  card.addEventListener("click", () => card.classList.toggle("flipped"));
  cardsEl.appendChild(card);
});

// ===== Test =====
const questions = [
  { q: "Lonca salonunda kavga çıktı. Ne yaparsın?", a: [
    ["İlk yumruğu ben atarım!", "natsu"], ["Kenara çekilip yazımı yazarım.", "lucy"],
    ["Herkesi tek bakışta susturur, düzeni sağlarım.", "erza"], ["Yaralananları iyileştiririm.", "wendy"] ] },
  { q: "En sevdiğin atıştırmalık?", a: [
    ["Çilekli kek, tartışmaya kapalı.", "erza"], ["Balık! Bol balık!", "happy"],
    ["Biraz demir talaşı...", "gajeel"], ["Buzlu bir şey, sıcak hiç sevmem.", "gray"] ] },
  { q: "Görev seçerken neye bakarsın?", a: [
    ["Ödül! Kirayı ödemem lazım.", "lucy"], ["En tehlikelisi hangisiyse.", "natsu"],
    ["Takım arkadaşlarımı korumaya yetecek mi?", "wendy"], ["Sevdiğim kişi de geliyor mu?", "juvia"] ] },
  { q: "Bir düşman arkadaşına zarar verdi. Tepkin?", a: [
    ["Yanarım ve onu da yakarım!", "natsu"], ["Sessizce zırhımı değiştiririm.", "erza"],
    ["Etrafı buzla kaplarım.", "gray"], ["Yağmur başlar... kimse kaçamaz.", "juvia"] ] },
  { q: "Boş bir gününde ne yaparsın?", a: [
    ["Uçarak kasabayı gezerim.", "happy"], ["Gitar çalıp şarkı söylerim.", "gajeel"],
    ["Ruhlarımla vakit geçiririm.", "lucy"], ["Kıyafetimi bir yerde unuturum.", "gray"] ] },
];
const quizBox = document.getElementById("quizBox");
let qi = 0, scores = {};
function renderQuestion() {
  const q = questions[qi];
  quizBox.innerHTML = `
    <div class="q-progress"><i style="width:${(qi / questions.length) * 100}%"></i></div>
    <div class="q-text">${qi + 1}. ${q.q}</div>
    <div class="q-opts">${q.a.map((o, i) => `<button class="q-opt" data-i="${i}">${o[0]}</button>`).join("")}</div>`;
  quizBox.querySelectorAll(".q-opt").forEach((b) =>
    b.addEventListener("click", () => {
      const id = q.a[b.dataset.i][1];
      scores[id] = (scores[id] || 0) + 1;
      qi++;
      qi < questions.length ? renderQuestion() : renderResult();
    })
  );
}
function renderResult() {
  const best = Object.entries(scores).sort((a, b) => b[1] - a[1])[0][0];
  const m = mages.find((x) => x.id === best);
  quizBox.innerHTML = `
    <div class="q-result">
      <div class="big">${m.icon}</div>
      <h3>Sen ${m.name}'sın!</h3>
      <p>${m.magic} — ${m.desc}</p>
      <button class="btn btn-fire" id="qAgain">Tekrar dene</button>
    </div>`;
  document.getElementById("qAgain").onclick = () => { qi = 0; scores = {}; renderQuestion(); };
  addJewels(5000, "Test tamamlandı!");
  burst(window.innerWidth / 2, window.innerHeight / 2, m.icon);
}
renderQuestion();

// ===== Hafıza oyunu =====
const symbols = ["🔥", "❄️", "🔑", "⚔️", "🌪️", "🐟", "⛓️", "💧"];
const grid = document.getElementById("memGrid");
let open = [], moves = 0, matched = 0, timer = null, seconds = 0, lock = false;
function setupMemory() {
  clearInterval(timer); timer = null;
  open = []; moves = 0; matched = 0; seconds = 0; lock = false;
  document.getElementById("memMoves").textContent = 0;
  document.getElementById("memTime").textContent = 0;
  const deck = [...symbols, ...symbols].sort(() => Math.random() - 0.5);
  grid.innerHTML = "";
  deck.forEach((s) => {
    const c = document.createElement("div");
    c.className = "mem-card";
    c.dataset.s = s;
    c.innerHTML = `<div class="in"><div class="f">FT</div><div class="b">${s}</div></div>`;
    c.addEventListener("click", () => flip(c));
    grid.appendChild(c);
  });
}
function flip(c) {
  if (lock || c.classList.contains("open") || c.classList.contains("done")) return;
  if (!timer) timer = setInterval(() => (document.getElementById("memTime").textContent = ++seconds), 1000);
  c.classList.add("open");
  open.push(c);
  if (open.length < 2) return;
  moves++;
  document.getElementById("memMoves").textContent = moves;
  const [a, b] = open;
  if (a.dataset.s === b.dataset.s) {
    a.classList.add("done"); b.classList.add("done");
    open = []; matched++;
    if (matched === symbols.length) {
      clearInterval(timer);
      const reward = Math.max(1000, 12000 - moves * 400 - seconds * 50);
      setTimeout(() => addJewels(reward, `${moves} hamlede bitirdin!`), 400);
    }
  } else {
    lock = true;
    setTimeout(() => { a.classList.remove("open"); b.classList.remove("open"); open = []; lock = false; }, 800);
  }
}
document.getElementById("memReset").onclick = setupMemory;
setupMemory();

// ===== Görev panosu =====
const jobs = [
  { title: "Kayıp Kedi", rank: "D", desc: "Magnolia'da kaybolan kediyi bul. (Happy değil.)", reward: 2000, diff: 10 },
  { title: "Vulcan Avı", rank: "C", desc: "Dağda kadın kaçıran Vulcan'ları durdur.", reward: 15000, diff: 30 },
  { title: "Lanetli Ada", rank: "S", desc: "Gizemli adadaki lanetin kaynağını bul.", reward: 700000, diff: 75 },
  { title: "Kitap Yok Et", rank: "B", desc: "Bir dükün malikânesindeki tek bir kitabı yok et.", reward: 200000, diff: 50 },
];
const board = document.getElementById("jobBoard");
const result = document.getElementById("jobResult");
jobs.forEach((j, i) => {
  const el = document.createElement("div");
  el.className = "job reveal";
  el.style.setProperty("--r", `${(i % 2 ? 1 : -1) * (1 + Math.random() * 2)}deg`);
  el.innerHTML = `<span class="rank">${j.rank}-RANK</span><h4>${j.title}</h4><p>${j.desc}</p><div class="reward">Ödül: ${j.reward.toLocaleString("tr-TR")} J</div>`;
  el.addEventListener("click", () => pickTeam(j));
  board.appendChild(el);
});
function pickTeam(job) {
  const team = new Set();
  result.hidden = false;
  result.innerHTML = `
    <h3>${job.title} — ${job.rank}-Rank</h3>
    <p>En fazla 3 kişilik takımını seç:</p>
    <div class="team-pick">${mages.map((m) => `<button data-id="${m.id}">${m.icon} ${m.name.split(" ")[0]}</button>`).join("")}</div>
    <button class="btn btn-fire" id="goJob">Göreve çık!</button>`;
  result.querySelectorAll(".team-pick button").forEach((b) =>
    b.addEventListener("click", () => {
      if (team.has(b.dataset.id)) { team.delete(b.dataset.id); b.classList.remove("on"); }
      else if (team.size < 3) { team.add(b.dataset.id); b.classList.add("on"); }
    })
  );
  document.getElementById("goJob").onclick = () => {
    if (!team.size) return toast("Önce takım seç!");
    const power = [...team].reduce((s, id) => s + mages.find((m) => m.id === id).stats[0], 0) / 3;
    const success = Math.random() * 100 < 40 + power - job.diff + 20;
    const names = [...team].map((id) => mages.find((m) => m.id === id).name.split(" ")[0]).join(", ");
    if (success) {
      result.innerHTML = `<h3>🎉 GÖREV BAŞARILI!</h3><p>${names} işi bitirdi. (Sadece biraz bina yıkıldı.)</p>`;
      addJewels(Math.round(job.reward / 10), "Görev ödülü!");
    } else {
      result.innerHTML = `<h3>💥 Görev başarısız...</h3><p>${names} kasabanın yarısını yaktı. Usta Makarov yine özür mektubu yazıyor. Tekrar dene!</p>`;
    }
    result.scrollIntoView({ behavior: "smooth", block: "center" });
  };
  result.scrollIntoView({ behavior: "smooth", block: "center" });
}

// ===== Ejderha kükremesi =====
const roarBtn = document.getElementById("roarBtn");
const roarFill = document.getElementById("roarFill");
const roarInfo = document.getElementById("roarInfo");
let roarClicks = 0, roarActive = false, roarEnd = 0, roarTick;
const best = () => Number(localStorage.getItem("ft-roar-best") || 0);
roarBtn.addEventListener("click", (e) => {
  if (!roarActive) {
    roarActive = true; roarClicks = 0; roarEnd = Date.now() + 10000;
    roarTick = setInterval(() => {
      const left = Math.max(0, (roarEnd - Date.now()) / 1000);
      roarInfo.textContent = `Kalan süre: ${left.toFixed(1)}s — ${roarClicks} tık`;
      if (left <= 0) finishRoar();
    }, 100);
  }
  roarClicks++;
  roarFill.style.width = Math.min(100, roarClicks) + "%";
  burst(e.clientX, e.clientY, "🔥", 1);
});
function finishRoar() {
  clearInterval(roarTick); roarActive = false;
  const record = roarClicks > best();
  if (record) localStorage.setItem("ft-roar-best", roarClicks);
  roarInfo.textContent = `${roarClicks} tık! ${record ? "YENİ REKOR! 🏆" : `Rekorun: ${best()}`} — Tekrar için ejderhaya tıkla.`;
  addJewels(roarClicks * 100, "Kükreme gücü!");
  setTimeout(() => (roarFill.style.width = "0"), 1500);
}

// ===== Efektler =====
function burst(x, y, emoji, count = 8) {
  for (let i = 0; i < count; i++) {
    const f = document.createElement("div");
    f.className = "flame";
    f.textContent = emoji;
    f.style.left = x + (Math.random() - 0.5) * 120 + "px";
    f.style.top = y + (Math.random() - 0.5) * 60 + "px";
    document.body.appendChild(f);
    setTimeout(() => f.remove(), 900);
  }
}

// Kıvılcım arka planı
const cv = document.getElementById("sparks");
const ctx = cv.getContext("2d");
let sparks = [];
function resize() { cv.width = innerWidth; cv.height = innerHeight; }
addEventListener("resize", resize); resize();
for (let i = 0; i < 60; i++) sparks.push({ x: Math.random() * innerWidth, y: Math.random() * innerHeight, r: Math.random() * 2 + .5, s: Math.random() * .6 + .2, h: Math.random() < .5 ? 20 : 45 });
(function loop() {
  ctx.clearRect(0, 0, cv.width, cv.height);
  sparks.forEach((p) => {
    p.y -= p.s; p.x += Math.sin(p.y / 40) * .3;
    if (p.y < -5) { p.y = cv.height + 5; p.x = Math.random() * cv.width; }
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fillStyle = `hsla(${p.h},100%,60%,.7)`; ctx.fill();
  });
  requestAnimationFrame(loop);
})();

// Kaydırınca belirme
const io = new IntersectionObserver((entries) => entries.forEach((e) => e.isIntersecting && e.target.classList.add("in")), { threshold: .15 });
document.querySelectorAll(".reveal, .title, .panel").forEach((el) => { el.classList.add("reveal"); io.observe(el); });
