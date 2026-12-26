/* ============================================================
   CẤU HÌNH — chỉnh sửa nội dung tại đây
   ============================================================ */
const CONFIG = {
  startDate: "2026-11-24T00:00:00+07:00", // ngày bắt đầu yêu nhau
  nextEpisode: "2027-01-24T00:00:00+07:00", // kỷ niệm 2 tháng

  chapters: [
    {
      title: "Lần đầu gặp gỡ",
      date: "Cảnh mở đầu",
      emoji: "💻",
      scene: "meet",
      grad: "linear-gradient(135deg,#1d1642,#5b6ee1)",
      text: "Cơ duyên bắt đầu từ một chiếc MacBook bỗng dưng “dở chứng”. Anh mang theo đồ nghề qua sửa máy cho em — sửa xong máy rồi, chẳng hiểu sao tim anh lại tự nhiên “lỗi nhịp” luôn từ hôm ấy.",
    },
    {
      title: "Những buổi đánh cầu lông",
      emoji: "🏸",
      scene: "badminton",
      grad: "linear-gradient(135deg,#0f3d3e,#2b8a6e)",
      text: "Chiếc MacBook ảnh fix không đến đâu, nhưng cầu lông ảnh cũng không xong luônnnn. Nhưng trái cầu như tỉnh cảm của ảnh gửi gắm cho ẻm vậy đó.",
    },
    {
      title: "Những tin nhắn nửa đêm",
      emoji: "💬",
      scene: "chat",
      grad: "linear-gradient(135deg,#1f1c2c,#928dab)",
      text: "“Alo kuuu?” — hai chữ mở ra hàng trăm câu chuyện. Đồng hồ chỉ 2 giờ sáng mà chẳng ai muốn nói lời chúc ngủ ngon trước.",
    },
    {
      title: "Buổi hẹn đầu tiên",
      emoji: "🎬",
      scene: "date",
      grad: "linear-gradient(135deg,#24123b,#9b2253)",
      text: "Trong rạp phim tối đèn, hai đứa ngồi sát cạnh nhau chia chung một hộp bắp rang bơ. Phim trên màn ảnh hay lắm, nhưng anh lại cứ mải quay sang ngắm nụ cười của em.",
    },
    {
      title: "Cái nắm tay",
      emoji: "🍻",
      scene: "hands",
      grad: "linear-gradient(135deg,#1c162b,#7a3846)",
      text: "Trên bàn nhậu ồn ào tiếng cụng ly, nhưng dưới gầm bàn hai bàn tay lại lén luồn sang tìm nhau. Chỉ một cái nắm tay thật chặt thôi mà cả quán bỗng nhiên im ắng lại.",
    },
    {
      title: "Một tháng - và hơn thế nữa",
      date: "24 . 12",
      emoji: "💖",
      scene: "xmas",
      grad: "linear-gradient(135deg,#5b0e2d,#ffa781)",
      text: "Đúng đêm Giáng Sinh, tập phim đầu tiên khép lại. Nhưng đây mới chỉ là phần giới thiệu nhân vật thôi - phần hay nhất vẫn còn ở phía trước.",
    },
  ],

  film: [
    { emoji: "💻", label: "Sửa MacBook cho em" },
    { emoji: "🍜", label: "Đi ăn cùng nhau" },
    { emoji: "🎧", label: "Chung một playlist" },
    { emoji: "🌧️", label: "Trú mưa" },
    { emoji: "🌙", label: "Đêm dài trò chuyện" },
    { emoji: "📸", label: "Tấm ảnh chung" },
    { emoji: "🎄", label: "Giáng Sinh đầu tiên" },
    { emoji: "💌", label: "Lời hứa nhỏ" },
  ],

  letter:
    "Một tháng trôi qua nhanh như một đoạn trailer, nhưng mỗi khung hình đều là thứ anh muốn tua lại mãi.\n\nCảm ơn em đã bước vào câu chuyện của anh, đã làm những ngày bình thường trở nên đáng nhớ và anh mong câu chuyện chúng ta sắp tới sẽ là happy ending nhoa ngoan xinh iuuuu của anh nhó.\n\nChúc mừng 1 tháng của chúng mình. Anh mong được cùng em quay tiếp thật nhiều tập phim dài này nữa nhé. ♥",
};

/* ============================================================ */
const $ = (s, p = document) => p.querySelector(s);
const $$ = (s, p = document) => [...p.querySelectorAll(s)];
const pad = (n) => String(n).padStart(2, "0");
const fmtDate = (d) => `${pad(d.getDate())}.${pad(d.getMonth() + 1)}.${d.getFullYear()}`;

/* ---------- Render content ---------- */
function render() {
  const list = $("#chapterList");
  list.innerHTML = CONFIG.chapters
    .map(
      (c, i) => `
    <div class="chapter">
      <div class="frame-wrap">
        <div class="frame reveal" data-scene="${c.scene}" style="background:${c.grad}">
          <div class="bg">${c.emoji}</div>
        </div>
        <span class="tc">3D · SC ${pad(i + 1)} · 00:${pad(i * 7 + 3)}:${pad(i * 13 + 11)}</span>
        <span class="frame-sheen"></span>
      </div>
      <div class="text reveal">
        <div class="scene-no">${pad(i + 1)}</div>
        ${c.date ? `<span class="date">${c.date}</span>` : ""}
        <h3>${c.title}</h3>
        <p>${c.text}</p>
      </div>
    </div>`
    )
    .join("");

  const grads = ["#3b1d5e,#ff6f91", "#2c1e4a,#f9844a", "#183059,#43cea2", "#3a255c,#6b7db3", "#141e30,#35577d", "#59253a,#ee9ca7", "#193c36,#2e8b6e", "#4b134f,#c94b4b"];
  const frames = CONFIG.film
    .map(
      (f, i) => `
    <div class="film-frame" data-shot="${i}" style="background:radial-gradient(circle at 50% 35%, rgba(255,255,255,.16), transparent 65%), linear-gradient(135deg,${grads[i % grads.length]})">
      <span class="film-fallback">${f.emoji}</span>
      <small>${f.label}</small>
    </div>`
    )
    .join("");
  $("#filmTrack").innerHTML = frames + frames; // nhân đôi để lặp liền mạch

  const s = new Date(CONFIG.startDate);
  const e = new Date(s); e.setMonth(e.getMonth() + 1);
  $("#startDateLabel").textContent = `${fmtDate(s)} — ${fmtDate(e)}`;
}

/* ---------- 3D Stage: trái tim hạt + bầu trời sao ---------- */
const Stage = (() => {
  const cv = $("#stage");
  const ctx = cv.getContext("2d");
  let W, H, DPR;
  const heart = [], stars = [], floaters = [];
  let mx = 0, my = 0, tmx = 0, tmy = 0, scrollP = 0;

  function heartXY(t) {
    return [16 * Math.sin(t) ** 3, 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)];
  }

  function build() {
    const N = innerWidth < 700 ? 1400 : 2600;
    heart.length = 0;
    for (let i = 0; i < N; i++) {
      const t = Math.random() * Math.PI * 2;
      const shell = Math.random() < 0.6;
      const s = shell ? 1 : Math.pow(Math.random(), 0.5);
      const [x, y] = heartXY(t);
      const zr = Math.sqrt(Math.max(0, 1 - s * s)) * 7 + (shell ? 0 : 0);
      heart.push({
        x: x * s, y: y * s, z: (Math.random() * 2 - 1) * (zr + 1.5),
        c: Math.random() < 0.15 ? [255, 210, 122] : Math.random() < 0.5 ? [255, 77, 141] : [255, 160, 200],
        r: Math.random() * 1.2 + 0.4, ph: Math.random() * 6.28,
      });
    }
    stars.length = 0;
    for (let i = 0; i < 500; i++) stars.push({ x: (Math.random() - 0.5) * 4000, y: (Math.random() - 0.5) * 4000, z: Math.random() * 2000 + 100 });
    floaters.length = 0;
    for (let i = 0; i < 18; i++) floaters.push({ x: Math.random(), y: Math.random(), s: Math.random() * 14 + 8, v: Math.random() * 0.0004 + 0.0002, a: Math.random() * 0.25 + 0.05, ph: Math.random() * 6 });
  }

  function resize() {
    DPR = Math.min(devicePixelRatio || 1, 2);
    W = innerWidth; H = innerHeight;
    cv.width = W * DPR; cv.height = H * DPR;
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  }

  function frame(time) {
    const t = time * 0.001;
    mx += (tmx - mx) * 0.05; my += (tmy - my) * 0.05;
    ctx.clearRect(0, 0, W, H);

    // Stars (warp theo scroll)
    const fov = 600;
    const warp = 0.6 + scrollP * 6;
    ctx.fillStyle = "#fff";
    for (const s of stars) {
      s.z -= warp;
      if (s.z < 1) s.z += 2000;
      const k = fov / s.z;
      const x = W / 2 + (s.x + mx * 200) * k * 0.3;
      const y = H / 2 + (s.y + my * 200) * k * 0.3;
      if (x < 0 || x > W || y < 0 || y > H) continue;
      ctx.globalAlpha = Math.min(1, (2000 - s.z) / 1500) * 0.8;
      ctx.fillRect(x, y, k * 0.9, k * 0.9);
    }

    // Heart — vị trí/kích thước thay đổi theo scroll như camera di chuyển
    const beat = 1 + 0.06 * Math.pow(Math.sin(t * 2.4), 12) + 0.03 * Math.pow(Math.sin(t * 2.4 + 0.5), 12);
    const p = scrollP;
    const baseScale = Math.min(W, H) / (innerWidth < 700 ? 42 : 46);
    const scale = baseScale * beat * (1 - p * 0.45);
    const cx = W / 2 + Math.sin(p * Math.PI * 2) * W * 0.28;
    const cy = H / 2 + 10 - p * 40;
    const fade = Math.max(0.18, 1 - p * 1.6) + (p > 0.92 ? (p - 0.92) * 8 : 0);
    const ry = t * 0.5 + mx * 0.8 + p * 8;
    const rx = my * 0.4 + Math.sin(t * 0.3) * 0.15;
    const cyR = Math.cos(ry), syR = Math.sin(ry), cxR = Math.cos(rx), sxR = Math.sin(rx);

    ctx.globalCompositeOperation = "lighter";
    for (const h of heart) {
      let x = h.x * cyR + h.z * syR;
      let z = -h.x * syR + h.z * cyR;
      let y = -h.y;
      const y2 = y * cxR - z * sxR;
      z = y * sxR + z * cxR;
      const k = 40 / (40 + z);
      const px = cx + x * scale * k;
      const py = cy + y2 * scale * k;
      const tw = 0.6 + 0.4 * Math.sin(t * 3 + h.ph);
      ctx.globalAlpha = Math.min(1, k * k * 0.7 * tw * fade);
      ctx.fillStyle = `rgb(${h.c[0]},${h.c[1]},${h.c[2]})`;
      const r = h.r * k * (W < 700 ? 1 : 1.3);
      ctx.fillRect(px - r / 2, py - r / 2, r, r);
    }

    // Glow
    ctx.globalAlpha = 0.35 * fade;
    const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, scale * 18);
    g.addColorStop(0, "rgba(255,77,141,0.45)");
    g.addColorStop(1, "rgba(255,77,141,0)");
    ctx.fillStyle = g;
    ctx.fillRect(cx - scale * 18, cy - scale * 18, scale * 36, scale * 36);
    ctx.globalCompositeOperation = "source-over";

    // Floating hearts
    ctx.font = "16px serif";
    for (const f of floaters) {
      f.y -= f.v;
      if (f.y < -0.05) { f.y = 1.05; f.x = Math.random(); }
      ctx.globalAlpha = f.a;
      ctx.font = `${f.s}px serif`;
      ctx.fillStyle = "#ff8fb7";
      ctx.fillText("♥", f.x * W + Math.sin(t + f.ph) * 20, f.y * H);
    }
    ctx.globalAlpha = 1;
    requestAnimationFrame(frame);
  }

  return {
    init() {
      resize(); build();
      addEventListener("resize", () => { resize(); build(); });
      addEventListener("mousemove", (e) => { tmx = e.clientX / W - 0.5; tmy = e.clientY / H - 0.5; });
      addEventListener("deviceorientation", (e) => { if (e.gamma != null) { tmx = e.gamma / 90; tmy = (e.beta - 45) / 90; } });
      requestAnimationFrame(frame);
    },
    setScroll(v) { scrollP = v; },
  };
})();

/* ---------- Nhạc nền tổng hợp bằng Web Audio (không cần file) ---------- */
const Music = (() => {
  let ac, master, timer, step = 0, on = false;
  // Tiến trình hợp âm: Fmaj7 - Em7 - Dm7 - Cmaj7 (lofi, lãng mạn)
  const chords = [
    [53, 57, 60, 64], [52, 55, 59, 62], [50, 53, 57, 60], [48, 52, 55, 59],
  ];
  const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);

  function note(freq, start, dur, type, vol) {
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.value = freq;
    g.gain.setValueAtTime(0, start);
    g.gain.linearRampToValueAtTime(vol, start + 0.04);
    g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    o.connect(g).connect(master);
    o.start(start); o.stop(start + dur + 0.05);
  }

  function tick() {
    const now = ac.currentTime + 0.05;
    const beat = 0.42;
    const c = chords[Math.floor(step / 8) % chords.length];
    if (step % 8 === 0) c.forEach((m) => note(mtof(m), now, beat * 8, "sine", 0.05));
    const arp = [0, 2, 1, 3, 2, 1, 3, 2][step % 8];
    note(mtof(c[arp] + 12), now, beat * 2.2, "triangle", 0.045);
    if (step % 4 === 0) note(mtof(c[0] - 12), now, beat * 3.5, "sine", 0.08);
    step++;
  }

  return {
    toggle() {
      if (!ac) {
        ac = new (window.AudioContext || window.webkitAudioContext)();
        master = ac.createGain(); master.gain.value = 0;
        const lp = ac.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 2200;
        const dl = ac.createDelay(); dl.delayTime.value = 0.32;
        const fb = ac.createGain(); fb.gain.value = 0.3;
        master.connect(lp); lp.connect(ac.destination);
        lp.connect(dl); dl.connect(fb); fb.connect(dl); dl.connect(ac.destination);
      }
      on = !on;
      ac.resume();
      master.gain.cancelScheduledValues(ac.currentTime);
      master.gain.linearRampToValueAtTime(on ? 0.9 : 0, ac.currentTime + 1.2);
      if (on && !timer) timer = setInterval(tick, 420);
      if (!on) setTimeout(() => { if (!on) { clearInterval(timer); timer = null; } }, 1300);
      $("#musicBtn").classList.toggle("on", on);
    },
    get on() { return on; },
  };
})();

/* ---------- Bộ đếm thời gian ---------- */
function counters() {
  const start = new Date(CONFIG.startDate).getTime();
  const next = new Date(CONFIG.nextEpisode).getTime();
  const fmt = (n) => n.toLocaleString("vi-VN");
  function update() {
    const now = Date.now();
    const d = Math.max(0, now - start);
    $("#cDays").textContent = fmt(Math.floor(d / 864e5));
    $("#cHours").textContent = fmt(Math.floor(d / 36e5));
    $("#cMins").textContent = fmt(Math.floor(d / 6e4));
    $("#cSecs").textContent = fmt(Math.floor(d / 1e3));
    const r = Math.max(0, next - now);
    $("#nD").textContent = pad(Math.floor(r / 864e5));
    $("#nH").textContent = pad(Math.floor((r / 36e5) % 24));
    $("#nM").textContent = pad(Math.floor((r / 6e4) % 60));
    $("#nS").textContent = pad(Math.floor((r / 1e3) % 60));
  }
  update(); setInterval(update, 1000);
}

/* ---------- Scroll effects ---------- */
function scrollFX() {
  const io = new IntersectionObserver(
    (es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); if (e.target.classList.contains("tilt")) setTimeout(() => e.target.classList.add("settled"), 1300); if (e.target.id === "credits") io.unobserve(e.target); } }),
    { threshold: 0.2 }
  );
  $$(".reveal, #credits").forEach((el) => io.observe(el));

  const links = $$(".hud-nav a");
  const secs = links.map((a) => $(a.getAttribute("href")));
  const bar = $("#progressBar");
  function onScroll() {
    const max = document.documentElement.scrollHeight - innerHeight;
    const p = max > 0 ? scrollY / max : 0;
    bar.style.width = p * 100 + "%";
    Stage.setScroll(p);
    let idx = 0;
    secs.forEach((s, i) => { if (s && s.getBoundingClientRect().top < innerHeight * 0.5) idx = i; });
    links.forEach((l, i) => l.classList.toggle("active", i === idx));
    document.body.classList.toggle("cine", $("#credits").getBoundingClientRect().top < innerHeight * 0.3);
  }
  addEventListener("scroll", onScroll, { passive: true });
  onScroll();
}

/* ---------- 3D tilt ---------- */
function tilt() {
  document.addEventListener("mousemove", (e) => {
    const el = e.target.closest(".tilt");
    $$(".tilt").forEach((t) => { if (t !== el) t.style.transform = ""; });
    if (!el || !el.classList.contains("settled")) return;
    const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5;
    const y = (e.clientY - r.top) / r.height - 0.5;
    el.style.transform = `rotateY(${x * 14}deg) rotateX(${-y * 14}deg) scale(1.02)`;
  });
}

/* ---------- Lá thư ---------- */
function letter() {
  const env = $("#envelope"), paper = $("#letterPaper"), txt = $("#letterText");
  let opened = false;
  env.addEventListener("click", () => {
    if (opened) return; opened = true;
    env.classList.add("open"); $("#tapHint").style.opacity = 0;
    setTimeout(() => paper.classList.add("show"), 500);
    let i = 0;
    setTimeout(function type() {
      txt.textContent = CONFIG.letter.slice(0, ++i);
      if (i < CONFIG.letter.length) setTimeout(type, CONFIG.letter[i - 1] === "\n" ? 260 : 32);
      else txt.classList.add("done");
    }, 1600);
  });
}

/* ---------- Thả tim ---------- */
function hearts() {
  $("#heartBtn").addEventListener("click", (e) => {
    for (let i = 0; i < 24; i++) {
      const h = document.createElement("span");
      h.className = "heart-burst";
      h.textContent = ["♥", "💖", "💕", "✨"][i % 4];
      h.style.left = e.clientX + "px"; h.style.top = e.clientY + "px";
      const a = Math.random() * Math.PI * 2, d = 80 + Math.random() * 200;
      h.style.setProperty("--dx", Math.cos(a) * d + "px");
      h.style.setProperty("--dy", Math.sin(a) * d - 120 + "px");
      h.style.setProperty("--r", Math.random() * 360 + "deg");
      document.body.appendChild(h);
      setTimeout(() => h.remove(), 1700);
    }
  });
}

/* ---------- Khởi động ---------- */
render();
Stage.init();
counters();
tilt();
letter();
hearts();

$("#startBtn").addEventListener("click", () => {
  $("#intro").classList.add("hide");
  document.body.classList.remove("locked");
  setTimeout(() => document.body.classList.add("playing"), 300);
  scrollTo(0, 0);
  scrollFX();
  Music.toggle();
});
$("#musicBtn").addEventListener("click", () => Music.toggle());
