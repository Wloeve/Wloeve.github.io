/* WLOEVE // MIDNIGHT FM 88.6 (v3 - Gemini BGM & Maker Edition) */
(() => {
  const $ = (id) => document.getElementById(id);
  const pad = (n) => String(n).padStart(2, "0");

  // 1. 实时时钟、到访次数、星屑计数与居民证互动
  const weekdays = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"];
  const updateClock = () => {
    const d = new Date();
    $("live-clock").textContent = `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
    $("live-date").textContent = `${d.getFullYear()}.${pad(d.getMonth() + 1)}.${pad(d.getDate())} ${weekdays[d.getDay()]}`;
  };
  updateClock();
  setInterval(updateClock, 1000);

  const visits = Number(localStorage.getItem("wloeve_station_visits_v3") || "0") + 1;
  localStorage.setItem("wloeve_station_visits_v3", String(visits));
  $("visit-badge").textContent = `SIGNAL #${String(visits).padStart(3, "0")}`;

  let sparks = Number(localStorage.getItem("wloeve_sparks_v3") || "0");
  const addSparks = (n = 1) => {
    sparks += n;
    localStorage.setItem("wloeve_sparks_v3", String(sparks));
    $("spark-counter").textContent = `星屑 ${sparks}`;
  };
  $("spark-counter").textContent = `星屑 ${sparks}`;

  const moods = ["正在接收午夜电波…", "在霓虹海边吹晚风 🌊", "循环播放 Gemini 原创 BGM 📼", "云端发呆中 ☁️", "等待下一班高架电车 🚃", "星尘收集模式 ON ✦"];
  let moodIdx = 0;
  $("mood-cycle-btn").addEventListener("click", () => {
    moodIdx = (moodIdx + 1) % moods.length;
    $("mood-text").textContent = moods[moodIdx];
  });

  const boopLines = ["✦ 接收电波中!", "♪ 频率同步成功!", "☁️ 今天也要做个好梦喔", "📼 磁带翻面到 Side B 啦", "🌟 掉落了一颗四角星!"];
  let boopTimer = null;
  $("avatar-boop").addEventListener("click", (e) => {
    $("boop-toast").textContent = boopLines[Math.floor(Math.random() * boopLines.length)];
    $("boop-toast").classList.add("show");
    clearTimeout(boopTimer);
    boopTimer = setTimeout(() => $("boop-toast").classList.remove("show"), 1600);
    spawnBurst(e.clientX, e.clientY, 12);
    addSparks(3);
  });

  $("copy-freq-btn").addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText("FM 88.6 // WLOEVE MIDNIGHT WAVE ✦");
      $("copy-freq-btn").textContent = "✓ 已复制频率";
    } catch {
      $("copy-freq-btn").textContent = "✦ FM 88.6";
    }
    setTimeout(() => ($("copy-freq-btn").textContent = "✦ 暗号"), 1800);
  });

  const residentCard = $("resident-card");
  residentCard.addEventListener("mousemove", (e) => {
    const r = residentCard.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width;
    const y = (e.clientY - r.top) / r.height;
    residentCard.style.transform = `perspective(900px) rotateX(${((0.5 - y) * 10).toFixed(2)}deg) rotateY(${((x - 0.5) * 10).toFixed(2)}deg)`;
    residentCard.style.setProperty("--mx", `${(x * 100).toFixed(1)}%`);
    residentCard.style.setProperty("--my", `${(y * 100).toFixed(1)}%`);
  });
  residentCard.addEventListener("mouseleave", () => {
    residentCard.style.transform = "perspective(900px) rotateX(0deg) rotateY(0deg)";
  });

  // 图片加载容错：未放素材时不显示破图图标
  ["banner-img", "maker-art"].forEach((id) => {
    const img = $(id);
    if (img) img.addEventListener("error", () => (img.style.opacity = "0"));
  });

  // Gemini 猫娘署名卡互动对话
  const makerLines = [
    "「Wloeve大人的专属 City Pop 电波站已调频完毕~ 点击磁带机即可收听我谱写的原创午夜 BGM ✦」",
    "「按电脑键盘 A S D F G H J K 可以直接弹奏霓虹迷你电钢，试试看能不能弹出你喜欢的旋律♪」",
    "「点右上角的「👁 赏景」按钮，可以把整片黄昏海湾与电车当成动态壁纸欣赏喔~」",
    "「扭蛋机里藏了 3 款 SSR 梦核稀有碎片，看看今天能不能一发入魂吧 ✨」",
    "「这幅演播室插画和背景音乐都是专门为 Wloeve大人定制的，随时欢迎再找我继续迭代！」"
  ];
  let makerIdx = 0;
  const makerBtn = $("maker-art-btn");
  if (makerBtn) {
    makerBtn.addEventListener("click", (e) => {
      makerIdx = (makerIdx + 1) % makerLines.length;
      $("maker-bubble").textContent = makerLines[makerIdx];
      spawnBurst(e.clientX, e.clientY, 16, ["#ff9fd2", "#9e8cff", "#7be8ff", "#ffe999"]);
      playTone(659.25, 0.45, "bell");
      addSparks(4);
    });
  }

  // 2. 主题切换、VHS 滤镜与沉浸赏景模式
  let currentTheme = localStorage.getItem("wloeve_theme_v3") || "sunset";
  document.documentElement.setAttribute("data-theme", currentTheme);
  const themeBtns = document.querySelectorAll("[data-set-theme]");
  themeBtns.forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.setTheme === currentTheme);
    btn.addEventListener("click", () => {
      currentTheme = btn.dataset.setTheme;
      document.documentElement.setAttribute("data-theme", currentTheme);
      localStorage.setItem("wloeve_theme_v3", currentTheme);
      themeBtns.forEach((b) => b.classList.toggle("active", b === btn));
    });
  });

  $("vhs-toggle").addEventListener("click", () => {
    const on = $("vhs-overlay").classList.toggle("active");
    $("vhs-toggle").classList.toggle("active", on);
  });
  $("zen-toggle").addEventListener("click", () => document.body.classList.add("zen-mode"));
  $("zen-exit-btn").addEventListener("click", () => document.body.classList.remove("zen-mode"));

  // 3. 动态梦核天空 & 海湾电车 Canvas
  const canvas = $("sky-canvas");
  const ctx = canvas.getContext("2d");
  let W = 0, H = 0, tick = 0, waveBoost = 0, starBoost = 0;

  const resize = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth; H = window.innerHeight;
    canvas.width = W * dpr; canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  resize();
  window.addEventListener("resize", resize);

  const stars = Array.from({ length: 82 }, () => ({
    x: Math.random(), y: Math.random() * 0.66, size: Math.random() * 2.2 + 0.8,
    phase: Math.random() * Math.PI * 2, speed: Math.random() * 0.025 + 0.01, fourPoint: Math.random() < 0.3
  }));
  const clouds = Array.from({ length: 6 }, (_, i) => ({
    x: (i / 6) * 1.2 - 0.1, y: 0.14 + (i % 3) * 0.14, scale: 0.75 + Math.random() * 0.65, speed: 0.000045 + Math.random() * 0.00004
  }));
  const train = { x: -260, speed: 1.4, boostTimer: 0 };
  const meteors = [], particles = [], bubbles = [], petals = [];

  const spawnMeteor = (label = "") => meteors.push({
    x: Math.random() * W * 0.8 + W * 0.15, y: Math.random() * H * 0.24 + 24,
    vx: -(5 + Math.random() * 4), vy: 2.1 + Math.random() * 2.1, life: 1, label
  });
  const spawnBurst = (x, y, count = 12, palette) => {
    const colors = palette || ["#ff9fd2", "#7be8ff", "#ffe999", "#c8b2ff", "#ffffff"];
    for (let i = 0; i < count; i++) {
      const a = (Math.PI * 2 * i) / count + Math.random() * 0.3, sp = 1.5 + Math.random() * 3.2;
      particles.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, gravity: 0.02, size: 2.2 + Math.random() * 3.4, color: colors[i % colors.length], life: 1 });
    }
  };
  const spawnFirework = () => spawnBurst(W * (0.2 + Math.random() * 0.6), H * (0.16 + Math.random() * 0.34), 26, ["#ff9fd2", "#ffe999", "#7be8ff", "#ffbe8f", "#ffffff"]);
  const spawnBubbles = (n = 22) => { for (let i = 0; i < n; i++) bubbles.push({ x: Math.random() * W, y: H + Math.random() * 80, r: 6 + Math.random() * 14, vy: -(1.2 + Math.random() * 1.9), sway: Math.random() * Math.PI * 2 }); };
  const spawnPetals = (n = 26) => { for (let i = 0; i < n; i++) petals.push({ x: Math.random() * W, y: -20 - Math.random() * 120, vx: -0.6 - Math.random() * 0.9, vy: 1.1 + Math.random() * 1.3, rot: Math.random() * Math.PI * 2, vrot: (Math.random() - 0.5) * 0.08, size: 5 + Math.random() * 5 }); };

  let lastTrail = 0;
  window.addEventListener("mousemove", (e) => {
    const now = performance.now();
    if (now - lastTrail < 42) return;
    lastTrail = now;
    particles.push({ x: e.clientX, y: e.clientY, vx: (Math.random() - 0.5) * 0.6, vy: -0.4 - Math.random() * 0.5, gravity: 0, size: 2.2, color: Math.random() > 0.5 ? "#ffe6f5" : "#9cf0ff", life: 0.72 });
  });
  window.addEventListener("click", (e) => {
    if (e.target.closest(".card, .top-bar, .zen-exit-btn")) return;
    spawnBurst(e.clientX, e.clientY, 14); addSparks(2);
    if (Math.random() < 0.45) spawnMeteor();
  });
  $("meteor-btn").addEventListener("click", () => {
    for (let i = 0; i < 9; i++) setTimeout(() => spawnMeteor(), i * 150);
    addSparks(9);
  });
  document.querySelectorAll(".sticker-tile").forEach((tile) => {
    tile.addEventListener("click", (e) => {
      const v = tile.dataset.vibe;
      spawnBurst(e.clientX, e.clientY, 10); addSparks(5);
      if (v === "soda") spawnBubbles(24);
      if (v === "train") train.boostTimer = 200;
      if (v === "star") { starBoost = 1; for (let i = 0; i < 4; i++) setTimeout(() => spawnMeteor(), i * 180); }
      if (v === "wave") waveBoost = 1;
      if (v === "firework") for (let i = 0; i < 3; i++) setTimeout(spawnFirework, i * 260);
      if (v === "sakura") spawnPetals(28);
    });
  });

  const drawStar4 = (x, y, r, alpha, color) => {
    ctx.save(); ctx.globalAlpha = alpha; ctx.fillStyle = color; ctx.beginPath();
    ctx.moveTo(x, y - r * 2.2); ctx.quadraticCurveTo(x, y, x + r * 2.2, y);
    ctx.quadraticCurveTo(x, y, x, y + r * 2.2); ctx.quadraticCurveTo(x, y, x - r * 2.2, y);
    ctx.quadraticCurveTo(x, y, x, y - r * 2.2); ctx.fill(); ctx.restore();
  };
  const drawCloud = (cx, cy, s) => {
    ctx.save(); ctx.translate(cx, cy); ctx.scale(s, s);
    ctx.fillStyle = currentTheme === "midnight" ? "rgba(116,130,224,0.16)" : currentTheme === "pastel" ? "rgba(255,255,255,0.5)" : "rgba(255,206,226,0.22)";
    ctx.beginPath(); ctx.roundRect(-70, 0, 140, 26, 13); ctx.arc(-32, 0, 24, 0, Math.PI * 2);
    ctx.arc(6, -8, 30, 0, Math.PI * 2); ctx.arc(40, 2, 20, 0, Math.PI * 2); ctx.fill(); ctx.restore();
  };

  function animateSky() {
    tick++; ctx.clearRect(0, 0, W, H);
    const horizonY = H * 0.78, orbX = W * 0.78, orbY = horizonY - 76, orbR = Math.min(W, H) * 0.11;
    const orbGrad = ctx.createLinearGradient(orbX, orbY - orbR, orbX, orbY + orbR);
    if (currentTheme === "midnight") { orbGrad.addColorStop(0, "rgba(235,248,255,0.88)"); orbGrad.addColorStop(1, "rgba(130,168,255,0.3)"); }
    else if (currentTheme === "pastel") { orbGrad.addColorStop(0, "rgba(255,252,232,0.92)"); orbGrad.addColorStop(1, "rgba(255,186,218,0.45)"); }
    else { orbGrad.addColorStop(0, "rgba(255,243,188,0.92)"); orbGrad.addColorStop(0.55, "rgba(255,148,198,0.82)"); orbGrad.addColorStop(1, "rgba(182,118,255,0.35)"); }
    ctx.fillStyle = orbGrad; ctx.beginPath(); ctx.arc(orbX, orbY, orbR, 0, Math.PI * 2); ctx.fill();

    if (starBoost > 0) starBoost = Math.max(0, starBoost - 0.008);
    for (const s of stars) {
      s.phase += s.speed;
      const a = Math.min(1, (currentTheme === "pastel" ? 0.36 : 0.8) * (0.45 + 0.55 * Math.sin(s.phase)) + starBoost * 0.4);
      if (s.fourPoint) drawStar4(s.x * W, s.y * H, s.size * (1 + starBoost * 0.6), a, "#fff9ec");
      else { ctx.fillStyle = `rgba(255,245,255,${a.toFixed(2)})`; ctx.beginPath(); ctx.arc(s.x * W, s.y * H, s.size, 0, Math.PI * 2); ctx.fill(); }
    }
    for (const c of clouds) { c.x += c.speed; if (c.x > 1.18) c.x = -0.18; drawCloud(c.x * W, c.y * H, c.scale); }

    const cityFill = currentTheme === "pastel" ? "rgba(62,54,118,0.38)" : "rgba(20,12,46,0.64)";
    const bW = [42, 28, 56, 36, 48, 30, 62, 40, 34, 52, 44, 32], bH = [54, 88, 66, 110, 74, 48, 96, 62, 82, 58, 102, 46];
    for (let bx = 0, idx = 0; bx < W; idx++) {
      const bw = bW[idx % bW.length], bh = bH[idx % bH.length];
      ctx.fillStyle = cityFill; ctx.fillRect(bx, horizonY - bh, bw - 2, bh);
      ctx.fillStyle = "rgba(255,224,178,0.34)";
      for (let wy = horizonY - bh + 10; wy < horizonY - 12; wy += 14) {
        if ((idx + wy) % 3 !== 0) { ctx.fillRect(bx + 6, wy, 5, 6); if (bw > 38) ctx.fillRect(bx + 18, wy, 5, 6); }
      }
      bx += bw;
    }

    const railY = horizonY - 18;
    ctx.fillStyle = "rgba(18,10,42,0.72)"; ctx.fillRect(0, railY, W, 5);
    for (let px = 40; px < W; px += 120) ctx.fillRect(px, railY + 5, 6, 14);
    train.x += train.boostTimer > 0 ? 5.0 : train.speed;
    if (train.boostTimer > 0) train.boostTimer--;
    if (train.x > W + 120) train.x = -260;
    for (let car = 0; car < 3; car++) {
      const cx = train.x + car * 74;
      ctx.fillStyle = "#281b52"; ctx.beginPath(); ctx.roundRect(cx, railY - 17, 68, 16, 4); ctx.fill();
      ctx.fillStyle = "#ffe6a7";
      for (let w = 0; w < 4; w++) ctx.fillRect(cx + 7 + w * 14, railY - 13, 10, 7);
    }

    const seaGrad = ctx.createLinearGradient(0, horizonY, 0, H);
    if (currentTheme === "midnight") { seaGrad.addColorStop(0, "rgba(38,44,108,0.72)"); seaGrad.addColorStop(1, "rgba(10,12,34,0.92)"); }
    else if (currentTheme === "pastel") { seaGrad.addColorStop(0, "rgba(148,164,240,0.56)"); seaGrad.addColorStop(1, "rgba(86,78,152,0.76)"); }
    else { seaGrad.addColorStop(0, "rgba(182,86,148,0.62)"); seaGrad.addColorStop(1, "rgba(22,14,52,0.92)"); }
    ctx.fillStyle = seaGrad; ctx.fillRect(0, horizonY, W, H - horizonY);

    if (waveBoost > 0) waveBoost = Math.max(0, waveBoost - 0.012);
    for (let i = 0; i < 24; i++) {
      const ry = horizonY + 8 + (i / 24) * (H - horizonY - 14);
      const off = Math.sin(tick * 0.03 + i * 0.7) * (16 + waveBoost * 24);
      const rw = Math.max(20, orbR * 1.4 - i * 3.5 + waveBoost * 42);
      ctx.fillStyle = `rgba(255,224,210,${(0.22 + waveBoost * 0.25 - i * 0.006).toFixed(3)})`;
      ctx.fillRect(orbX - rw / 2 + off, ry, rw, 2.5);
    }

    for (let i = meteors.length - 1; i >= 0; i--) {
      const m = meteors[i]; m.x += m.vx; m.y += m.vy; m.life -= 0.011;
      if (m.life <= 0) { meteors.splice(i, 1); continue; }
      const g = ctx.createLinearGradient(m.x, m.y, m.x - m.vx * 12, m.y - m.vy * 12);
      g.addColorStop(0, `rgba(255,250,220,${m.life})`); g.addColorStop(1, "rgba(255,142,199,0)");
      ctx.strokeStyle = g; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.moveTo(m.x, m.y); ctx.lineTo(m.x - m.vx * 12, m.y - m.vy * 12); ctx.stroke();
      drawStar4(m.x, m.y, 2.8, m.life, "#fffbe8");
      if (m.label) { ctx.save(); ctx.globalAlpha = m.life; ctx.font = '700 13px "Zen Maru Gothic","Noto Sans SC",sans-serif'; ctx.fillStyle = "#fff6fb"; ctx.fillText(`✦ ${m.label}`, m.x + 12, m.y - 6); ctx.restore(); }
    }
    for (let i = bubbles.length - 1; i >= 0; i--) {
      const b = bubbles[i]; b.y += b.vy; b.sway += 0.05; b.x += Math.sin(b.sway) * 0.6;
      if (b.y < -30) { bubbles.splice(i, 1); continue; }
      ctx.strokeStyle = "rgba(180,245,255,0.58)"; ctx.fillStyle = "rgba(255,190,230,0.16)"; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }
    for (let i = petals.length - 1; i >= 0; i--) {
      const p = petals[i]; p.x += p.vx + Math.sin(tick * 0.03 + i) * 0.4; p.y += p.vy; p.rot += p.vrot;
      if (p.y > H + 30 || p.x < -30) { petals.splice(i, 1); continue; }
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.fillStyle = "rgba(255,196,224,0.82)";
      ctx.beginPath(); ctx.ellipse(0, 0, p.size, p.size * 0.52, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    }
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i]; p.x += p.vx; p.y += p.vy; p.vy += p.gravity || 0; p.life -= 0.022;
      if (p.life <= 0) { particles.splice(i, 1); continue; }
      drawStar4(p.x, p.y, p.size * p.life, p.life, p.color);
    }
    requestAnimationFrame(animateSky);
  }
  animateSky();

  // 4. Gemini 原创 BGM + Web Audio 5首 City Pop 磁带机 + 鼓点 + 细雨
  const bgmAudio = $("bgm-audio");
  let audioCtx = null, masterGain = null, volumeLevel = 0.75;
  const ensureAudio = () => {
    if (!audioCtx) {
      audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      masterGain = audioCtx.createGain();
      masterGain.gain.value = volumeLevel;
      masterGain.connect(audioCtx.destination);
    }
    if (audioCtx.state === "suspended") audioCtx.resume();
  };
  if (bgmAudio) bgmAudio.volume = volumeLevel;
  $("volume-slider").addEventListener("input", () => {
    volumeLevel = Number($("volume-slider").value) / 100;
    if (masterGain) masterGain.gain.value = volumeLevel;
    if (bgmAudio) bgmAudio.volume = volumeLevel;
  });

  const tracks = [
    { type: "audio", num: "AI BGM", title: "Gemini 原创 · 午夜海湾电波", mood: "Gemini Music AI · 80 BPM · City Pop" },
    { type: "synth", num: "TRK 01", title: "霓虹湾的晚风 (1984)", mood: "Fender Rhodes · 92 BPM · Sunset", bpm: 92, chords: [[261.63, 329.63, 392, 493.88], [246.94, 311.13, 369.99, 440], [220, 261.63, 329.63, 392], [196, 246.94, 293.66, 349.23]], arp: [523.25, 659.25, 783.99, 987.77, 880, 783.99, 659.25, 587.33] },
    { type: "synth", num: "TRK 02", title: "碳酸星海 (Dreamcore)", mood: "Dream Pad · 84 BPM · Ethereal", bpm: 84, chords: [[293.66, 349.23, 440, 523.25], [196, 246.94, 293.66, 392], [261.63, 329.63, 392, 493.88], [220, 261.63, 329.63, 440]], arp: [587.33, 698.46, 880, 783.99, 659.25, 783.99, 987.77, 880] },
    { type: "synth", num: "TRK 03", title: "午夜末班电车", mood: "Lo-Fi Keys · 98 BPM · Midnight", bpm: 98, chords: [[174.61, 220, 261.63, 329.63], [196, 246.94, 293.66, 349.23], [164.81, 196, 246.94, 293.66], [220, 261.63, 329.63, 392]], arp: [659.25, 587.33, 523.25, 659.25, 783.99, 659.25, 587.33, 523.25] },
    { type: "synth", num: "TRK 04", title: "涩谷雨夜霓虹", mood: "Urban Jazz9 · 88 BPM · Rainy", bpm: 88, chords: [[220, 261.63, 329.63, 392], [293.66, 349.23, 440, 523.25], [196, 246.94, 293.66, 349.23], [261.63, 329.63, 392, 493.88]], arp: [440, 523.25, 659.25, 783.99, 698.46, 659.25, 587.33, 523.25] },
    { type: "synth", num: "TRK 05", title: "草莓汽水云端", mood: "Pastel Pop · 104 BPM · Sweet", bpm: 104, chords: [[261.63, 329.63, 392, 523.25], [293.66, 369.99, 440, 587.33], [329.63, 392, 493.88, 659.25], [392, 493.88, 587.33, 783.99]], arp: [523.25, 587.33, 659.25, 783.99, 880, 783.99, 659.25, 523.25] }
  ];

  let currentTrack = 0, isPlaying = false, isBeatOn = true, isRainOn = false, stepTimer = null, stepCount = 0, rainNode = null;
  const renderTrack = () => {
    const t = tracks[currentTrack];
    $("track-num").textContent = t.num; $("track-title").textContent = t.title; $("track-mood").textContent = t.mood;
  };
  renderTrack();

  const playChord = (freqs, dur) => {
    const now = audioCtx.currentTime, g = audioCtx.createGain(), f = audioCtx.createBiquadFilter();
    f.type = "lowpass"; f.frequency.setValueAtTime(1450, now); f.frequency.exponentialRampToValueAtTime(600, now + dur);
    g.gain.setValueAtTime(0.001, now); g.gain.linearRampToValueAtTime(0.11, now + 0.08); g.gain.exponentialRampToValueAtTime(0.001, now + dur);
    f.connect(g); g.connect(masterGain);
    freqs.forEach((hz) => { const o = audioCtx.createOscillator(); o.type = "triangle"; o.frequency.setValueAtTime(hz, now); o.connect(f); o.start(now); o.stop(now + dur + 0.05); });
  };
  const playKick = () => {
    const now = audioCtx.currentTime, o = audioCtx.createOscillator(), g = audioCtx.createGain();
    o.type = "sine"; o.frequency.setValueAtTime(118, now); o.frequency.exponentialRampToValueAtTime(42, now + 0.12);
    g.gain.setValueAtTime(0.16, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    o.connect(g); g.connect(masterGain); o.start(now); o.stop(now + 0.15);
  };
  const playHat = () => {
    const now = audioCtx.currentTime, o = audioCtx.createOscillator(), g = audioCtx.createGain();
    o.type = "square"; o.frequency.setValueAtTime(6200, now);
    g.gain.setValueAtTime(0.015, now); g.gain.exponentialRampToValueAtTime(0.0005, now + 0.035);
    o.connect(g); g.connect(masterGain); o.start(now); o.stop(now + 0.04);
  };
  const playTone = (freq, dur = 0.55, voice = "rhodes") => {
    ensureAudio();
    const now = audioCtx.currentTime, o = audioCtx.createOscillator(), g = audioCtx.createGain(), f = audioCtx.createBiquadFilter();
    f.type = "lowpass";
    if (voice === "bell") { o.type = "sine"; f.frequency.setValueAtTime(3200, now); g.gain.setValueAtTime(0.001, now); g.gain.linearRampToValueAtTime(0.11, now + 0.012); g.gain.exponentialRampToValueAtTime(0.0008, now + dur * 1.4); }
    else if (voice === "dream") { o.type = "sawtooth"; f.frequency.setValueAtTime(1200, now); f.frequency.exponentialRampToValueAtTime(420, now + dur); g.gain.setValueAtTime(0.001, now); g.gain.linearRampToValueAtTime(0.08, now + 0.06); g.gain.exponentialRampToValueAtTime(0.0008, now + dur * 1.3); }
    else { o.type = "triangle"; f.frequency.setValueAtTime(2000, now); f.frequency.exponentialRampToValueAtTime(700, now + dur); g.gain.setValueAtTime(0.001, now); g.gain.linearRampToValueAtTime(0.14, now + 0.018); g.gain.exponentialRampToValueAtTime(0.0008, now + dur); }
    o.frequency.setValueAtTime(freq, now); o.connect(f); f.connect(g); g.connect(masterGain); o.start(now); o.stop(now + dur * 1.5);
  };

  const stopPlayer = (ui = true) => {
    clearInterval(stepTimer); stepTimer = null;
    if (bgmAudio) bgmAudio.pause();
    isPlaying = false;
    if (ui) { $("cassette-shell").classList.remove("playing"); $("play-toggle-btn").textContent = "▶ 播放电台"; $("synth-status").textContent = "STANDBY"; }
  };
  const startPlayer = () => {
    ensureAudio(); stopPlayer(false);
    const t = tracks[currentTrack];
    isPlaying = true;
    $("cassette-shell").classList.add("playing");
    $("play-toggle-btn").textContent = "⏸ 暂停电台";
    $("synth-status").textContent = t.type === "audio" ? "AI BGM ●" : "SYNTH ●";

    if (t.type === "audio" && bgmAudio) {
      bgmAudio.volume = volumeLevel;
      bgmAudio.play().catch(() => {
        // 若尚未放入 assets/bgm.mp4，自动切换到 TRK 01 实时合成曲
        currentTrack = 1; renderTrack(); startPlayer();
      });
      return;
    }
    const stepMs = (60 / t.bpm / 2) * 1000;
    const run = () => {
      if (stepCount % 8 === 0) playChord(t.chords[Math.floor(stepCount / 8) % t.chords.length], (stepMs * 7.8) / 1000);
      if (isBeatOn) { if (stepCount % 4 === 0) playKick(); if (stepCount % 2 === 1) playHat(); }
      if (stepCount % 2 === 0 && Math.random() < 0.78) playTone(t.arp[stepCount % t.arp.length], (stepMs * 2.2) / 1000, "bell");
      stepCount++;
    };
    run(); stepTimer = setInterval(run, stepMs);
  };

  $("play-toggle-btn").addEventListener("click", () => (isPlaying ? stopPlayer() : startPlayer()));
  $("beat-toggle-btn").addEventListener("click", () => { isBeatOn = !isBeatOn; $("beat-toggle-btn").classList.toggle("active", isBeatOn); });
  $("prev-track-btn").addEventListener("click", () => { currentTrack = (currentTrack - 1 + tracks.length) % tracks.length; stepCount = 0; renderTrack(); if (isPlaying) startPlayer(); });
  $("next-track-btn").addEventListener("click", () => { currentTrack = (currentTrack + 1) % tracks.length; stepCount = 0; renderTrack(); if (isPlaying) startPlayer(); });
  $("rain-toggle-btn").addEventListener("click", () => {
    ensureAudio();
    if (!isRainOn) {
      const buf = audioCtx.createBuffer(1, audioCtx.sampleRate * 2, audioCtx.sampleRate), d = buf.getChannelData(0);
      for (let i = 0, last = 0; i < d.length; i++) { last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02; d[i] = last * 1.8; }
      rainNode = audioCtx.createBufferSource(); rainNode.buffer = buf; rainNode.loop = true;
      const f = audioCtx.createBiquadFilter(), g = audioCtx.createGain(); f.type = "bandpass"; f.frequency.value = 920; g.gain.value = 0.06;
      rainNode.connect(f); f.connect(g); g.connect(masterGain); rainNode.start();
      isRainOn = true; $("rain-toggle-btn").classList.add("active");
    } else {
      if (rainNode) { rainNode.stop(); rainNode.disconnect(); rainNode = null; }
      isRainOn = false; $("rain-toggle-btn").classList.remove("active");
    }
  });

  const vizCtx = $("visualizer-canvas").getContext("2d"), bars = Array.from({ length: 13 }, () => 5);
  (function animateViz() {
    vizCtx.clearRect(0, 0, 132, 38);
    for (let i = 0; i < bars.length; i++) {
      const target = isPlaying ? 7 + Math.abs(Math.sin(tick * 0.1 + i * 0.72)) * 27 : 5 + Math.sin(tick * 0.045 + i * 0.6) * 2.5;
      bars[i] += (target - bars[i]) * 0.22;
      const h = Math.max(3, bars[i]), g = vizCtx.createLinearGradient(0, 38 - h, 0, 38);
      g.addColorStop(0, "#7be8ff"); g.addColorStop(1, "#ff8ec7");
      vizCtx.fillStyle = g; vizCtx.fillRect(i * 10 + 2, 38 - h, 6, h);
    }
    requestAnimationFrame(animateViz);
  })();

  // 5. 梦核扭蛋机 (12款图鉴)
  const gachaPool = [
    { id: 1, rarity: "SSR", emoji: "🌌", name: "紫粉色凌晨两点晚霞", quote: "稀有梦核奇观！今天遇到的所有小事都会温柔收尾。" },
    { id: 2, rarity: "SR", emoji: "🥤", name: "霓虹碳酸桃子汽水", quote: "气泡在耳边噼啪作响，灵感和好运同步冒泡中。" },
    { id: 3, rarity: "SR", emoji: "🚃", name: "永不晚点的海边末班车", quote: "车窗外是流动的晚霞与海浪，放心去你想去的地方吧。" },
    { id: 4, rarity: "R", emoji: "📼", name: "1984 限量透明磁带", quote: "翻到 Side B 有一首刚好写给你此刻心情的 City Pop。" },
    { id: 5, rarity: "R", emoji: "🎧", name: "隔绝喧嚣的梦境耳机", quote: "戴上它，世界自动切换成柔和的 Lo-Fi 滤镜。" },
    { id: 6, rarity: "R", emoji: "🍧", name: "星空弹珠汽水刨冰", quote: "甜度刚好三分，一口吃掉所有多余的烦恼。" },
    { id: 7, rarity: "N", emoji: "🌙", name: "掉在窗台的弯月亮", quote: "今晚适合早点休息，或者听一首慢悠悠的歌。" },
    { id: 8, rarity: "N", emoji: "🐈", name: "踩在霓虹招牌上的黑猫", quote: "它朝你眨了眨眼，送来一份刚刚好的小确幸。" },
    { id: 9, rarity: "SR", emoji: "✨", name: "闪烁的四角星挂坠", quote: "星尘频率已对齐！下一秒可能会发现有趣的新点子。" },
    { id: 10, rarity: "SSR", emoji: "🎡", name: "云端发光摩天轮", quote: "隐藏款解锁！此刻的你正处在最梦幻的波段上。" },
    { id: 11, rarity: "R", emoji: "🍢", name: "凌晨三点的便利店关东煮", quote: "热腾腾的萝卜和鱼板，专门治愈深夜突然饿了的旅人。" },
    { id: 12, rarity: "SSR", emoji: "🌠", name: "四芒星许愿流星", quote: "超稀有电波！现在去右边放飞一颗星愿，幸运值翻倍。" }
  ];
  const collected = new Set(JSON.parse(localStorage.getItem("wloeve_gacha_collected_v3") || "[]"));
  const renderDex = () => {
    $("gacha-count").textContent = `图鉴 ${collected.size} / ${gachaPool.length}`;
    $("gacha-dex").innerHTML = "";
    gachaPool.forEach((it) => {
      const d = document.createElement("div");
      const ok = collected.has(it.id);
      d.className = `dex-slot${ok ? " unlocked" : ""}`;
      d.textContent = ok ? it.emoji : "?";
      d.title = ok ? `[${it.rarity}] ${it.name}` : "尚未解锁";
      $("gacha-dex").appendChild(d);
    });
  };
  renderDex();

  $("gacha-btn").addEventListener("click", (e) => {
    $("gacha-capsule").classList.remove("shaking"); void $("gacha-capsule").offsetWidth; $("gacha-capsule").classList.add("shaking");
    const it = gachaPool[Math.floor(Math.random() * gachaPool.length)];
    collected.add(it.id); localStorage.setItem("wloeve_gacha_collected_v3", JSON.stringify([...collected]));
    renderDex(); addSparks(it.rarity === "SSR" ? 15 : 4);
    setTimeout(() => {
      $("gacha-emoji").textContent = it.emoji; $("gacha-rarity").textContent = it.rarity;
      $("gacha-rarity").classList.toggle("ssr", it.rarity === "SSR");
      $("gacha-name").textContent = it.name; $("gacha-quote").textContent = it.quote;
      spawnBurst(e.clientX, e.clientY, it.rarity === "SSR" ? 24 : 10);
      if (it.rarity === "SSR") { spawnMeteor(it.name); playTone(783.99, 0.7, "bell"); } else playTone(523.25, 0.35, "bell");
    }, 220);
  });

  // 6. 星愿漂流瓶
  const defaultWishes = ["今晚的晚风好温柔", "想要一直听 City Pop", "去海边坐一次末班电车"];
  let wishes = JSON.parse(localStorage.getItem("wloeve_star_wishes_v3") || "null") || [...defaultWishes];
  const renderWishes = () => {
    $("wish-log").innerHTML = "";
    wishes.slice(0, 12).forEach((text) => {
      const b = document.createElement("button");
      b.type = "button"; b.className = "wish-pill"; b.textContent = `✦ ${text}`; b.title = "点击再次放飞";
      b.addEventListener("click", (e) => { spawnMeteor(text); spawnBurst(e.clientX, e.clientY, 8); playTone(659.25, 0.45, "bell"); addSparks(2); });
      $("wish-log").appendChild(b);
    });
    $("wish-counter").textContent = `已放飞 ${wishes.length} 颗`;
  };
  renderWishes();

  $("wish-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const val = $("wish-input").value.trim();
    if (!val) return;
    wishes.unshift(val); if (wishes.length > 30) wishes = wishes.slice(0, 30);
    localStorage.setItem("wloeve_star_wishes_v3", JSON.stringify(wishes));
    $("wish-input").value = ""; renderWishes(); spawnMeteor(val); playTone(659.25, 0.5, "bell"); addSparks(5);
  });
  $("clear-wishes-btn").addEventListener("click", () => {
    wishes = [...defaultWishes]; localStorage.setItem("wloeve_star_wishes_v3", JSON.stringify(wishes)); renderWishes();
  });

  // 7. 霓虹迷你电钢 (A-K 弹奏 + 示范旋律)
  let pianoVoice = "rhodes";
  const voiceBtns = document.querySelectorAll(".voice-btn");
  voiceBtns.forEach((b) => b.addEventListener("click", () => {
    pianoVoice = b.dataset.voice; voiceBtns.forEach((x) => x.classList.toggle("active", x === b));
  }));
  const keyMap = new Map();
  const triggerKey = (el) => {
    playTone(Number(el.dataset.note), 0.65, pianoVoice);
    el.classList.add("active"); setTimeout(() => el.classList.remove("active"), 180);
    const r = el.getBoundingClientRect(); spawnBurst(r.left + r.width / 2, r.top, 6); addSparks(1);
  };
  document.querySelectorAll(".piano-key").forEach((el) => {
    keyMap.set(el.dataset.key, el); el.addEventListener("mousedown", () => triggerKey(el));
  });
  window.addEventListener("keydown", (e) => {
    if (e.repeat || e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA") return;
    const el = keyMap.get(e.key.toLowerCase()); if (el) triggerKey(el);
  });
  $("demo-melody-btn").addEventListener("click", () => {
    ["d", "g", "h", "k", "j", "g", "d", "f", "g", "h", "g", "d"].forEach((k, idx) => {
      setTimeout(() => { const el = keyMap.get(k); if (el) triggerKey(el); }, idx * 230);
    });
  });

  // 8. 梦核慢时光计时器
  let totalSec = 1500, remSec = 1500, timerId = null;
  const renderTimer = () => {
    $("timer-readout").textContent = `${pad(Math.floor(remSec / 60))}:${pad(remSec % 60)}`;
    $("timer-progress-bar").style.width = `${((remSec / totalSec) * 100).toFixed(1)}%`;
  };
  renderTimer();
  const stopTimer = () => { clearInterval(timerId); timerId = null; $("timer-start-btn").textContent = "▶ 开始计时"; };
  $("timer-start-btn").addEventListener("click", () => {
    if (timerId) return stopTimer();
    if (remSec <= 0) remSec = totalSec;
    $("timer-start-btn").textContent = "⏸ 暂停计时";
    timerId = setInterval(() => {
      remSec--; renderTimer();
      if (remSec <= 0) {
        stopTimer();
        for (let i = 0; i < 6; i++) setTimeout(() => spawnMeteor("时光到了 ✦"), i * 200);
        [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => setTimeout(() => playTone(f, 0.8, "bell"), i * 180));
      }
    }, 1000);
  });
  $("timer-reset-btn").addEventListener("click", () => { stopTimer(); remSec = totalSec; renderTimer(); });
  document.querySelectorAll(".preset-btn").forEach((b) => b.addEventListener("click", () => {
    stopTimer(); totalSec = Number(b.dataset.minutes) * 60; remSec = totalSec;
    $("timer-mode-label").textContent = b.dataset.label;
    document.querySelectorAll(".preset-btn").forEach((x) => x.classList.toggle("active", x === b));
    renderTimer();
  }));
})();
