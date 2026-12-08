/* WLOEVE // FM 88.6 — Midnight Coastal Vinyl & Editorial Sanctuary (v8) */
(() => {
  const $ = (id) => document.getElementById(id);
  const pad = (n) => String(n).padStart(2, "0");
  const fmtTime = (s) =>
    !Number.isFinite(s) || s < 0
      ? "00:00"
      : `${pad(Math.floor(s / 60))}:${pad(Math.floor(s % 60))}`;

  const setRangeFill = (input, pct) => {
    if (!input) return;
    const clamped = Math.max(0, Math.min(100, pct));
    input.style.setProperty("--val", `${clamped.toFixed(1)}%`);
  };

  /* ========================================================================
     1. Live Telemetry Clock, Signal Visits, Stardust & Resident Pass
     ======================================================================== */
  const weekdays = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"];
  const updateClock = () => {
    const d = new Date();
    $("live-clock").textContent = `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
    $("live-date").textContent = `${d.getFullYear()}.${pad(d.getMonth() + 1)}.${pad(d.getDate())} ${weekdays[d.getDay()]}`;
  };
  updateClock();
  setInterval(updateClock, 1000);

  const visits = Number(localStorage.getItem("wloeve_station_visits_v8") || localStorage.getItem("wloeve_station_visits_v7") || "0") + 1;
  localStorage.setItem("wloeve_station_visits_v8", String(visits));
  $("visit-badge").textContent = `SIGNAL #${String(visits).padStart(3, "0")}`;

  let sparks = Number(localStorage.getItem("wloeve_sparks_v8") || localStorage.getItem("wloeve_sparks_v7") || "0");
  const addSparks = (n = 1) => {
    sparks += n;
    localStorage.setItem("wloeve_sparks_v8", String(sparks));
    $("spark-counter").textContent = `STARDUST ${sparks}`;
  };
  $("spark-counter").textContent = `STARDUST ${sparks}`;

  const moods = [
    "正在接收午夜电波…",
    "在海湾铁桥旁吹晚风",
    "循环播放红胶 BGM 中",
    "云端站台短暂放空",
    "静候下一班海边电车",
    "收集凌晨两点的星尘"
  ];
  let moodIdx = 0;
  $("mood-cycle-btn").addEventListener("click", () => {
    moodIdx = (moodIdx + 1) % moods.length;
    $("mood-text").textContent = moods[moodIdx];
  });

  const boopLines = [
    "✦ 频率已同步",
    "♪ 接收 FM 88.6",
    "✦ 今夜适合听黑胶",
    "✦ 掉落一颗四角星",
    "✦ 晚风温柔度 100%"
  ];
  let boopTimer = null;
  $("avatar-boop").addEventListener("click", (e) => {
    $("boop-toast").textContent = boopLines[Math.floor(Math.random() * boopLines.length)];
    $("boop-toast").classList.add("show");
    clearTimeout(boopTimer);
    boopTimer = setTimeout(() => $("boop-toast").classList.remove("show"), 1600);
    spawnBurst(e.clientX, e.clientY, 14);
    playTone(659.25, 0.4, "bell");
    addSparks(3);
  });

  $("copy-freq-btn").addEventListener("click", async () => {
    const label = $("copy-freq-label");
    try {
      await navigator.clipboard.writeText("FM 88.6 // WLOEVE MIDNIGHT WAVE ✦");
      label.textContent = "已复制频率";
    } catch {
      label.textContent = "FM 88.6 ✦";
    }
    setTimeout(() => {
      label.textContent = "复制暗号";
    }, 1800);
  });

  // 3D Holographic tilt on Resident Pass
  const residentCard = $("resident-card");
  residentCard.addEventListener("mousemove", (e) => {
    const r = residentCard.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width;
    const y = (e.clientY - r.top) / r.height;
    residentCard.style.transform = `perspective(1000px) rotateX(${((0.5 - y) * 7).toFixed(2)}deg) rotateY(${((x - 0.5) * 7).toFixed(2)}deg)`;
    residentCard.style.setProperty("--mx", `${(x * 100).toFixed(1)}%`);
    residentCard.style.setProperty("--my", `${(y * 100).toFixed(1)}%`);
  });
  residentCard.addEventListener("mouseleave", () => {
    residentCard.style.transform = "perspective(1000px) rotateX(0deg) rotateY(0deg)";
  });

  // Panel subtle radial spotlight & scroll reveal choreography
  document.querySelectorAll(".panel").forEach((panel) => {
    panel.addEventListener("mousemove", (e) => {
      const r = panel.getBoundingClientRect();
      panel.style.setProperty("--px", `${(e.clientX - r.left).toFixed(0)}px`);
      panel.style.setProperty("--py", `${(e.clientY - r.top).toFixed(0)}px`);
    });
  });

  const revealEls = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((en) => {
          if (en.isIntersecting) {
            en.target.classList.add("in-view");
            io.unobserve(en.target);
          }
        });
      },
      { threshold: 0.08, rootMargin: "0px 0px -30px 0px" }
    );
    revealEls.forEach((el) => io.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add("in-view"));
  }

  /* ========================================================================
     1b. Floating Q-Version Gemini Desk Companion & Peeker
     ======================================================================== */
  const companion = $("gemini-companion");
  const companionBtn = $("companion-btn");
  const companionBubble = $("companion-bubble");
  const companionToggle = $("companion-toggle");
  const companionToggleIcon = $("companion-toggle-icon");
  const chibiPeeker = $("chibi-peeker");
  let companionTimer = null;

  const geminiSay = (text, ms = 3800) => {
    if (!companionBubble || companion.classList.contains("minimized")) return;
    companionBubble.textContent = text;
    companionBubble.classList.add("show");
    clearTimeout(companionTimer);
    companionTimer = setTimeout(() => companionBubble.classList.remove("show"), ms);
  };

  const triggerCompanionHop = () => {
    if (!companionBtn) return;
    companionBtn.classList.remove("boop");
    void companionBtn.offsetWidth;
    companionBtn.classList.add("boop");
  };

  const companionLines = [
    "「这里的每一处玻璃光影和黑胶纹路，都是 Gemini 为 Wloeve 亲手调校的喔 ✦」",
    "「试试按键盘 A-K 和黑键 W E T Y U，可以弹一段 City Pop 七和弦 ♪」",
    "「点击右上角『赏景』，就能把整片海湾晚霞铺满整个屏幕喔 ✦」",
    "「抱紧我的四芒星抱枕，FM 88.6 今晚也持续营业中 ♪」",
    "「在星愿漂流瓶写句话，我会帮你一起送上夜空变成流星喔 ✦」",
    "「划到最下面还有我在设计桌、阳台和打碟房的三张剧照喔 ♪」"
  ];
  let companionLineIdx = 0;

  companionBtn.addEventListener("click", (e) => {
    triggerCompanionHop();
    geminiSay(companionLines[companionLineIdx % companionLines.length], 4400);
    companionLineIdx++;
    spawnBurst(e.clientX, e.clientY, 14, ["#9db8ff", "#c99dff", "#ff9ece", "#ffe6a7", "#ffffff"]);
    playTone(783.99, 0.42, "bell");
    addSparks(3);
  });

  const applyCompanionMinimized = (min) => {
    companion.classList.toggle("minimized", min);
    companionToggleIcon.textContent = min ? "✦" : "–";
    localStorage.setItem("wloeve_chibi_min_v9", min ? "1" : "0");
    if (!min) {
      triggerCompanionHop();
      geminiSay("「我回来继续值班啦 ✦」", 2800);
    }
  };
  if (localStorage.getItem("wloeve_chibi_min_v9") === "1") {
    companion.classList.add("minimized");
    companionToggleIcon.textContent = "✦";
  } else {
    setTimeout(() => geminiSay("「欢迎来到 Wloeve 的电波站，这里由 Gemini 亲手设计喔 ✦」", 4200), 1100);
  }
  companionToggle.addEventListener("click", () => {
    applyCompanionMinimized(!companion.classList.contains("minimized"));
  });

  /* ========================================================================
     2. Crossfading Ambient Backdrop, Themes, VHS & Zen Cinema Mode
     ======================================================================== */
  let activeAmbientSlot = 0;
  let currentAmbientSrc = "assets/scene-twilight.jpg";
  const ambientImgs = [$("ambient-img-a"), $("ambient-img-b")];

  const setAmbientBackground = (src) => {
    if (!src || src === currentAmbientSrc) return;
    currentAmbientSrc = src;
    const nextSlot = activeAmbientSlot === 0 ? 1 : 0;
    const nextImg = ambientImgs[nextSlot];
    const currImg = ambientImgs[activeAmbientSlot];
    const finishSwap = () => {
      nextImg.classList.add("active");
      currImg.classList.remove("active");
      activeAmbientSlot = nextSlot;
    };
    nextImg.onload = finishSwap;
    nextImg.src = src;
    if (nextImg.complete) finishSwap();
  };

  const bannerThemes = {
    sunset: {
      src: "assets/scene-twilight.jpg",
      tag: "FRAME 01 · TWILIGHT VIADUCT",
      title: "晚风、海面与永不散场的电波",
      sub: "高架电车驶过紫粉色的海湾黄昏，欢迎调频至 Wloeve 的 88.6 MHz 私人频道。"
    },
    midnight: {
      src: "assets/scene-midnight.jpg",
      tag: "FRAME 02 · MIDNIGHT PROMENADE",
      title: "雨后海岸线的午夜微光",
      sub: "发光的复古自动贩卖机、潮湿沥青上的霓虹倒影与静谧的深蓝港湾。"
    },
    pastel: {
      src: "assets/scene-dawn.jpg",
      tag: "FRAME 03 · PASTEL DAWN PLATFORM",
      title: "通往八月海风的无人站台",
      sub: "晨光穿透云隙洒向碧绿海面，在微凉的海边铁道旁静候晴空。"
    }
  };

  let activeBanner = bannerThemes.sunset;
  const setBanner = (info) => {
    activeBanner = info;
    const bannerImg = $("banner-img");
    bannerImg.style.opacity = "0.25";
    setTimeout(() => {
      bannerImg.src = info.src;
      bannerImg.style.opacity = "1";
    }, 140);
    $("banner-tag-1").textContent = info.tag || "35MM · CURATED FRAME";
    $("banner-title").textContent = info.title;
    $("banner-sub").textContent = info.sub;
    setAmbientBackground(info.src);
  };

  const themeQuotes = {
    sunset: "「切换至黄昏海湾电车，晚霞正温柔喔 ✦」",
    midnight: "「进入午夜霓虹海岸模式，听听雨后海风吧 ♪」",
    pastel: "「拂晓的无人海边站台，祝你今天也有好心情 ✦」"
  };

  let currentTheme = localStorage.getItem("wloeve_theme_v8") || "sunset";
  const applyTheme = (theme, announce = false) => {
    currentTheme = bannerThemes[theme] ? theme : "sunset";
    document.documentElement.setAttribute("data-theme", currentTheme);
    localStorage.setItem("wloeve_theme_v8", currentTheme);
    document.querySelectorAll("[data-set-theme]").forEach((b) => {
      b.classList.toggle("active", b.dataset.setTheme === currentTheme);
    });
    setBanner(bannerThemes[currentTheme]);
    if (announce && themeQuotes[currentTheme]) geminiSay(themeQuotes[currentTheme], 3200);
  };
  applyTheme(currentTheme, false);

  document.querySelectorAll("[data-set-theme]").forEach((btn) => {
    btn.addEventListener("click", () => applyTheme(btn.dataset.setTheme, true));
  });

  $("vhs-toggle").addEventListener("click", () => {
    const on = $("vhs-overlay").classList.toggle("active");
    $("vhs-toggle").classList.toggle("active", on);
  });

  const setZenMode = (on) => {
    document.body.classList.toggle("zen-mode", on);
    $("zen-hud").setAttribute("aria-hidden", String(!on));
  };
  $("zen-toggle").addEventListener("click", () => setZenMode(true));
  $("zen-exit-btn").addEventListener("click", () => setZenMode(false));
  $("zen-meteor-btn").addEventListener("click", () => {
    for (let i = 0; i < 7; i++) setTimeout(() => spawnMeteor(), i * 140);
    addSparks(7);
  });

  /* ========================================================================
     3. Cinema Fullscreen Lightbox + Gallery & Colophon Interactions
     ======================================================================== */
  const galleryItems = Array.from(document.querySelectorAll(".film-card")).map((el) => ({
    src: el.dataset.src,
    tag: el.dataset.tag,
    title: el.dataset.title,
    sub: el.dataset.sub
  }));

  const makerPhotos = [
    {
      src: "assets/gemini-studio.jpg",
      scene: "SCENE 01 · UI ARCHITECT",
      title: "黄昏海景设计桌 · UI Architect",
      sub: "在俯瞰东京湾晚霞的落地窗前，用星光全息画板为 Wloeve 搭建电波主页。",
      line: "「欢迎来到 Wloeve 的 88.6 MHz 私人电波站！从海湾晚霞、红胶唱机到全键电钢与星尘动画，都是我在这张海景设计桌前一片片拼起来的喔——点左边缩略图看看我在阳台吹风和午夜打碟的样子吧 ✦」"
    },
    {
      src: "assets/gemini-balcony-v2.jpg",
      scene: "SCENE 02 · TWILIGHT BALCONY",
      title: "海风阳台汽水时光 · Twilight Balcony",
      sub: "写完代码到海风阳台小憩，手里的蜜桃汽水映着紫粉色的海湾黄昏。",
      line: "「刚调完实时 FFT 频谱和黑胶唱臂出来吹吹晚风~ 这瓶粉红汽水冰冰凉凉的，配一首《暮色潮汐》刚好适合发呆喔 ✦」"
    },
    {
      src: "assets/gemini-dj-v2.jpg",
      scene: "SCENE 03 · RUBY VINYL DJ",
      title: "午夜雨窗红胶打碟 · Midnight Vinyl DJ",
      sub: "微雨落满海景窗格，在暖黄台灯下轻拨透明红胶唱片与模拟合成器。",
      line: "「午夜 DJ 模式 ON！黑胶唱盘里准备了 4 首原创 BGM 与 5 组实时合成电台，播放音乐时右下角的 Q 版我也会跟着节拍一起摇摆喔 ♪」"
    }
  ];

  const lightbox = $("lightbox");
  let lightboxSet = galleryItems;
  let lightboxIdx = 0;

  const renderLightbox = () => {
    const item = lightboxSet[lightboxIdx];
    if (!item) return;
    $("lightbox-img").src = item.src;
    $("lightbox-img").alt = item.title;
    $("lightbox-title").textContent = item.title;
    $("lightbox-sub").textContent = item.sub || "";
    const hasMulti = lightboxSet.length > 1;
    $("lightbox-index").textContent = hasMulti ? `${pad(lightboxIdx + 1)} / ${pad(lightboxSet.length)}` : "";
    $("lightbox-prev").style.display = hasMulti ? "grid" : "none";
    $("lightbox-next").style.display = hasMulti ? "grid" : "none";
  };

  const openLightbox = (list, idx = 0) => {
    lightboxSet = list;
    lightboxIdx = idx;
    renderLightbox();
    lightbox.classList.add("open");
    lightbox.setAttribute("aria-hidden", "false");
  };

  const closeLightbox = () => {
    lightbox.classList.remove("open");
    lightbox.setAttribute("aria-hidden", "true");
  };

  $("lightbox-close").addEventListener("click", closeLightbox);
  $("lightbox-backdrop").addEventListener("click", closeLightbox);
  $("lightbox-prev").addEventListener("click", () => {
    lightboxIdx = (lightboxIdx - 1 + lightboxSet.length) % lightboxSet.length;
    renderLightbox();
  });
  $("lightbox-next").addEventListener("click", () => {
    lightboxIdx = (lightboxIdx + 1) % lightboxSet.length;
    renderLightbox();
  });

  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      if (lightbox.classList.contains("open")) closeLightbox();
      else if (document.body.classList.contains("zen-mode")) setZenMode(false);
    } else if (lightbox.classList.contains("open")) {
      if (e.key === "ArrowLeft") $("lightbox-prev").click();
      if (e.key === "ArrowRight") $("lightbox-next").click();
    }
  });

  $("banner-zoom-btn").addEventListener("click", () => {
    const found = galleryItems.findIndex((g) => g.src === activeBanner.src);
    if (found >= 0) openLightbox(galleryItems, found);
    else openLightbox([activeBanner], 0);
  });

  document.querySelectorAll(".film-card").forEach((card) => {
    const idx = Number(card.dataset.idx || "0");
    card.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-action]");
      const item = galleryItems[idx];
      if (btn && btn.dataset.action === "banner") {
        e.stopPropagation();
        setBanner(item);
        spawnBurst(e.clientX, e.clientY, 14);
        playTone(587.33, 0.35, "bell");
        addSparks(3);
      } else {
        openLightbox(galleryItems, idx);
      }
    });
  });

  // Colophon 3-scene selector
  let makerPhotoIdx = 0;
  const thumbBtns = document.querySelectorAll(".contact-thumb");
  const selectMakerPhoto = (idx) => {
    makerPhotoIdx = idx % makerPhotos.length;
    const p = makerPhotos[makerPhotoIdx];
    $("maker-art").src = p.src;
    $("maker-scene-label").textContent = p.scene;
    $("maker-bubble").textContent = p.line;
    thumbBtns.forEach((b) => b.classList.toggle("active", Number(b.dataset.photo) === makerPhotoIdx));
  };
  thumbBtns.forEach((b) =>
    b.addEventListener("click", (e) => {
      selectMakerPhoto(Number(b.dataset.photo));
      spawnBurst(e.clientX, e.clientY, 10);
      addSparks(2);
    })
  );
  $("maker-art-btn").addEventListener("click", (e) => {
    selectMakerPhoto((makerPhotoIdx + 1) % makerPhotos.length);
    spawnBurst(e.clientX, e.clientY, 14);
    playTone(659.25, 0.42, "bell");
    addSparks(3);
  });
  $("maker-zoom-btn").addEventListener("click", () => {
    openLightbox(makerPhotos, makerPhotoIdx);
  });

  if (chibiPeeker) {
    chibiPeeker.addEventListener("click", (e) => {
      chibiPeeker.classList.remove("hop");
      void chibiPeeker.offsetWidth;
      chibiPeeker.classList.add("hop");
      selectMakerPhoto((makerPhotoIdx + 1) % makerPhotos.length);
      spawnBurst(e.clientX, e.clientY, 16, ["#9db8ff", "#c99dff", "#ff9ece", "#ffe6a7"]);
      playTone(880, 0.45, "bell");
      geminiSay("「被你发现我在演播室屋顶偷看啦~ 帮切一张新剧照 ✦」", 3400);
      addSparks(4);
    });
  }

  /* ========================================================================
     4. Atmospheric Sky Canvas (Refined Stars, Meteors, Wishes, Petals, Waves)
     ======================================================================== */
  const canvas = $("sky-canvas");
  const ctx = canvas.getContext("2d");
  let W = 0, H = 0, tick = 0, starBoost = 0, waveBoost = 0;

  const resize = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth;
    H = window.innerHeight;
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  resize();
  window.addEventListener("resize", resize);

  const stars = Array.from({ length: 78 }, () => ({
    x: Math.random(),
    y: Math.random() * 0.72,
    size: Math.random() * 1.8 + 0.6,
    phase: Math.random() * Math.PI * 2,
    speed: Math.random() * 0.02 + 0.008,
    fourPoint: Math.random() < 0.24
  }));

  const motes = Array.from({ length: 18 }, () => ({
    x: Math.random(),
    y: Math.random(),
    r: Math.random() * 1.6 + 0.8,
    vy: -(0.00018 + Math.random() * 0.00025),
    phase: Math.random() * Math.PI * 2
  }));

  const meteors = [], particles = [], bubbles = [], petals = [], ripples = [];

  const spawnMeteor = (label = "") => {
    meteors.push({
      x: Math.random() * W * 0.75 + W * 0.2,
      y: Math.random() * H * 0.24 + 28,
      vx: -(5.4 + Math.random() * 4.2),
      vy: 2.0 + Math.random() * 2.0,
      life: 1,
      label
    });
  };

  const spawnBurst = (x, y, count = 12, palette) => {
    const colors = palette || ["#f26c88", "#f5b99e", "#9cd4ff", "#f4d69c", "#ffffff"];
    for (let i = 0; i < count; i++) {
      const a = (Math.PI * 2 * i) / count + Math.random() * 0.35;
      const sp = 1.4 + Math.random() * 3.1;
      particles.push({
        x, y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp,
        gravity: 0.018,
        size: 1.8 + Math.random() * 2.8,
        color: colors[i % colors.length],
        life: 1
      });
    }
    ripples.push({ x, y, r: 6, maxR: 48 + Math.random() * 22, life: 0.7 });
  };

  const spawnFirework = () => {
    spawnBurst(
      W * (0.2 + Math.random() * 0.6),
      H * (0.16 + Math.random() * 0.34),
      26,
      ["#f26c88", "#f4d69c", "#9cd4ff", "#f5b99e", "#ffffff"]
    );
  };

  const spawnBubbles = (n = 22) => {
    for (let i = 0; i < n; i++) {
      bubbles.push({
        x: Math.random() * W,
        y: H + Math.random() * 90,
        r: 5 + Math.random() * 13,
        vy: -(1.1 + Math.random() * 1.7),
        sway: Math.random() * Math.PI * 2
      });
    }
  };

  const spawnPetals = (n = 26) => {
    for (let i = 0; i < n; i++) {
      petals.push({
        x: Math.random() * W * 1.1,
        y: -20 - Math.random() * 140,
        vx: -0.55 - Math.random() * 0.85,
        vy: 0.95 + Math.random() * 1.2,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 0.06,
        size: 4.5 + Math.random() * 4.5
      });
    }
  };

  let lastTrail = 0;
  window.addEventListener("mousemove", (e) => {
    const now = performance.now();
    if (now - lastTrail < 56) return;
    lastTrail = now;
    particles.push({
      x: e.clientX,
      y: e.clientY,
      vx: (Math.random() - 0.5) * 0.45,
      vy: -0.35 - Math.random() * 0.4,
      gravity: 0,
      size: 1.6,
      color: Math.random() > 0.5 ? "#ffe9f0" : "#b8e1ff",
      life: 0.56
    });
  });

  window.addEventListener("click", (e) => {
    if (e.target.closest(".panel, .cinema-frame, .film-card, .top-bar, .zen-hud, .lightbox, .mini-player")) return;
    spawnBurst(e.clientX, e.clientY, 14);
    addSparks(2);
    if (Math.random() < 0.42) spawnMeteor();
  });

  $("meteor-btn").addEventListener("click", () => {
    for (let i = 0; i < 9; i++) setTimeout(() => spawnMeteor(), i * 145);
    addSparks(9);
  });

  document.querySelectorAll(".console-pad").forEach((padBtn) => {
    padBtn.addEventListener("click", (e) => {
      const v = padBtn.dataset.vibe;
      spawnBurst(e.clientX, e.clientY, 10);
      addSparks(5);
      if (v === "soda") spawnBubbles(24);
      if (v === "star") {
        starBoost = 1;
        for (let i = 0; i < 4; i++) setTimeout(() => spawnMeteor(), i * 160);
      }
      if (v === "wave") waveBoost = 1;
      if (v === "firework") for (let i = 0; i < 3; i++) setTimeout(spawnFirework, i * 260);
      if (v === "sakura") spawnPetals(30);
      if (v === "meteor") for (let i = 0; i < 8; i++) setTimeout(() => spawnMeteor(), i * 130);
    });
  });

  const drawStar4 = (x, y, r, alpha, color) => {
    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x, y - r * 2.2);
    ctx.quadraticCurveTo(x, y, x + r * 2.2, y);
    ctx.quadraticCurveTo(x, y, x, y + r * 2.2);
    ctx.quadraticCurveTo(x, y, x - r * 2.2, y);
    ctx.quadraticCurveTo(x, y, x, y - r * 2.2);
    ctx.fill();
    ctx.restore();
  };

  function animateSky() {
    tick++;
    ctx.clearRect(0, 0, W, H);

    // Subtle twinkling stars
    if (starBoost > 0) starBoost = Math.max(0, starBoost - 0.008);
    const baseStarAlpha = currentTheme === "pastel" ? 0.25 : 0.62;
    for (const s of stars) {
      s.phase += s.speed;
      const a = Math.min(1, baseStarAlpha * (0.35 + 0.65 * Math.sin(s.phase)) + starBoost * 0.45);
      if (s.fourPoint) {
        drawStar4(s.x * W, s.y * H, s.size * (1 + starBoost * 0.65), a, "#fff8f0");
      } else {
        ctx.fillStyle = `rgba(255,246,252,${a.toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(s.x * W, s.y * H, s.size, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Soft rising ambient dust motes
    for (const m of motes) {
      m.y += m.vy;
      m.phase += 0.015;
      if (m.y < -0.04) {
        m.y = 1.04;
        m.x = Math.random();
      }
      const mx = m.x * W + Math.sin(m.phase) * 14;
      const my = m.y * H;
      ctx.fillStyle = `rgba(245, 200, 214, ${(0.14 + 0.1 * Math.sin(m.phase)).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(mx, my, m.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Luminous tidal wave pulse when triggered
    if (waveBoost > 0) {
      waveBoost = Math.max(0, waveBoost - 0.007);
      const baseY = H * 0.82;
      for (let i = 0; i < 16; i++) {
        const ry = baseY + i * ((H * 0.16) / 16);
        const shift = Math.sin(tick * 0.035 + i * 0.65) * 32;
        const rw = W * (0.28 + 0.15 * Math.sin(i * 0.8 + tick * 0.02));
        ctx.fillStyle = `rgba(245, 185, 158, ${(waveBoost * (0.22 - i * 0.01)).toFixed(3)})`;
        ctx.fillRect(W * 0.5 - rw / 2 + shift, ry, rw, 1.8);
      }
    }

    // Expanding stardust ripples
    for (let i = ripples.length - 1; i >= 0; i--) {
      const rp = ripples[i];
      rp.r += (rp.maxR - rp.r) * 0.08;
      rp.life -= 0.022;
      if (rp.life <= 0) {
        ripples.splice(i, 1);
        continue;
      }
      ctx.strokeStyle = `rgba(255, 224, 236, ${(rp.life * 0.45).toFixed(3)})`;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Shooting stars with poetic labels
    for (let i = meteors.length - 1; i >= 0; i--) {
      const m = meteors[i];
      m.x += m.vx;
      m.y += m.vy;
      m.life -= 0.01;
      if (m.life <= 0) {
        meteors.splice(i, 1);
        continue;
      }
      const g = ctx.createLinearGradient(m.x, m.y, m.x - m.vx * 14, m.y - m.vy * 14);
      g.addColorStop(0, `rgba(255, 248, 228, ${m.life})`);
      g.addColorStop(0.5, `rgba(242, 108, 136, ${(m.life * 0.55).toFixed(2)})`);
      g.addColorStop(1, "rgba(156, 212, 255, 0)");
      ctx.strokeStyle = g;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(m.x, m.y);
      ctx.lineTo(m.x - m.vx * 14, m.y - m.vy * 14);
      ctx.stroke();
      drawStar4(m.x, m.y, 2.5, m.life, "#fffdf5");
      if (m.label) {
        ctx.save();
        ctx.globalAlpha = m.life;
        ctx.font = '500 13px "Noto Serif SC", "Noto Sans SC", serif';
        ctx.fillStyle = "#fff8fb";
        ctx.shadowColor = "rgba(12, 8, 28, 0.8)";
        ctx.shadowBlur = 8;
        ctx.fillText(`✦ ${m.label}`, m.x + 14, m.y - 6);
        ctx.restore();
      }
    }

    // Soda bubbles
    for (let i = bubbles.length - 1; i >= 0; i--) {
      const b = bubbles[i];
      b.y += b.vy;
      b.sway += 0.045;
      b.x += Math.sin(b.sway) * 0.55;
      if (b.y < -30) {
        bubbles.splice(i, 1);
        continue;
      }
      ctx.strokeStyle = "rgba(196, 234, 255, 0.52)";
      ctx.fillStyle = "rgba(255, 214, 230, 0.1)";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Sakura petals
    for (let i = petals.length - 1; i >= 0; i--) {
      const p = petals[i];
      p.x += p.vx + Math.sin(tick * 0.028 + i) * 0.4;
      p.y += p.vy;
      p.rot += p.vrot;
      if (p.y > H + 30 || p.x < -30) {
        petals.splice(i, 1);
        continue;
      }
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = "rgba(255, 194, 214, 0.78)";
      ctx.beginPath();
      ctx.ellipse(0, 0, p.size, p.size * 0.48, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Sparkle particles
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.vy += p.gravity || 0;
      p.life -= 0.022;
      if (p.life <= 0) {
        particles.splice(i, 1);
        continue;
      }
      drawStar4(p.x, p.y, p.size * p.life, p.life, p.color);
    }

    requestAnimationFrame(animateSky);
  }
  animateSky();

  /* ========================================================================
     5. Hi-Fi Audio Engine: 4 Gemini AI BGMs + 5 Synth Channels + Real FFT
     ======================================================================== */
  const audioEls = [$("bgm-audio"), $("bgm-audio-2"), $("bgm-audio-3"), $("bgm-audio-4")];
  const canRouteMediaToAnalyser = window.location.protocol === "http:" || window.location.protocol === "https:";
  const mediaSourceLinked = new WeakSet();

  let audioCtx = null;
  let masterGain = null;
  let analyser = null;
  let freqData = null;
  let volumeLevel = 0.75;

  const ensureAudio = () => {
    if (!audioCtx) {
      audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      masterGain = audioCtx.createGain();
      masterGain.gain.value = volumeLevel;
      analyser = audioCtx.createAnalyser();
      analyser.fftSize = 64;
      analyser.smoothingTimeConstant = 0.82;
      freqData = new Uint8Array(analyser.frequencyBinCount);
      masterGain.connect(analyser);
      analyser.connect(audioCtx.destination);
    }
    if (audioCtx.state === "suspended") audioCtx.resume();
  };

  const attachAudioElement = (el) => {
    if (!el || !canRouteMediaToAnalyser || mediaSourceLinked.has(el)) return;
    try {
      ensureAudio();
      const src = audioCtx.createMediaElementSource(el);
      src.connect(masterGain);
      mediaSourceLinked.add(el);
      el.volume = 1; // Master gain handles volume cleanly
    } catch {
      el.volume = volumeLevel;
    }
  };

  audioEls.forEach((a) => {
    if (a) a.volume = volumeLevel;
  });

  const volumeSlider = $("volume-slider");
  setRangeFill(volumeSlider, 75);
  volumeSlider.addEventListener("input", () => {
    const pct = Number(volumeSlider.value);
    setRangeFill(volumeSlider, pct);
    volumeLevel = pct / 100;
    if (masterGain) masterGain.gain.value = volumeLevel;
    audioEls.forEach((a) => {
      if (a && !mediaSourceLinked.has(a)) a.volume = volumeLevel;
    });
  });

  const tracks = [
    { type: "audio", audioIdx: 0, cover: "assets/scene-twilight.jpg", num: "AI BGM · 01", title: "暮色潮汐 · Tide at Twilight", mood: "Gemini Music AI · 80 BPM · Sunset City Pop" },
    { type: "audio", audioIdx: 1, cover: "assets/scene-midnight.jpg", num: "AI BGM · 02", title: "午夜星际 · Midnight Horizon", mood: "Gemini Music AI · 80 BPM · J-Dream Pop" },
    { type: "audio", audioIdx: 2, cover: "assets/scene-dawn.jpg", num: "AI BGM · 03", title: "云端晴空 · Ticket to August", mood: "Gemini Music AI · 120 BPM · Summer Pop" },
    { type: "audio", audioIdx: 3, cover: "assets/vinyl-studio.jpg", num: "AI BGM · 04", title: "星光微醺 · Orion at the Window", mood: "Gemini Music AI · 120 BPM · Artcore Dream" },
    { type: "synth", cover: "assets/vinyl-studio.jpg", num: "SYNTH · 01", title: "霓虹湾的晚风 (1984)", mood: "Rhodes EP · 92 BPM · Twilight", bpm: 92, chords: [[261.63, 329.63, 392, 493.88], [246.94, 311.13, 369.99, 440], [220, 261.63, 329.63, 392], [196, 246.94, 293.66, 349.23]], arp: [523.25, 659.25, 783.99, 987.77, 880, 783.99, 659.25, 587.33] },
    { type: "synth", cover: "assets/scene-twilight.jpg", num: "SYNTH · 02", title: "碳酸星海 (Dreamcore)", mood: "Dream Pad · 84 BPM · Ethereal", bpm: 84, chords: [[293.66, 349.23, 440, 523.25], [196, 246.94, 293.66, 392], [261.63, 329.63, 392, 493.88], [220, 261.63, 329.63, 440]], arp: [587.33, 698.46, 880, 783.99, 659.25, 783.99, 987.77, 880] },
    { type: "synth", cover: "assets/scene-midnight.jpg", num: "SYNTH · 03", title: "午夜末班电车", mood: "Lo-Fi Keys · 98 BPM · Nocturne", bpm: 98, chords: [[174.61, 220, 261.63, 329.63], [196, 246.94, 293.66, 349.23], [164.81, 196, 246.94, 293.66], [220, 261.63, 329.63, 392]], arp: [659.25, 587.33, 523.25, 659.25, 783.99, 659.25, 587.33, 523.25] },
    { type: "synth", cover: "assets/gemini-dj-v2.jpg", num: "SYNTH · 04", title: "涩谷雨夜霓虹", mood: "Urban Jazz9 · 88 BPM · Rainy", bpm: 88, chords: [[220, 261.63, 329.63, 392], [293.66, 349.23, 440, 523.25], [196, 246.94, 293.66, 349.23], [261.63, 329.63, 392, 493.88]], arp: [440, 523.25, 659.25, 783.99, 698.46, 659.25, 587.33, 523.25] },
    { type: "synth", cover: "assets/scene-dawn.jpg", num: "SYNTH · 05", title: "草莓汽水云端", mood: "Pastel Pop · 104 BPM · Dawn", bpm: 104, chords: [[261.63, 329.63, 392, 523.25], [293.66, 369.99, 440, 587.33], [329.63, 392, 493.88, 659.25], [392, 493.88, 587.33, 783.99]], arp: [523.25, 587.33, 659.25, 783.99, 880, 783.99, 659.25, 523.25] }
  ];

  let currentTrack = 0;
  let isPlaying = false;
  let isBeatOn = true;
  let isRainOn = false;
  let stepTimer = null;
  let stepCount = 0;
  let rainNode = null;

  const quickBtns = document.querySelectorAll(".track-pill");
  const bgmSeek = $("bgm-seek");
  const playIconSvg = $("play-icon-svg");
  const miniPlayBtn = $("mini-play-btn");

  const PLAY_SVG = '<path d="M8 5v14l11-7z"/>';
  const PAUSE_SVG = '<path d="M6 5h4v14H6zm8 0h4v14h-4z"/>';

  let isDeckInView = true;
  const deckCardEl = $("deck-card");
  if ("IntersectionObserver" in window && deckCardEl) {
    new IntersectionObserver(
      (entries) => {
        isDeckInView = entries[0]?.isIntersecting ?? true;
        $("mini-player").classList.toggle("visible", isPlaying && !isDeckInView);
      },
      { threshold: 0.15 }
    ).observe(deckCardEl);
  }

  const syncPlayUI = () => {
    const t = tracks[currentTrack];
    $("cassette-shell").classList.toggle("playing", isPlaying);
    playIconSvg.innerHTML = isPlaying ? PAUSE_SVG : PLAY_SVG;
    $("play-btn-label").textContent = isPlaying ? "暂停电台" : "开始调频播放";
    $("synth-status").textContent = isPlaying ? (t.type === "audio" ? "PLAYING · HI-FI" : "LIVE SYNTH") : "STANDBY";
    $("mini-player").classList.toggle("visible", isPlaying && !isDeckInView);
    miniPlayBtn.innerHTML = `<svg viewBox="0 0 24 24" width="13" height="13" fill="currentColor">${isPlaying ? PAUSE_SVG : PLAY_SVG}</svg>`;
    $("zen-play-label").textContent = isPlaying ? "⏸ 暂停音乐" : "▶ 播放电台";
    if (companion) companion.classList.toggle("jamming", isPlaying);
    if (isPlaying) geminiSay(`「正在放送《${t.title.split(" · ")[0]}》，一起吹吹晚风吧 ♪」`, 3600);
  };

  const renderTrack = () => {
    const t = tracks[currentTrack];
    $("track-num").textContent = t.num;
    $("track-title").textContent = t.title;
    $("track-mood").textContent = t.mood;
    $("track-cover").src = t.cover;
    $("mini-player-cover").src = t.cover;
    $("mini-player-title").textContent = t.title;
    $("cassette-progress-wrap").style.opacity = t.type === "audio" ? "1" : "0.35";
    if (t.type !== "audio") {
      $("time-current").textContent = "LIVE";
      $("time-total").textContent = "∞";
      bgmSeek.value = "100";
      setRangeFill(bgmSeek, 100);
      $("mini-progress-bar").style.width = "100%";
    } else {
      const el = audioEls[t.audioIdx];
      const pct = el && el.duration ? (el.currentTime / el.duration) * 100 : 0;
      $("time-current").textContent = fmtTime(el ? el.currentTime : 0);
      $("time-total").textContent = fmtTime(el && el.duration ? el.duration : 180);
      bgmSeek.value = String(pct);
      setRangeFill(bgmSeek, pct);
      $("mini-progress-bar").style.width = `${pct.toFixed(1)}%`;
    }
    quickBtns.forEach((b) => {
      const idx = Number(b.dataset.trackIdx);
      b.classList.toggle("active", idx === 4 ? currentTrack >= 4 : currentTrack === idx);
    });
  };
  renderTrack();

  audioEls.forEach((el, idx) => {
    if (!el) return;
    el.addEventListener("timeupdate", () => {
      const t = tracks[currentTrack];
      if (t.type !== "audio" || t.audioIdx !== idx) return;
      const pct = el.duration ? (el.currentTime / el.duration) * 100 : 0;
      $("time-current").textContent = fmtTime(el.currentTime);
      $("time-total").textContent = fmtTime(el.duration || 180);
      bgmSeek.value = String(pct);
      setRangeFill(bgmSeek, pct);
      $("mini-progress-bar").style.width = `${pct.toFixed(1)}%`;
    });
  });

  bgmSeek.addEventListener("input", () => {
    const t = tracks[currentTrack];
    if (t.type !== "audio") return;
    const pct = Number(bgmSeek.value);
    setRangeFill(bgmSeek, pct);
    const el = audioEls[t.audioIdx];
    if (el && el.duration) el.currentTime = (pct / 100) * el.duration;
  });

  // Sculpted Web Audio Synth Voices
  const playChord = (freqs, dur) => {
    const now = audioCtx.currentTime;
    const g = audioCtx.createGain();
    const f = audioCtx.createBiquadFilter();
    f.type = "lowpass";
    f.frequency.setValueAtTime(1600, now);
    f.frequency.exponentialRampToValueAtTime(560, now + dur);
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.11, now + 0.08);
    g.gain.exponentialRampToValueAtTime(0.001, now + dur);
    f.connect(g);
    g.connect(masterGain);
    freqs.forEach((hz) => {
      const o = audioCtx.createOscillator();
      o.type = "triangle";
      o.frequency.setValueAtTime(hz, now);
      o.connect(f);
      o.start(now);
      o.stop(now + dur + 0.05);
    });
  };

  const playKick = () => {
    const now = audioCtx.currentTime;
    const o = audioCtx.createOscillator();
    const g = audioCtx.createGain();
    o.type = "sine";
    o.frequency.setValueAtTime(116, now);
    o.frequency.exponentialRampToValueAtTime(42, now + 0.12);
    g.gain.setValueAtTime(0.16, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    o.connect(g);
    g.connect(masterGain);
    o.start(now);
    o.stop(now + 0.15);
  };

  const playHat = () => {
    const now = audioCtx.currentTime;
    const o = audioCtx.createOscillator();
    const g = audioCtx.createGain();
    o.type = "square";
    o.frequency.setValueAtTime(6400, now);
    g.gain.setValueAtTime(0.014, now);
    g.gain.exponentialRampToValueAtTime(0.0005, now + 0.035);
    o.connect(g);
    g.connect(masterGain);
    o.start(now);
    o.stop(now + 0.04);
  };

  const playTone = (freq, dur = 0.65, voice = "rhodes") => {
    ensureAudio();
    const now = audioCtx.currentTime;
    const f = audioCtx.createBiquadFilter();
    f.type = "lowpass";
    const g = audioCtx.createGain();
    f.connect(g);
    g.connect(masterGain);

    if (voice === "bell") {
      f.frequency.setValueAtTime(3600, now);
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.11, now + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0008, now + dur * 1.5);
      [1, 2.002].forEach((mult, idx) => {
        const o = audioCtx.createOscillator();
        const og = audioCtx.createGain();
        o.type = "sine";
        o.frequency.setValueAtTime(freq * mult, now);
        og.gain.value = idx === 0 ? 1 : 0.22;
        o.connect(og);
        og.connect(f);
        o.start(now);
        o.stop(now + dur * 1.6);
      });
    } else if (voice === "dream") {
      f.frequency.setValueAtTime(1450, now);
      f.frequency.exponentialRampToValueAtTime(420, now + dur * 1.2);
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.075, now + 0.06);
      g.gain.exponentialRampToValueAtTime(0.0008, now + dur * 1.4);
      [-6, 6].forEach((det) => {
        const o = audioCtx.createOscillator();
        o.type = "sawtooth";
        o.frequency.setValueAtTime(freq, now);
        o.detune.setValueAtTime(det, now);
        o.connect(f);
        o.start(now);
        o.stop(now + dur * 1.5);
      });
    } else {
      // Warm Fender Rhodes electric piano
      f.frequency.setValueAtTime(2200, now);
      f.frequency.exponentialRampToValueAtTime(680, now + dur);
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.14, now + 0.014);
      g.gain.exponentialRampToValueAtTime(0.0008, now + dur * 1.15);

      const o1 = audioCtx.createOscillator();
      o1.type = "triangle";
      o1.frequency.setValueAtTime(freq, now);
      o1.connect(f);
      o1.start(now);
      o1.stop(now + dur * 1.25);

      const tine = audioCtx.createOscillator();
      const tg = audioCtx.createGain();
      tine.type = "sine";
      tine.frequency.setValueAtTime(freq * 2, now);
      tg.gain.setValueAtTime(0.26, now);
      tg.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
      tine.connect(tg);
      tg.connect(f);
      tine.start(now);
      tine.stop(now + 0.18);
    }
  };

  const stopPlayer = (ui = true) => {
    clearInterval(stepTimer);
    stepTimer = null;
    audioEls.forEach((a) => {
      if (a) a.pause();
    });
    isPlaying = false;
    if (ui) syncPlayUI();
  };

  const startPlayer = () => {
    ensureAudio();
    stopPlayer(false);
    const t = tracks[currentTrack];
    isPlaying = true;
    syncPlayUI();

    if (t.type === "audio") {
      const el = audioEls[t.audioIdx];
      if (el) {
        attachAudioElement(el);
        el.play().catch(() => {
          currentTrack = 4;
          renderTrack();
          startPlayer();
        });
        return;
      }
    }

    const stepMs = (60 / t.bpm / 2) * 1000;
    const run = () => {
      if (stepCount % 8 === 0) {
        playChord(t.chords[Math.floor(stepCount / 8) % t.chords.length], (stepMs * 7.8) / 1000);
      }
      if (isBeatOn) {
        if (stepCount % 4 === 0) playKick();
        if (stepCount % 2 === 1) playHat();
      }
      if (stepCount % 2 === 0 && Math.random() < 0.78) {
        playTone(t.arp[stepCount % t.arp.length], (stepMs * 2.2) / 1000, "bell");
      }
      stepCount++;
    };
    run();
    stepTimer = setInterval(run, stepMs);
  };

  const togglePlay = () => (isPlaying ? stopPlayer() : startPlayer());
  const nextTrack = () => {
    currentTrack = (currentTrack + 1) % tracks.length;
    stepCount = 0;
    renderTrack();
    if (isPlaying) startPlayer();
  };
  const prevTrack = () => {
    currentTrack = (currentTrack - 1 + tracks.length) % tracks.length;
    stepCount = 0;
    renderTrack();
    if (isPlaying) startPlayer();
  };

  $("play-toggle-btn").addEventListener("click", togglePlay);
  $("vinyl-assembly").addEventListener("click", togglePlay);
  $("mini-play-btn").addEventListener("click", togglePlay);
  $("zen-play-btn").addEventListener("click", togglePlay);
  $("next-track-btn").addEventListener("click", nextTrack);
  $("mini-next-btn").addEventListener("click", nextTrack);
  $("prev-track-btn").addEventListener("click", prevTrack);
  $("mini-prev-btn").addEventListener("click", prevTrack);

  $("beat-toggle-btn").addEventListener("click", () => {
    isBeatOn = !isBeatOn;
    $("beat-toggle-btn").classList.toggle("active", isBeatOn);
  });

  quickBtns.forEach((b) =>
    b.addEventListener("click", () => {
      currentTrack = Number(b.dataset.trackIdx);
      stepCount = 0;
      renderTrack();
      startPlayer();
    })
  );

  // Cozy Rain + Vinyl Crackle Generator
  $("rain-toggle-btn").addEventListener("click", () => {
    ensureAudio();
    if (!isRainOn) {
      const len = audioCtx.sampleRate * 3;
      const buf = audioCtx.createBuffer(1, len, audioCtx.sampleRate);
      const d = buf.getChannelData(0);
      let b0 = 0, b1 = 0, b2 = 0;
      for (let i = 0; i < len; i++) {
        const w = Math.random() * 2 - 1;
        b0 = 0.997 * b0 + w * 0.029;
        b1 = 0.985 * b1 + w * 0.032;
        b2 = 0.95 * b2 + w * 0.048;
        let sample = (b0 + b1 + b2) * 0.65;
        if (Math.random() < 0.00035) sample += (Math.random() - 0.5) * 0.45; // Subtle vinyl crackle pop
        d[i] = sample;
      }
      rainNode = audioCtx.createBufferSource();
      rainNode.buffer = buf;
      rainNode.loop = true;
      const f = audioCtx.createBiquadFilter();
      const g = audioCtx.createGain();
      f.type = "bandpass";
      f.frequency.value = 1080;
      f.Q.value = 0.65;
      g.gain.value = 0.09;
      rainNode.connect(f);
      f.connect(g);
      g.connect(masterGain);
      rainNode.start();
      isRainOn = true;
      $("rain-toggle-btn").classList.add("active");
    } else {
      if (rainNode) {
        rainNode.stop();
        rainNode.disconnect();
        rainNode = null;
      }
      isRainOn = false;
      $("rain-toggle-btn").classList.remove("active");
    }
  });

  // Real Live FFT Spectrum Visualizer (with organic idle/fallback breath)
  const vizCanvas = $("visualizer-canvas");
  const vizCtx = vizCanvas.getContext("2d");
  const BAR_COUNT = 22;
  const smoothBars = Array.from({ length: BAR_COUNT }, () => 3);

  const animateViz = () => {
    const cw = vizCanvas.width;
    const ch = vizCanvas.height;
    vizCtx.clearRect(0, 0, cw, ch);

    let hasLiveSignal = false;
    if (analyser && freqData) {
      analyser.getByteFrequencyData(freqData);
      for (let i = 0; i < 16; i++) {
        if (freqData[i] > 2) {
          hasLiveSignal = true;
          break;
        }
      }
    }

    const gap = 3;
    const barW = (cw - gap * (BAR_COUNT - 1)) / BAR_COUNT;
    const accent = getComputedStyle(document.documentElement).getPropertyValue("--accent").trim() || "#f26c88";
    const cool = getComputedStyle(document.documentElement).getPropertyValue("--accent-cool").trim() || "#9cd4ff";

    for (let i = 0; i < BAR_COUNT; i++) {
      let target;
      if (hasLiveSignal) {
        const bin = Math.min(freqData.length - 1, Math.floor((i / BAR_COUNT) * 20) + 1);
        target = 4 + (freqData[bin] / 255) * (ch - 6);
      } else if (isPlaying) {
        target = 6 + (0.5 + 0.5 * Math.sin(tick * 0.11 + i * 0.55) * Math.cos(tick * 0.04 + i * 0.2)) * (ch - 12);
      } else {
        target = 3.5 + Math.sin(tick * 0.04 + i * 0.42) * 1.8;
      }

      smoothBars[i] += (target - smoothBars[i]) * 0.24;
      const h = Math.max(2.5, Math.min(ch - 2, smoothBars[i]));
      const x = i * (barW + gap);
      const y = ch - h;
      const grad = vizCtx.createLinearGradient(0, y, 0, ch);
      grad.addColorStop(0, cool);
      grad.addColorStop(1, accent);
      vizCtx.fillStyle = grad;
      vizCtx.beginPath();
      vizCtx.roundRect(x, y, barW, h, 2);
      vizCtx.fill();
    }

    requestAnimationFrame(animateViz);
  };
  animateViz();

  /* ========================================================================
     6. Dreamcore Collector Capsule (12 Bespoke SVG Enamel Charms)
     ======================================================================== */
  const charmIcons = {
    sunset: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M12 10V4m-6.36 6.36L4.22 8.95m15.56 1.41-1.42-1.41M3 17h18M6 17a6 6 0 0 1 12 0"/></svg>',
    soda: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M7 6h10l-1.2 14H8.2L7 6Zm4-3 1 3"/><circle cx="11" cy="12" r="1"/><circle cx="13.5" cy="15" r="1.2"/></svg>',
    train: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="5" y="4" width="14" height="13" rx="3"/><path d="M5 11h14M8 20l2-3m6 3-2-3"/><circle cx="9" cy="14" r="1"/><circle cx="15" cy="14" r="1"/></svg>',
    tape: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="3" y="6" width="18" height="12" rx="2"/><circle cx="8.5" cy="12" r="2"/><circle cx="15.5" cy="12" r="2"/><path d="M8.5 14h7"/></svg>',
    headphones: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M4 15v-3a8 8 0 0 1 16 0v3"/><rect x="3" y="14" width="4" height="6" rx="1.5"/><rect x="17" y="14" width="4" height="6" rx="1.5"/></svg>',
    ice: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M5 13a7 7 0 0 1 14 0H5Zm2 0 1.5 6h7L17 13"/></svg>',
    moon: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M20.5 14.5A8.5 8.5 0 1 1 9.5 3.5a6.8 6.8 0 0 0 11 11Z"/></svg>',
    cat: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M5 19V7l4 3h6l4-3v12a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2Z"/><circle cx="9.5" cy="14" r="0.9"/><circle cx="14.5" cy="14" r="0.9"/></svg>',
    star4: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M12 3l2.2 6.8L21 12l-6.8 2.2L12 21l-2.2-6.8L3 12l6.8-2.2L12 3Z"/></svg>',
    ferris: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="12" cy="10.5" r="6.5"/><path d="M12 4v13M5.5 10.5h13M8 21l4-7 4 7"/></svg>',
    vinyl: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="2.5"/></svg>',
    comet: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M20 4 9.5 14.5m2-10.5L6 9.5m14 1.5-5.5 5.5"/><circle cx="7.5" cy="16.5" r="2.5"/></svg>'
  };

  const gachaPool = [
    { id: 1, rarity: "SSR", icon: "sunset", name: "紫粉色凌晨两点晚霞", quote: "稀有梦核奇观！今天遇到的所有细碎心事都会温柔收尾。" },
    { id: 2, rarity: "SR", icon: "soda", name: "霓虹碳酸桃子汽水", quote: "冰块与气泡在杯壁轻响，灵感和好运同步冒泡中。" },
    { id: 3, rarity: "SR", icon: "train", name: "永不晚点的海边末班车", quote: "车窗外是流动的橘粉晚霞与海浪，安心去想去的地方吧。" },
    { id: 4, rarity: "R", icon: "tape", name: "1984 透明红胶磁带", quote: "翻到 Side B，有一首刚好写给你此刻心情的 City Pop。" },
    { id: 5, rarity: "R", icon: "headphones", name: "隔绝喧嚣的梦境耳机", quote: "戴上它，世界自动切换成柔和的 35mm 胶片柔光滤镜。" },
    { id: 6, rarity: "R", icon: "ice", name: "星空弹珠汽水刨冰", quote: "甜度刚好三分，一口融化掉所有多余的紧绷与疲惫。" },
    { id: 7, rarity: "N", icon: "moon", name: "落进窗台的银弯月", quote: "今晚适合放慢步调，听完一张唱片再安心入梦。" },
    { id: 8, rarity: "N", icon: "cat", name: "漫步霓虹招牌的黑猫", quote: "它朝你轻轻眨了眨眼，送来一份恰到好处的小确幸。" },
    { id: 9, rarity: "SR", icon: "star4", name: "银红四角星吊坠", quote: "星尘频率已对齐！下一秒或许会捕捉到闪光的新点子。" },
    { id: 10, rarity: "SSR", icon: "ferris", name: "港湾发光摩天轮", quote: "隐藏藏品解锁！此刻的你正处在最迷人的波段上。" },
    { id: 11, rarity: "R", icon: "vinyl", name: "半透明红宝石黑胶", quote: "唱针轻轻落下，整个房间都被温柔的模拟温暖感包裹。" },
    { id: 12, rarity: "SSR", icon: "comet", name: "猎户座许愿流星", quote: "超稀有电波！现在去旁边放飞一颗星愿，幸运值翻倍。" }
  ];

  const collected = new Set(
    JSON.parse(localStorage.getItem("wloeve_gacha_collected_v8") || localStorage.getItem("wloeve_gacha_collected_v7") || "[]")
  );

  const showCharm = (it) => {
    $("gacha-glyph").innerHTML = charmIcons[it.icon] || charmIcons.star4;
    $("gacha-rarity").textContent = it.rarity;
    $("gacha-rarity").classList.toggle("ssr", it.rarity === "SSR");
    $("gacha-name").textContent = it.name;
    $("gacha-quote").textContent = it.quote;
  };

  $("gacha-glyph").innerHTML = charmIcons.vinyl;

  const renderDex = () => {
    $("gacha-count").textContent = `${collected.size} / ${gachaPool.length}`;
    $("gacha-dex").innerHTML = "";
    gachaPool.forEach((it) => {
      const btn = document.createElement("button");
      btn.type = "button";
      const ok = collected.has(it.id);
      btn.className = `dex-slot${ok ? " unlocked" : ""}`;
      btn.innerHTML = ok ? (charmIcons[it.icon] || "✦").replace(/width="22" height="22"/, 'width="16" height="16"') : pad(it.id);
      btn.title = ok ? `[${it.rarity}] ${it.name}` : "尚未解锁";
      if (ok) {
        btn.addEventListener("click", () => {
          showCharm(it);
          playTone(587.33, 0.3, "bell");
        });
      }
      $("gacha-dex").appendChild(btn);
    });
  };
  renderDex();

  $("gacha-btn").addEventListener("click", (e) => {
    const cap = $("gacha-capsule");
    cap.classList.remove("shaking");
    void cap.offsetWidth;
    cap.classList.add("shaking");

    const it = gachaPool[Math.floor(Math.random() * gachaPool.length)];
    collected.add(it.id);
    localStorage.setItem("wloeve_gacha_collected_v8", JSON.stringify([...collected]));
    renderDex();
    addSparks(it.rarity === "SSR" ? 15 : 4);

    setTimeout(() => {
      showCharm(it);
      spawnBurst(e.clientX, e.clientY, it.rarity === "SSR" ? 26 : 12);
      if (it.rarity === "SSR") {
        spawnMeteor(it.name);
        playTone(783.99, 0.72, "bell");
        triggerCompanionHop();
        geminiSay(`「哇！抽到超稀有 SSR【${it.name}】啦 ✦」`, 4200);
      } else {
        playTone(523.25, 0.36, "bell");
      }
    }, 200);
  });

  /* ========================================================================
     7. Starlight Wish Bottle
     ======================================================================== */
  const defaultWishes = ["今晚的晚风好温柔", "想要一直听 City Pop", "去海边坐一次末班电车"];
  let wishes =
    JSON.parse(localStorage.getItem("wloeve_star_wishes_v8") || localStorage.getItem("wloeve_star_wishes_v7") || "null") ||
    [...defaultWishes];

  const renderWishes = () => {
    $("wish-log").innerHTML = "";
    wishes.slice(0, 12).forEach((text) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "wish-pill";
      b.textContent = `✦ ${text}`;
      b.title = "轻点再次放飞";
      b.addEventListener("click", (e) => {
        spawnMeteor(text);
        spawnBurst(e.clientX, e.clientY, 10);
        playTone(659.25, 0.45, "bell");
        addSparks(2);
      });
      $("wish-log").appendChild(b);
    });
    $("wish-counter").textContent = `已放飞 ${wishes.length} 颗`;
  };
  renderWishes();

  $("wish-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const val = $("wish-input").value.trim();
    if (!val) return;
    wishes.unshift(val);
    if (wishes.length > 30) wishes = wishes.slice(0, 30);
    localStorage.setItem("wloeve_star_wishes_v8", JSON.stringify(wishes));
    $("wish-input").value = "";
    renderWishes();
    spawnMeteor(val);
    playTone(659.25, 0.5, "bell");
    triggerCompanionHop();
    geminiSay("「收到星愿！已经化作流星送往海湾夜空啦 ✦」", 3600);
    addSparks(5);
  });

  $("clear-wishes-btn").addEventListener("click", () => {
    wishes = [...defaultWishes];
    localStorage.setItem("wloeve_star_wishes_v8", JSON.stringify(wishes));
    renderWishes();
  });

  /* ========================================================================
     8. Boutique Chromatic Electric Piano (White + Black Keys + 2 Demos)
     ======================================================================== */
  let pianoVoice = "rhodes";
  const voiceBtns = document.querySelectorAll(".seg-btn");
  voiceBtns.forEach((b) =>
    b.addEventListener("click", () => {
      pianoVoice = b.dataset.voice;
      voiceBtns.forEach((x) => x.classList.toggle("active", x === b));
    })
  );

  const keyMap = new Map();
  const triggerKey = (el) => {
    playTone(Number(el.dataset.note), 0.7, pianoVoice);
    el.classList.add("active");
    setTimeout(() => el.classList.remove("active"), 190);
    const r = el.getBoundingClientRect();
    spawnBurst(r.left + r.width / 2, r.top + 8, 5);
    addSparks(1);
  };

  document.querySelectorAll(".piano-key").forEach((el) => {
    keyMap.set(el.dataset.key, el);
    el.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      triggerKey(el);
    });
  });

  window.addEventListener("keydown", (e) => {
    if (e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA") return;
    if (lightbox.classList.contains("open")) return;
    const el = keyMap.get(e.key.toLowerCase());
    if (el) triggerKey(el);
  });

  const demoSongs = [
    ["f", "h", "k", "j", "g", "d", "s", "f", "h", "g", "d", "a", "d", "g", "j"],
    ["a", "e", "g", "u", "k", "u", "g", "e", "f", "y", "k", "j", "g", "e", "d"]
  ];
  let demoTimers = [];
  document.querySelectorAll("[data-demo]").forEach((btn) => {
    btn.addEventListener("click", () => {
      demoTimers.forEach(clearTimeout);
      demoTimers = [];
      const seq = demoSongs[Number(btn.dataset.demo) || 0];
      seq.forEach((k, idx) => {
        demoTimers.push(
          setTimeout(() => {
            const el = keyMap.get(k);
            if (el) triggerKey(el);
          }, idx * 210)
        );
      });
    });
  });

  /* ========================================================================
     9. Circular SVG Chronometer
     ======================================================================== */
  const RING_CIRC = 2 * Math.PI * 76; // 477.52
  const chronoProgress = $("chrono-progress");
  let totalSec = 1500;
  let remSec = 1500;
  let timerId = null;

  const renderTimer = () => {
    $("timer-readout").textContent = `${pad(Math.floor(remSec / 60))}:${pad(remSec % 60)}`;
    const ratio = totalSec > 0 ? remSec / totalSec : 0;
    chronoProgress.style.strokeDashoffset = String((RING_CIRC * (1 - ratio)).toFixed(2));
  };
  renderTimer();

  const stopTimer = () => {
    clearInterval(timerId);
    timerId = null;
    $("timer-start-btn").textContent = "开始计时";
  };

  $("timer-start-btn").addEventListener("click", () => {
    if (timerId) return stopTimer();
    if (remSec <= 0) remSec = totalSec;
    $("timer-start-btn").textContent = "暂停计时";
    timerId = setInterval(() => {
      remSec--;
      renderTimer();
      if (remSec <= 0) {
        stopTimer();
        for (let i = 0; i < 7; i++) setTimeout(() => spawnMeteor("时光到了 ✦"), i * 190);
        [523.25, 659.25, 783.99, 987.77, 1174.66].forEach((hz, i) =>
          setTimeout(() => playTone(hz, 0.9, "bell"), i * 160)
        );
      }
    }, 1000);
  });

  $("timer-reset-btn").addEventListener("click", () => {
    stopTimer();
    remSec = totalSec;
    renderTimer();
  });

  document.querySelectorAll(".preset-btn").forEach((b) =>
    b.addEventListener("click", () => {
      stopTimer();
      totalSec = Number(b.dataset.minutes) * 60;
      remSec = totalSec;
      $("timer-mode-label").textContent = b.dataset.label;
      document.querySelectorAll(".preset-btn").forEach((x) => x.classList.toggle("active", x === b));
      renderTimer();
    })
  );
})();
