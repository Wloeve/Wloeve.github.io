/* ==========================================================================
   WLOEVE // MIDNIGHT FM 88.6
   Interactive Canvas + Web Audio City Pop Synth + Dreamcore Toys
   ========================================================================== */

(() => {
  /* ------------------------------------------------------------------------
     1. 实时时钟 & 心情切换 & 彩蛋互动
     ------------------------------------------------------------------------ */
  const liveClock = document.getElementById("live-clock");
  function updateClock() {
    const now = new Date();
    const pad = (n) => String(n).padStart(2, "0");
    liveClock.textContent = `${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;
  }
  updateClock();
  setInterval(updateClock, 1000);

  const moods = [
    "正在接收午夜电波…",
    "在霓虹海边吹晚风 🌊",
    "循环播放 1984 磁带 📼",
    "云端发呆中 ☁️",
    "等待下一班高架电车 🚃",
    "星尘收集模式 ON ✦"
  ];
  let moodIdx = 0;
  const moodBtn = document.getElementById("mood-cycle-btn");
  const moodText = document.getElementById("mood-text");
  moodBtn.addEventListener("click", () => {
    moodIdx = (moodIdx + 1) % moods.length;
    moodText.textContent = moods[moodIdx];
  });

  // 头像戳一戳彩蛋
  const avatarBoop = document.getElementById("avatar-boop");
  const boopToast = document.getElementById("boop-toast");
  const boopLines = [
    "✦ 接收电波中!",
    "♪ 哔哔——频率同步成功!",
    "☁️ 今天也要做个好梦喔",
    "📼 磁带翻面到 Side B 啦",
    "🌟 掉落了一颗四角星!"
  ];
  let boopTimer = null;
  avatarBoop.addEventListener("click", (e) => {
    boopToast.textContent = boopLines[Math.floor(Math.random() * boopLines.length)];
    boopToast.classList.add("show");
    clearTimeout(boopTimer);
    boopTimer = setTimeout(() => boopToast.classList.remove("show"), 1600);
    spawnBurst(e.clientX, e.clientY, 12);
  });

  // 复制梦核暗号
  const copyFreqBtn = document.getElementById("copy-freq-btn");
  copyFreqBtn.addEventListener("click", async () => {
    const secret = "FM 88.6 // WLOEVE MIDNIGHT WAVE ✦";
    try {
      await navigator.clipboard.writeText(secret);
      copyFreqBtn.textContent = "✓ 已复制频率";
    } catch {
      copyFreqBtn.textContent = "✦ FM 88.6";
    }
    setTimeout(() => {
      copyFreqBtn.textContent = "✦ 暗号";
    }, 1800);
  });

  // 3D 全息居民证倾斜
  const residentCard = document.getElementById("resident-card");
  residentCard.addEventListener("mousemove", (e) => {
    const rect = residentCard.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width;
    const y = (e.clientY - rect.top) / rect.height;
    const rotateY = (x - 0.5) * 10;
    const rotateX = (0.5 - y) * 10;
    residentCard.style.transform = `perspective(900px) rotateX(${rotateX.toFixed(2)}deg) rotateY(${rotateY.toFixed(2)}deg)`;
    residentCard.style.setProperty("--mx", `${(x * 100).toFixed(1)}%`);
    residentCard.style.setProperty("--my", `${(y * 100).toFixed(1)}%`);
  });
  residentCard.addEventListener("mouseleave", () => {
    residentCard.style.transform = "perspective(900px) rotateX(0deg) rotateY(0deg)";
  });

  /* ------------------------------------------------------------------------
     2. 主题切换 & VHS 柔光滤镜
     ------------------------------------------------------------------------ */
  let currentTheme = "sunset";
  const themeButtons = document.querySelectorAll("[data-set-theme]");
  themeButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      currentTheme = btn.dataset.setTheme;
      document.documentElement.setAttribute("data-theme", currentTheme);
      themeButtons.forEach((b) => b.classList.toggle("active", b === btn));
    });
  });

  const vhsToggle = document.getElementById("vhs-toggle");
  const vhsOverlay = document.getElementById("vhs-overlay");
  vhsToggle.addEventListener("click", () => {
    const active = vhsOverlay.classList.toggle("active");
    vhsToggle.classList.toggle("active", active);
  });

  /* ------------------------------------------------------------------------
     3. 动态梦核天空 & 海湾电车 Canvas
     ------------------------------------------------------------------------ */
  const canvas = document.getElementById("sky-canvas");
  const ctx = canvas.getContext("2d");
  let W = 0;
  let H = 0;

  function resizeCanvas() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth;
    H = window.innerHeight;
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  resizeCanvas();
  window.addEventListener("resize", resizeCanvas);

  // 星星
  const stars = Array.from({ length: 75 }, () => ({
    x: Math.random(),
    y: Math.random() * 0.65,
    size: Math.random() * 2.2 + 0.8,
    phase: Math.random() * Math.PI * 2,
    speed: Math.random() * 0.025 + 0.01,
    fourPoint: Math.random() < 0.28
  }));

  // 平涂风格柔和云朵
  const clouds = Array.from({ length: 6 }, (_, i) => ({
    x: (i / 6) * 1.2 - 0.1,
    y: 0.14 + (i % 3) * 0.14,
    scale: 0.75 + Math.random() * 0.65,
    speed: 0.000045 + Math.random() * 0.00004
  }));

  // 高架海边电车
  const train = {
    x: -260,
    speed: 1.35,
    boostTimer: 0
  };

  // 流星 & 交互粒子 & 泡泡 & 潮汐光晕
  const meteors = [];
  const particles = [];
  const bubbles = [];
  let waveBoost = 0;
  let starBoost = 0;

  function spawnMeteor(label = "") {
    meteors.push({
      x: Math.random() * W * 0.85 + W * 0.1,
      y: Math.random() * H * 0.25 + 20,
      vx: -(5 + Math.random() * 4),
      vy: 2.2 + Math.random() * 2.2,
      life: 1,
      label
    });
  }

  function spawnBurst(x, y, count = 10) {
    const colors = ["#ff9fd2", "#7be8ff", "#ffe999", "#c8b2ff", "#ffffff"];
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + Math.random() * 0.3;
      const speed = 1.4 + Math.random() * 2.8;
      particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        size: 2 + Math.random() * 3.5,
        color: colors[i % colors.length],
        life: 1
      });
    }
  }

  function spawnBubbles(count = 16) {
    for (let i = 0; i < count; i++) {
      bubbles.push({
        x: Math.random() * W,
        y: H + Math.random() * 80,
        r: 6 + Math.random() * 14,
        vy: -(1.1 + Math.random() * 1.8),
        sway: Math.random() * Math.PI * 2,
        life: 1
      });
    }
  }

  // 鼠标星尘尾迹 & 点击天空放星芒
  let lastTrail = 0;
  window.addEventListener("mousemove", (e) => {
    const now = performance.now();
    if (now - lastTrail < 42) return;
    lastTrail = now;
    particles.push({
      x: e.clientX,
      y: e.clientY,
      vx: (Math.random() - 0.5) * 0.6,
      vy: -0.4 - Math.random() * 0.5,
      size: 2.2,
      color: Math.random() > 0.5 ? "#ffe6f5" : "#9cf0ff",
      life: 0.75
    });
  });

  window.addEventListener("click", (e) => {
    if (e.target.closest(".card, .top-bar")) return;
    spawnBurst(e.clientX, e.clientY, 14);
    if (Math.random() < 0.45) spawnMeteor();
  });

  // 顶部流星雨按钮
  document.getElementById("meteor-btn").addEventListener("click", () => {
    for (let i = 0; i < 9; i++) {
      setTimeout(() => spawnMeteor(), i * 160);
    }
  });

  // 频率收藏夹贴纸互动
  document.querySelectorAll(".sticker-tile").forEach((tile) => {
    tile.addEventListener("click", (e) => {
      const vibe = tile.dataset.vibe;
      spawnBurst(e.clientX, e.clientY, 10);
      if (vibe === "soda") spawnBubbles(22);
      if (vibe === "train") train.boostTimer = 180;
      if (vibe === "star") {
        starBoost = 1;
        for (let i = 0; i < 4; i++) setTimeout(() => spawnMeteor(), i * 180);
      }
      if (vibe === "wave") waveBoost = 1;
    });
  });

  function drawFourPointStar(x, y, r, alpha, color) {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x, y - r * 2.2);
    ctx.quadraticCurveTo(x, y, x + r * 2.2, y);
    ctx.quadraticCurveTo(x, y, x, y + r * 2.2);
    ctx.quadraticCurveTo(x, y, x - r * 2.2, y);
    ctx.quadraticCurveTo(x, y, x, y - r * 2.2);
    ctx.fill();
    ctx.restore();
  }

  function drawCloud(cx, cy, s) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(s, s);
    ctx.fillStyle =
      currentTheme === "midnight"
        ? "rgba(116, 130, 224, 0.16)"
        : currentTheme === "pastel"
          ? "rgba(255, 255, 255, 0.48)"
          : "rgba(255, 206, 226, 0.22)";
    ctx.beginPath();
    ctx.roundRect(-70, 0, 140, 26, 13);
    ctx.arc(-32, 0, 24, 0, Math.PI * 2);
    ctx.arc(6, -8, 30, 0, Math.PI * 2);
    ctx.arc(40, 2, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  let tick = 0;
  function animateSky() {
    tick += 1;
    ctx.clearRect(0, 0, W, H);

    const horizonY = H * 0.78;

    // 1. 远景复古夕阳 / 满月
    const orbX = W * 0.78;
    const orbY = horizonY - 76;
    const orbR = Math.min(W, H) * 0.11;
    const orbGrad = ctx.createLinearGradient(orbX, orbY - orbR, orbX, orbY + orbR);
    if (currentTheme === "midnight") {
      orbGrad.addColorStop(0, "rgba(235, 248, 255, 0.85)");
      orbGrad.addColorStop(1, "rgba(130, 168, 255, 0.3)");
    } else if (currentTheme === "pastel") {
      orbGrad.addColorStop(0, "rgba(255, 252, 232, 0.9)");
      orbGrad.addColorStop(1, "rgba(255, 186, 218, 0.45)");
    } else {
      orbGrad.addColorStop(0, "rgba(255, 243, 188, 0.92)");
      orbGrad.addColorStop(0.55, "rgba(255, 148, 198, 0.82)");
      orbGrad.addColorStop(1, "rgba(182, 118, 255, 0.35)");
    }
    ctx.save();
    ctx.fillStyle = orbGrad;
    ctx.beginPath();
    ctx.arc(orbX, orbY, orbR, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // 2. 闪烁星群
    if (starBoost > 0) starBoost = Math.max(0, starBoost - 0.008);
    for (const s of stars) {
      s.phase += s.speed;
      const baseAlpha = currentTheme === "pastel" ? 0.35 : 0.78;
      const alpha = Math.min(1, baseAlpha * (0.45 + 0.55 * Math.sin(s.phase)) + starBoost * 0.4);
      const sx = s.x * W;
      const sy = s.y * H;
      if (s.fourPoint) {
        drawFourPointStar(sx, sy, s.size * (1 + starBoost * 0.6), alpha, "#fff9ec");
      } else {
        ctx.fillStyle = `rgba(255, 245, 255, ${alpha.toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(sx, sy, s.size, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // 3. 漂浮云朵
    for (const c of clouds) {
      c.x += c.speed;
      if (c.x > 1.18) c.x = -0.18;
      drawCloud(c.x * W, c.y * H, c.scale);
    }

    // 4. 远方城市天际线剪影
    ctx.save();
    ctx.fillStyle = currentTheme === "pastel" ? "rgba(62, 54, 118, 0.38)" : "rgba(20, 12, 46, 0.62)";
    const bWidths = [42, 28, 56, 36, 48, 30, 62, 40, 34, 52, 44, 32];
    const bHeights = [54, 88, 66, 110, 74, 48, 96, 62, 82, 58, 102, 46];
    let bx = 0;
    let idx = 0;
    while (bx < W) {
      const bw = bWidths[idx % bWidths.length];
      const bh = bHeights[idx % bHeights.length];
      ctx.fillRect(bx, horizonY - bh, bw - 2, bh);
      // 微光小窗
      ctx.fillStyle = "rgba(255, 224, 178, 0.32)";
      for (let wy = horizonY - bh + 10; wy < horizonY - 12; wy += 14) {
        if ((idx + wy) % 3 !== 0) {
          ctx.fillRect(bx + 6, wy, 5, 6);
          if (bw > 38) ctx.fillRect(bx + 18, wy, 5, 6);
        }
      }
      ctx.fillStyle = currentTheme === "pastel" ? "rgba(62, 54, 118, 0.38)" : "rgba(20, 12, 46, 0.62)";
      bx += bw;
      idx++;
    }
    ctx.restore();

    // 5. 高架桥 & 驶过的海边电车
    const railY = horizonY - 18;
    ctx.fillStyle = "rgba(18, 10, 42, 0.72)";
    ctx.fillRect(0, railY, W, 5);
    for (let px = 40; px < W; px += 120) {
      ctx.fillRect(px, railY + 5, 6, 14);
    }

    const currentSpeed = train.boostTimer > 0 ? 4.8 : train.speed;
    if (train.boostTimer > 0) train.boostTimer -= 1;
    train.x += currentSpeed;
    if (train.x > W + 120) train.x = -260;

    // 绘制 3 节发光电车车厢
    for (let car = 0; car < 3; car++) {
      const cx = train.x + car * 74;
      ctx.fillStyle = "#281b52";
      ctx.beginPath();
      ctx.roundRect(cx, railY - 17, 68, 16, 4);
      ctx.fill();
      // 温暖车窗
      ctx.fillStyle = "#ffe6a7";
      for (let w = 0; w < 4; w++) {
        ctx.fillRect(cx + 7 + w * 14, railY - 13, 10, 7);
      }
    }

    // 6. 波光粼粼的海面倒影
    const seaGrad = ctx.createLinearGradient(0, horizonY, 0, H);
    if (currentTheme === "midnight") {
      seaGrad.addColorStop(0, "rgba(38, 44, 108, 0.72)");
      seaGrad.addColorStop(1, "rgba(10, 12, 34, 0.92)");
    } else if (currentTheme === "pastel") {
      seaGrad.addColorStop(0, "rgba(148, 164, 240, 0.56)");
      seaGrad.addColorStop(1, "rgba(86, 78, 152, 0.76)");
    } else {
      seaGrad.addColorStop(0, "rgba(182, 86, 148, 0.62)");
      seaGrad.addColorStop(1, "rgba(22, 14, 52, 0.92)");
    }
    ctx.fillStyle = seaGrad;
    ctx.fillRect(0, horizonY, W, H - horizonY);

    if (waveBoost > 0) waveBoost = Math.max(0, waveBoost - 0.012);
    const shimmerCount = 24;
    for (let i = 0; i < shimmerCount; i++) {
      const ry = horizonY + 8 + (i / shimmerCount) * (H - horizonY - 14);
      const waveOffset = Math.sin(tick * 0.03 + i * 0.7) * (16 + waveBoost * 24);
      const rw = Math.max(20, orbR * 1.4 - i * 3.5 + waveBoost * 40);
      ctx.fillStyle = `rgba(255, 224, 210, ${(0.22 + waveBoost * 0.25 - i * 0.006).toFixed(3)})`;
      ctx.fillRect(orbX - rw / 2 + waveOffset, ry, rw, 2.5);
    }

    // 7. 流星 & 星愿文字
    for (let i = meteors.length - 1; i >= 0; i--) {
      const m = meteors[i];
      m.x += m.vx;
      m.y += m.vy;
      m.life -= 0.012;
      if (m.life <= 0) {
        meteors.splice(i, 1);
        continue;
      }
      const grad = ctx.createLinearGradient(m.x, m.y, m.x - m.vx * 12, m.y - m.vy * 12);
      grad.addColorStop(0, `rgba(255, 250, 220, ${m.life})`);
      grad.addColorStop(1, "rgba(255, 142, 199, 0)");
      ctx.strokeStyle = grad;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(m.x, m.y);
      ctx.lineTo(m.x - m.vx * 12, m.y - m.vy * 12);
      ctx.stroke();

      drawFourPointStar(m.x, m.y, 2.8, m.life, "#fffbe8");

      if (m.label) {
        ctx.save();
        ctx.globalAlpha = m.life;
        ctx.font = '700 12px "Zen Maru Gothic", "Noto Sans SC", sans-serif';
        ctx.fillStyle = "#fff6fb";
        ctx.fillText(`✦ ${m.label}`, m.x + 12, m.y - 6);
        ctx.restore();
      }
    }

    // 8. 碳酸泡泡
    for (let i = bubbles.length - 1; i >= 0; i--) {
      const b = bubbles[i];
      b.y += b.vy;
      b.sway += 0.05;
      b.x += Math.sin(b.sway) * 0.6;
      if (b.y < -30) {
        bubbles.splice(i, 1);
        continue;
      }
      ctx.save();
      ctx.strokeStyle = "rgba(180, 245, 255, 0.55)";
      ctx.fillStyle = "rgba(255, 190, 230, 0.14)";
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // 9. 星尘交互粒子
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.life -= 0.024;
      if (p.life <= 0) {
        particles.splice(i, 1);
        continue;
      }
      drawFourPointStar(p.x, p.y, p.size * p.life, p.life, p.color);
    }

    requestAnimationFrame(animateSky);
  }
  animateSky();

  /* ------------------------------------------------------------------------
     4. Web Audio API 实时 City Pop / Dream Pop 磁带合成器
     ------------------------------------------------------------------------ */
  const tracks = [
    {
      num: "TRK 01",
      title: "霓虹湾的晚风 (1984)",
      mood: "Fender Rhodes · 92 BPM · Sunset",
      bpm: 92,
      // City Pop 经典 IVmaj7 -> III7 -> VIm7 -> I7
      chords: [
        [261.63, 329.63, 392.0, 493.88], // Cmaj7
        [246.94, 311.13, 369.99, 440.0], // B7
        [220.0, 261.63, 329.63, 392.0],  // Am7
        [196.0, 246.94, 293.66, 349.23]  // G7
      ],
      arp: [523.25, 659.25, 783.99, 987.77, 880.0, 783.99, 659.25, 587.33]
    },
    {
      num: "TRK 02",
      title: "碳酸星海 (Dreamcore)",
      mood: "Dream Pad · 84 BPM · Ethereal",
      bpm: 84,
      chords: [
        [293.66, 349.23, 440.0, 523.25], // Dm7
        [196.0, 246.94, 293.66, 392.0],  // G6
        [261.63, 329.63, 392.0, 493.88], // Cmaj7
        [220.0, 261.63, 329.63, 440.0]   // Am
      ],
      arp: [587.33, 698.46, 880.0, 783.99, 659.25, 783.99, 987.77, 880.0]
    },
    {
      num: "TRK 03",
      title: "午夜末班电车",
      mood: "Lo-Fi Keys · 98 BPM · Midnight",
      bpm: 98,
      chords: [
        [174.61, 220.0, 261.63, 329.63], // Fmaj7
        [196.0, 246.94, 293.66, 349.23], // G7
        [164.81, 196.0, 246.94, 293.66], // Em7
        [220.0, 261.63, 329.63, 392.0]   // Am7
      ],
      arp: [659.25, 587.33, 523.25, 659.25, 783.99, 659.25, 587.33, 523.25]
    }
  ];

  let currentTrack = 0;
  let audioCtx = null;
  let isPlaying = false;
  let isRainOn = false;
  let stepTimer = null;
  let stepCount = 0;
  let rainNode = null;
  let rainGain = null;

  const cassetteShell = document.getElementById("cassette-shell");
  const trackNumEl = document.getElementById("track-num");
  const trackTitleEl = document.getElementById("track-title");
  const trackMoodEl = document.getElementById("track-mood");
  const synthStatusEl = document.getElementById("synth-status");
  const playToggleBtn = document.getElementById("play-toggle-btn");
  const rainToggleBtn = document.getElementById("rain-toggle-btn");

  function renderTrackMeta() {
    const t = tracks[currentTrack];
    trackNumEl.textContent = t.num;
    trackTitleEl.textContent = t.title;
    trackMoodEl.textContent = t.mood;
  }
  renderTrackMeta();

  function ensureAudio() {
    if (!audioCtx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      audioCtx = new Ctx();
    }
    if (audioCtx.state === "suspended") {
      audioCtx.resume();
    }
  }

  function playChord(freqs, duration) {
    if (!audioCtx) return;
    const now = audioCtx.currentTime;
    const master = audioCtx.createGain();
    const filter = audioCtx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(1400, now);
    filter.frequency.exponentialRampToValueAtTime(620, now + duration);

    master.gain.setValueAtTime(0.001, now);
    master.gain.linearRampToValueAtTime(0.085, now + 0.08);
    master.gain.exponentialRampToValueAtTime(0.001, now + duration);

    filter.connect(master);
    master.connect(audioCtx.destination);

    freqs.forEach((f) => {
      const osc = audioCtx.createOscillator();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(f, now);
      osc.connect(filter);
      osc.start(now);
      osc.stop(now + duration + 0.05);
    });
  }

  function playBell(freq, duration) {
    if (!audioCtx) return;
    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.045, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + duration);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.05);
  }

  function startSynth() {
    ensureAudio();
    stopSynth(false);
    isPlaying = true;
    cassetteShell.classList.add("playing");
    playToggleBtn.textContent = "⏸ 暂停电台";
    synthStatusEl.textContent = "PLAYING ●";

    const t = tracks[currentTrack];
    const stepMs = (60 / t.bpm / 2) * 1000;

    function runStep() {
      const chordIndex = Math.floor(stepCount / 8) % t.chords.length;
      if (stepCount % 8 === 0) {
        playChord(t.chords[chordIndex], (stepMs * 7.8) / 1000);
      }
      if (stepCount % 2 === 0 && Math.random() < 0.78) {
        const note = t.arp[stepCount % t.arp.length];
        playBell(note, (stepMs * 2.2) / 1000);
      }
      stepCount++;
    }

    runStep();
    stepTimer = setInterval(runStep, stepMs);
  }

  function stopSynth(updateUI = true) {
    clearInterval(stepTimer);
    stepTimer = null;
    isPlaying = false;
    if (updateUI) {
      cassetteShell.classList.remove("playing");
      playToggleBtn.textContent = "▶ 播放电台";
      synthStatusEl.textContent = "STANDBY";
    }
  }

  playToggleBtn.addEventListener("click", () => {
    if (isPlaying) stopSynth();
    else startSynth();
  });

  document.getElementById("prev-track-btn").addEventListener("click", () => {
    currentTrack = (currentTrack - 1 + tracks.length) % tracks.length;
    stepCount = 0;
    renderTrackMeta();
    if (isPlaying) startSynth();
  });

  document.getElementById("next-track-btn").addEventListener("click", () => {
    currentTrack = (currentTrack + 1) % tracks.length;
    stepCount = 0;
    renderTrackMeta();
    if (isPlaying) startSynth();
  });

  // 柔和细雨 / 黑胶底噪
  rainToggleBtn.addEventListener("click", () => {
    ensureAudio();
    if (!isRainOn) {
      const bufferSize = audioCtx.sampleRate * 2;
      const noiseBuffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
      const data = noiseBuffer.getChannelData(0);
      let lastOut = 0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        data[i] = (lastOut + 0.02 * white) / 1.02;
        lastOut = data[i];
        data[i] *= 1.8;
      }
      rainNode = audioCtx.createBufferSource();
      rainNode.buffer = noiseBuffer;
      rainNode.loop = true;

      const filter = audioCtx.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.value = 900;

      rainGain = audioCtx.createGain();
      rainGain.gain.value = 0.045;

      rainNode.connect(filter);
      filter.connect(rainGain);
      rainGain.connect(audioCtx.destination);
      rainNode.start();
      isRainOn = true;
      rainToggleBtn.classList.add("active");
    } else {
      if (rainNode) {
        rainNode.stop();
        rainNode.disconnect();
        rainNode = null;
      }
      isRainOn = false;
      rainToggleBtn.classList.remove("active");
    }
  });

  // 磁带频谱可视化小窗
  const vizCanvas = document.getElementById("visualizer-canvas");
  const vizCtx = vizCanvas.getContext("2d");
  const bars = Array.from({ length: 12 }, () => 4);

  function animateViz() {
    vizCtx.clearRect(0, 0, vizCanvas.width, vizCanvas.height);
    const bw = 6;
    const gap = 4;
    for (let i = 0; i < bars.length; i++) {
      const target = isPlaying
        ? 6 + Math.abs(Math.sin(tick * 0.09 + i * 0.7)) * 26
        : 4 + Math.sin(tick * 0.04 + i) * 2;
      bars[i] += (target - bars[i]) * 0.2;
      const h = Math.max(3, bars[i]);
      const grad = vizCtx.createLinearGradient(0, 36 - h, 0, 36);
      grad.addColorStop(0, "#7be8ff");
      grad.addColorStop(1, "#ff8ec7");
      vizCtx.fillStyle = grad;
      vizCtx.fillRect(i * (bw + gap) + 2, 36 - h, bw, h);
    }
    requestAnimationFrame(animateViz);
  }
  animateViz();

  /* ------------------------------------------------------------------------
     5. 梦核电波扭蛋机 (本地保存收集图鉴)
     ------------------------------------------------------------------------ */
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
    { id: 10, rarity: "SSR", emoji: "🎡", name: "云端发光摩天轮", quote: "隐藏款解锁！此刻的你正处在最梦幻的波段上。" }
  ];

  const GACHA_KEY = "wloeve_gacha_collected_v1";
  let collectedIds = new Set(JSON.parse(localStorage.getItem(GACHA_KEY) || "[]"));

  const gachaCountEl = document.getElementById("gacha-count");
  const gachaCapsule = document.getElementById("gacha-capsule");
  const gachaEmoji = document.getElementById("gacha-emoji");
  const gachaRarity = document.getElementById("gacha-rarity");
  const gachaName = document.getElementById("gacha-name");
  const gachaQuote = document.getElementById("gacha-quote");

  function updateGachaCount() {
    gachaCountEl.textContent = `图鉴 ${collectedIds.size} / ${gachaPool.length}`;
  }
  updateGachaCount();

  document.getElementById("gacha-btn").addEventListener("click", (e) => {
    gachaCapsule.classList.remove("shaking");
    void gachaCapsule.offsetWidth;
    gachaCapsule.classList.add("shaking");

    const item = gachaPool[Math.floor(Math.random() * gachaPool.length)];
    collectedIds.add(item.id);
    localStorage.setItem(GACHA_KEY, JSON.stringify([...collectedIds]));
    updateGachaCount();

    setTimeout(() => {
      gachaEmoji.textContent = item.emoji;
      gachaRarity.textContent = item.rarity;
      gachaRarity.classList.toggle("ssr", item.rarity === "SSR");
      gachaName.textContent = item.name;
      gachaQuote.textContent = item.quote;
      spawnBurst(e.clientX, e.clientY, item.rarity === "SSR" ? 22 : 10);
      if (item.rarity === "SSR") {
        spawnMeteor(item.name);
      }
    }, 220);
  });

  /* ------------------------------------------------------------------------
     6. 星愿漂流瓶 (放飞成流星 + 本地留存)
     ------------------------------------------------------------------------ */
  const WISH_KEY = "wloeve_star_wishes_v1";
  const defaultWishes = ["今晚的晚风好温柔", "想要一直听 City Pop", "去海边坐一次末班电车"];
  let wishes = JSON.parse(localStorage.getItem(WISH_KEY) || "null") || defaultWishes;

  const wishForm = document.getElementById("wish-form");
  const wishInput = document.getElementById("wish-input");
  const wishLog = document.getElementById("wish-log");
  const wishCounter = document.getElementById("wish-counter");

  function renderWishes() {
    wishLog.innerHTML = "";
    wishes.slice(0, 12).forEach((text) => {
      const span = document.createElement("span");
      span.className = "wish-pill";
      span.textContent = `✦ ${text}`;
      wishLog.appendChild(span);
    });
    wishCounter.textContent = `已放飞 ${wishes.length} 颗`;
  }
  renderWishes();

  wishForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const val = wishInput.value.trim();
    if (!val) return;
    wishes.unshift(val);
    if (wishes.length > 30) wishes = wishes.slice(0, 30);
    localStorage.setItem(WISH_KEY, JSON.stringify(wishes));
    wishInput.value = "";
    renderWishes();
    spawnMeteor(val);
  });
})();
