/* WLOEVE // Personal Atelier (v15)
   Redesigned Folding-Fan Showcase · Magnetic & Scroll-Driven Motion · Reloaded Art 05 */
(() => {
  const $ = (id) => document.getElementById(id);
  const pad = (n) => String(n).padStart(2, "0");
  const fmtTime = (s) =>
    !Number.isFinite(s) || s < 0
      ? "00:00"
      : `${pad(Math.floor(s / 60))}:${pad(Math.floor(s % 60))}`;

  const storageGet = (key) => { try { return localStorage.getItem(key); } catch { return null; } };
  const storageSet = (key, val) => { try { localStorage.setItem(key, val); } catch {} };

  // Share one same-origin image request with the CSS masks. Local file URLs
  // have an opaque origin, so a double-clicked preview needs ordinary images.
  if (location.protocol === "file:") {
    document.querySelectorAll("#hero-fg-img, .post-oc").forEach(img => img.removeAttribute("crossorigin"));
  }

  // Dynamically fit SVG viewBox tightly to Fredoka "LOEVE" ink bounds for sub-pixel W alignment & exact right-edge flush
  const fitBrandWordmark = () => {
    document.querySelectorAll(".hero-logo-rest").forEach((svg) => {
      const core = svg.querySelector(".brand-txt-core");
      if (!core || !core.getBBox) return;
      try {
        const bb = core.getBBox();
        if (bb.width > 10 && bb.height > 10) {
          const pad = 6.2; // half of 11.6px outer cocoa stroke + tiny AA headroom
          // Use exact Fredoka 600 uppercase ink vertical bounds (cap-top ~23.5 to baseline 84, +/- stroke)
          // because SVG getBBox() includes empty descender/ascender em-box space!
          svg.setAttribute(
            "viewBox",
            `${(bb.x - pad).toFixed(2)} 17.20 ${(bb.width + pad * 2).toFixed(2)} 73.20`
          );
        }
      } catch {}
    });
  };
  fitBrandWordmark();
  if (document.fonts) {
    if (document.fonts.ready) document.fonts.ready.then(fitBrandWordmark);
    if (document.fonts.addEventListener) document.fonts.addEventListener("loadingdone", fitBrandWordmark);
  }

  // Choreographed first-load Hero reveal
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      document.body.classList.add("hero-ready");
    });
  });

  const setRangeFill = (input, pct) => {
    if (!input) return;
    input.style.setProperty("--val", `${Math.max(0, Math.min(100, pct)).toFixed(1)}%`);
  };

  let toastTimer = null;
  const showSecretToast = (msg) => {
    const el = $("secret-toast");
    if (!el) return;
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove("show"), 3200);
  };

  const spawnGemSpark = (x, y) => {
    const el = document.createElement("span");
    el.className = "gem-click-spark";
    el.textContent = "✦";
    el.style.left = `${x}px`;
    el.style.top = `${y}px`;
    document.body.appendChild(el);
    setTimeout(() => el.remove(), 760);
  };

  document.addEventListener("click", (e) => {
    if (e.target.closest("button, a.explore-pill, .plaza-card, .bento-card")) {
      if (e.detail && !matchMedia("(prefers-reduced-motion: reduce)").matches && Math.random() < 0.42) spawnGemSpark(e.clientX, e.clientY);
    }
  });

  /* ========================================================================
     1. Live Clock, Visits & Universal Modal System
     ======================================================================== */
  const updateClocks = () => {
    const d = new Date();
    const hm = `${pad(d.getHours())}:${pad(d.getMinutes())}`;
    const hms = `${hm}:${pad(d.getSeconds())}`;
    if ($("nav-clock")) $("nav-clock").textContent = hm;
    if ($("pulse-clock")) $("pulse-clock").textContent = hms;
  };
  let clockTimer = null;
  function syncClock() {
    clearInterval(clockTimer);
    clockTimer = null;
    if (!document.hidden) {
      updateClocks();
      clockTimer = setInterval(updateClocks, 1000);
    }
  }
  syncClock();
  document.addEventListener("visibilitychange", syncClock);

  const visits = Number(storageGet("wloeve_visits_v13") || storageGet("wloeve_visits_v12") || "0") + 1;
  storageSet("wloeve_visits_v13", String(visits));
  if ($("pulse-visits")) $("pulse-visits").textContent = `#${String(visits).padStart(3, "0")}`;

  const loadTrackCovers = () => {
    document.querySelectorAll(".fp-t-cover[data-src], .t-pill img[data-src]").forEach(img => {
      img.src = img.dataset.src;
      delete img.dataset.src;
    });
  };
  const mobileDrawer = $("mobile-drawer");
  const menuButton = $("mobile-menu-btn");
  const overlayStack = [];
  const openers = new WeakMap();
  const currentOverlay = () => overlayStack.at(-1) || null;
  const focusableSelector = 'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';
  const focusable = el => [...el.querySelectorAll(focusableSelector)].filter(node =>
    node.tabIndex >= 0 && node.getClientRects().length && getComputedStyle(node).visibility !== "hidden" && !node.closest('[hidden],[inert],[aria-hidden="true"]'));
  const focusElement = el => {
    if (!el || !el.isConnected || el.closest('[inert],[hidden]')) return;
    try { el.focus({ preventScroll: true }); } catch { el.focus(); }
  };
  function syncOverlays() {
    const top = currentOverlay();
    for (const child of document.body.children) {
      if (child.matches('.overlay-modal,.mobile-drawer')) {
        child.inert = child !== top;
        child.setAttribute('aria-hidden', String(child !== top));
      } else if (child.matches('header,main,footer,aside,.skip-link')) {
        child.inert = !!top;
      }
    }
    document.body.style.overflow = top ? "hidden" : "";
    menuButton.setAttribute('aria-expanded', String(mobileDrawer.classList.contains('open')));
    syncAnimationLoops();
  }
  function showOverlay(el, opener) {
    if (currentOverlay() === el) return;
    if (!overlayStack.includes(el)) {
      openers.set(el, opener || document.activeElement);
      overlayStack.push(el);
    }
    el.classList.add('open');
    syncOverlays();
    const first = el.id === 'index-modal' ? $("cmd-input") : focusable(el)[0];
    if (!first) el.tabIndex = -1;
    focusElement(first || el);
  }
  function hideOverlay(el, { restore = true } = {}) {
    const idx = overlayStack.indexOf(el);
    if (idx < 0) return;
    const wasTop = currentOverlay() === el;
    overlayStack.splice(idx, 1);
    el.classList.remove('open', 'fan-interactive');
    if (el.id === "lightbox") {
      clearTimeout(lbSwapTimer);
      setZoom(false);
    }
    if (el.id === "piano-modal") {
      demoTimers.forEach(clearTimeout);
      demoTimers = [];
    }
    const opener = openers.get(el);
    openers.delete(el);
    syncOverlays();
    if (!restore || !wasTop) return;
    const top = currentOverlay();
    if (opener && (!top || top.contains(opener))) focusElement(opener);
    else if (top) focusElement(focusable(top)[0] || top);
  }
  const openModal = (id) => {
    const el = $(id);
    if (!el) return;
    let opener = document.activeElement;
    const previous = currentOverlay();
    if (previous && previous !== el) {
      opener = previous === mobileDrawer ? menuButton : openers.get(previous) || opener;
      hideOverlay(previous, { restore: false });
    }
    if (id === "audio-modal") loadTrackCovers();
    if (id === "gemini-modal") loadSectionMedia(el);
    if (id === "fan-modal") {
      el.querySelectorAll('image[data-fan-src]').forEach(image => {
        image.setAttribute('href', image.dataset.fanSrc);
        delete image.dataset.fanSrc;
      });
    }
    showOverlay(el, opener);
    if (id === "fan-modal") {
      el.classList.remove("fan-interactive");
      setTimeout(() => {
        if (el.classList.contains("open")) el.classList.add("fan-interactive");
      }, 560);
    }
  };
  const closeModal = (id) => {
    const el = $(id);
    if (el) hideOverlay(el);
  };

  document.querySelectorAll("[data-close-modal]").forEach((btn) => {
    btn.addEventListener("click", () => closeModal(btn.dataset.closeModal));
  });

  const toggleDrawer = (open, restore = true) => {
    if (open) showOverlay(mobileDrawer, menuButton);
    else hideOverlay(mobileDrawer, { restore });
  };
  menuButton.addEventListener("click", () => toggleDrawer(true));
  $("mobile-drawer-close").addEventListener("click", () => toggleDrawer(false));
  mobileDrawer.addEventListener("click", (e) => {
    if (e.target === mobileDrawer) toggleDrawer(false);
    else if (e.target.closest('a.drawer-link')) toggleDrawer(false, false);
  });
  // Keep keyboard focus in the active dialog; closed dialogs are inert even during fading.
  document.addEventListener('keydown', e => {
    const top = currentOverlay();
    if (!top || e.key !== 'Tab') return;
    const controls = focusable(top);
    if (!controls.length) { e.preventDefault(); focusElement(top); return; }
    const first = controls[0], last = controls.at(-1), active = document.activeElement;
    if (e.shiftKey && (active === first || !top.contains(active))) { e.preventDefault(); focusElement(last); }
    else if (!e.shiftKey && (active === last || !top.contains(active))) { e.preventDefault(); focusElement(first); }
  });

  /* ========================================================================
     2. Scroll Choreography, Progress Bar, Nav Spy & 3-Plane Depth Parallax
     ======================================================================== */
  const siteNav = $("site-nav");
  const scrollProgress = $("scroll-progress");
  const navSpyLinks = document.querySelectorAll(".nav-link[data-section]");
  const spySections = Array.from(navSpyLinks, link => link.dataset.section).map((id) => ({ id, el: $(id) })).filter((s) => s.el);
  const floatingPlayer = $("floating-player");
  const heroSection = $("hero");
  const heroFrame = $("hero-frame");
  const heroPlaneBg = $("hero-plane-bg");
  const heroPlaneFg = $("hero-plane-fg");
  const heroDepthText = $("hero-depth-text");
  const immerseTrack = $("immerse-track");
  const immerseCard = $("immerse-card");
  const immerseDepthWord = $("immerse-depth-word");
  const immerseCharRig = $("immerse-char-rig");
  const plazaCardEl = $("open-persona-archive");
  const tapedCardEl = $("taped-card");

  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  let heroVisible = false, heroActive = false;
  let depthFrame = 0, vizFrame = 0;
  let runParticles = () => {};
  function syncAnimationLoops() {
    const enabled = !document.hidden && !reducedMotion.matches;
    const active = enabled && heroVisible && !mobileDrawer.classList.contains("open") &&
      !document.querySelector(".overlay-modal.open");
    if (heroActive !== active) {
      heroActive = active;
      heroSection.classList.toggle("motion-paused", !active);
      runParticles(active);
      if (active) requestDepth();
      else {
        cancelAnimationFrame(depthFrame);
        depthFrame = 0;
      }
    }
    const showViz = !document.hidden && $("audio-modal").classList.contains("open");
    if (showViz && !vizFrame) drawViz();
    if (!showViz || !enabled) {
      cancelAnimationFrame(vizFrame);
      vizFrame = 0;
    }
  }
  document.addEventListener("visibilitychange", syncAnimationLoops);
  reducedMotion.addEventListener("change", syncAnimationLoops);

  let targetMx = 0, targetMy = 0, curMx = 0, curMy = 0, scrollDepthY = 0;
  function requestDepth() {
    if (heroActive && !depthFrame) depthFrame = requestAnimationFrame(animateHeroDepth);
  }
  if (heroSection) {
    heroSection.addEventListener("mousemove", (e) => {
      if (!heroActive || window.innerWidth < 860) return;
      const r = heroSection.getBoundingClientRect();
      targetMx = ((e.clientX - r.left) / r.width - 0.5) * 2;
      targetMy = ((e.clientY - r.top) / r.height - 0.5) * 2;
      requestDepth();
    });
    heroSection.addEventListener("mouseleave", () => {
      targetMx = 0;
      targetMy = 0;
      requestDepth();
    });
  }

  const animateHeroDepth = () => {
    depthFrame = 0;
    curMx += (targetMx - curMx) * 0.065;
    curMy += (targetMy - curMy) * 0.065;
    if (Math.abs(targetMx - curMx) + Math.abs(targetMy - curMy) > .002) requestDepth();
    else { curMx = targetMx; curMy = targetMy; }
    const bgX = (curMx * -11).toFixed(2);
    const bgY = (curMy * -6.5).toFixed(2);
    const textX = (curMx * -25).toFixed(2);
    const textY = (curMy * -14 + scrollDepthY).toFixed(2);
    const fgX = (curMx * 14).toFixed(2);
    const fgY = (curMy * 7).toFixed(2);

    if (heroPlaneBg) heroPlaneBg.style.transform = `translate3d(${bgX}px, ${bgY}px, 0)`;
    if (heroDepthText) heroDepthText.style.transform = `translate3d(${textX}px, ${textY}px, 0)`;
    if (heroPlaneFg) heroPlaneFg.style.transform = `translate3d(${fgX}px, ${fgY}px, 0)`;
  };

  const updateScrollEffects = () => {
    const sy = window.scrollY;
    const vh = window.innerHeight || 900;
    const vw = window.innerWidth || 1440;
    const docMax = Math.max(1, document.documentElement.scrollHeight - vh);
    const heroH = heroSection.offsetHeight;
    const reading = !$("reader").hidden;
    const inHero = !reading && sy < heroH;
    const immersive = !reading && immerseTrack?.getBoundingClientRect();
    const getCardRect = el => !reading && vw >= 900 && el && !el.matches(":hover") && el.getBoundingClientRect();
    const plazaRect = getCardRect(plazaCardEl);
    const tapedRect = getCardRect(tapedCardEl);
    let activeId = reading ? "journal" : "hero";
    if (!reading) {
      for (const s of spySections) {
        if (s.el.getBoundingClientRect().top <= vh * 0.42) activeId = s.id;
      }
    }

    // Group geometry reads above, then write styles without forcing another layout.
    if (scrollProgress) {
      const pct = Math.max(0, Math.min(1, sy / docMax));
      scrollProgress.style.transform = `scaleX(${pct.toFixed(4)})`;
      scrollProgress.classList.toggle("visible", sy > 24);
    }

    const pastHero = reading || sy > heroH * 0.78;
    if (pastHero && !siteNav.classList.contains("scrolled") && window.innerWidth <= 860) dockFloatingPlayerNow();
    siteNav.classList.toggle("scrolled", pastHero);
    if (floatingPlayer) floatingPlayer.classList.toggle("on-hero", !pastHero);
    if (inHero !== heroVisible) {
      heroVisible = inHero;
      syncAnimationLoops();
    }
    navSpyLinks.forEach(lnk => {
      const active = lnk.dataset.section === activeId;
      if (lnk.classList.contains("active") !== active) lnk.classList.toggle("active", active);
      if (active && lnk.getAttribute("aria-current") !== "location") lnk.setAttribute("aria-current", "location");
      if (!active && lnk.hasAttribute("aria-current")) lnk.removeAttribute("aria-current");
    });

    if (reading) return;

    if (inHero && heroFrame) {
      scrollDepthY = Math.min(126, sy * 0.25);
      requestDepth();
      const p = Math.max(0, Math.min(1, sy / (heroH * 0.72)));
      const tlX = (p * 7).toFixed(2);
      const trX = (100 - p * 14).toFixed(2);
      const brX = (100 - p * 5).toFixed(2);
      const brY = (100 - p * 12).toFixed(2);
      const blX = (p * 2).toFixed(2);
      const blY = (100 - p * 4).toFixed(2);
      heroFrame.style.clipPath = `polygon(${tlX}% 0%, ${trX}% 0%, ${brX}% ${brY}%, ${blX}% ${blY}%)`;
    }

    if (immersive && immersive.top < vh && immersive.bottom > 0 && immerseCard) {
      const totalScrollable = Math.max(1, immersive.height - vh);
      const progress = Math.max(0, Math.min(1, -immersive.top / totalScrollable));
      const startW = vw <= 580 ? 90 : 74;
      const startH = vw <= 580 ? 58 : 70;
      const curW = startW + (100 - startW) * progress;
      const curH = startH + (100 - startH) * progress;
      const curR = Math.max(0, 28 * (1 - progress * 1.15));
      immerseCard.style.width = `${curW.toFixed(2)}vw`;
      immerseCard.style.height = `${curH.toFixed(2)}vh`;
      immerseCard.style.borderRadius = `${curR.toFixed(1)}px`;

      if (immerseDepthWord) {
        immerseDepthWord.style.transform = `translate3d(-50%, ${(-22 + progress * 34).toFixed(1)}px, 0)`;
      }
      if (immerseCharRig) {
        immerseCharRig.style.transform = `translate3d(-50%, ${(16 - progress * 16).toFixed(1)}px, 0) scale(${(1 + progress * 0.035).toFixed(4)})`;
      }
    }

    // Gentle scroll-linked organic float on tilted editorial cards (desktop)
    if (vw >= 900) {
      if (plazaRect && plazaRect.top < vh && plazaRect.bottom > 0) {
        const r = plazaRect;
        const norm = Math.max(-1, Math.min(1, (r.top + r.height * 0.5 - vh * 0.5) / vh));
        plazaCardEl.style.transform = `translate3d(0, ${(norm * 14).toFixed(1)}px, 0) rotate(${(-1.8 + norm * 1.1).toFixed(2)}deg)`;
      }
      if (tapedRect && tapedRect.top < vh && tapedRect.bottom > 0) {
        const r = tapedRect;
        const norm = Math.max(-1, Math.min(1, (r.top + r.height * 0.5 - vh * 0.5) / vh));
        tapedCardEl.style.transform = `translate3d(0, ${(norm * 16).toFixed(1)}px, 0) rotate(${(-2.0 + norm * 1.3).toFixed(2)}deg)`;
      }
    }
  };

  let scrollTicking = false;
  const onScroll = () => {
    if (!scrollTicking) {
      scrollTicking = true;
      requestAnimationFrame(() => {
        updateScrollEffects();
        scrollTicking = false;
      });
    }
  };
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll, { passive: true });

  // Hidden SVG textures and section-specific masks are otherwise fetched at first paint.
  // Hydrate only when the containing section is near the viewport, including deep links.
  function loadSectionMedia(section) {
    section.querySelectorAll('img[data-defer-src]').forEach(img => {
      if (!img.getAttribute('src')) img.src = img.dataset.deferSrc;
      delete img.dataset.deferSrc;
    });
    section.querySelectorAll('[data-defer-mask]').forEach(el => {
      el.style.setProperty('--char-mask', `url('${el.dataset.deferMask}')`);
      delete el.dataset.deferMask;
    });
  }
  const delayedSections = [...document.querySelectorAll('#home section:not(#projects), #projects [role=tabpanel]')].filter(section => section.querySelector('[data-defer-src],[data-defer-mask]'));
  if ('IntersectionObserver' in window) {
    const mediaObserver = new IntersectionObserver(entries => {
      for (const entry of entries) if (entry.isIntersecting) {
        loadSectionMedia(entry.target);
        mediaObserver.unobserve(entry.target);
      }
    }, { rootMargin: '480px 0px', threshold: 0 });
    delayedSections.forEach(section => mediaObserver.observe(section));
  } else delayedSections.forEach(loadSectionMedia);

  // Staggered scroll reveals for Bento cards, Archive thumbs & Colophon items
  document.querySelectorAll(".bento-card.reveal").forEach((card, i) => {
    card.style.setProperty("--reveal-delay", `${(i % 3) * 85}ms`);
  });

  // Tactile subtle magnetic pull on primary interactive pills (desktop)
  document.querySelectorAll(".explore-pill, .hero-ghost-pill, .nav-cover-btn, .plaza-enter-btn, .fan-apply-btn").forEach((btn) => {
    btn.addEventListener("mousemove", (e) => {
      if (window.innerWidth < 860) return;
      const r = btn.getBoundingClientRect();
      const dx = ((e.clientX - r.left) / r.width - 0.5) * 8;
      const dy = ((e.clientY - r.top) / r.height - 0.5) * 6;
      btn.style.transform = `translate3d(${dx.toFixed(1)}px, ${(dy - 1.5).toFixed(1)}px, 0)`;
    });
    btn.addEventListener("mouseleave", () => {
      btn.style.transform = "";
    });
  });

  // Restore clean hover/scroll handoff for tilted cards
  [plazaCardEl, tapedCardEl].forEach((el) => {
    if (!el) return;
    el.addEventListener("mouseenter", () => { el.style.transform = ""; });
    el.addEventListener("mouseleave", () => { updateScrollEffects(); });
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
      { threshold: 0.02, rootMargin: "0px 0px 90px 0px" }
    );
    revealEls.forEach((el) => io.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add("in-view"));
  }

  document.querySelectorAll(".tilt-card").forEach((card) => {
    card.addEventListener("mousemove", (e) => {
      if (window.innerWidth < 860) return;
      const r = card.getBoundingClientRect();
      const px = e.clientX - r.left;
      const py = e.clientY - r.top;
      card.style.setProperty("--mx", `${px.toFixed(1)}px`);
      card.style.setProperty("--my", `${py.toFixed(1)}px`);
      const x = px / r.width - 0.5;
      const y = py / r.height - 0.5;
      card.style.transform = `perspective(1000px) rotateX(${(-y * 4).toFixed(2)}deg) rotateY(${(x * 4).toFixed(2)}deg) translateY(-3px)`;
    });
    card.addEventListener("mouseleave", () => { card.style.transform = ""; });
  });

  /* ========================================================================
     3. Dual-Plane Scene-Adaptive Atmospheric Particle Engine (BG + FG)
     ======================================================================== */
  let activeSceneTheme = "scene1";
  const bgCanvas = $("hero-bg-particles");
  const fgCanvas = $("hero-fg-particles");

  if (bgCanvas && fgCanvas) {
    const bctx = bgCanvas.getContext("2d");
    const fctx = fgCanvas.getContext("2d");
    let cw = 0, ch = 0;

    const resizeCanvases = () => {
      cw = bgCanvas.clientWidth || window.innerWidth;
      ch = bgCanvas.clientHeight || window.innerHeight;
      // Soft particles need far fewer pixels than text or the original illustration.
      const dpr = Math.min(window.devicePixelRatio || 1, 1.25, Math.sqrt(1200000 / (cw * ch)));
      if (bgCanvas.width === Math.floor(cw * dpr) && bgCanvas.height === Math.floor(ch * dpr)) return;
      [bgCanvas, fgCanvas].forEach((c) => {
        c.width = cw * dpr;
        c.height = ch * dpr;
      });
      bctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      fctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resizeCanvases();
    window.addEventListener("resize", resizeCanvases);

    const makeParticles = (count, isFg) =>
      Array.from({ length: count }, (_, i) => ({
        x: Math.random(),
        y: Math.random(),
        r: isFg ? Math.random() * 4.2 + 2.2 : Math.random() * 2.2 + 0.7,
        vx: (Math.random() - 0.35) * (isFg ? 0.00055 : 0.00028),
        vy: (Math.random() * 0.45 + 0.18) * (isFg ? 0.00085 : 0.00045),
        phase: Math.random() * Math.PI * 2,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 0.03,
        star: i % 9 === 0
      }));

    const bgPts = makeParticles(44, false);
    const fgPts = makeParticles(16, true);

    const drawStar = (ctx, x, y, s, color) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(0, -s);
      ctx.quadraticCurveTo(0, 0, s, 0);
      ctx.quadraticCurveTo(0, 0, 0, s);
      ctx.quadraticCurveTo(0, 0, -s, 0);
      ctx.quadraticCurveTo(0, 0, 0, -s);
      ctx.fill();
      ctx.restore();
    };

    const drawPetal = (ctx, x, y, r, rot, color) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rot);
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.ellipse(0, 0, r * 1.45, r * 0.72, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    };

    const stepLayer = (ctx, pts, isFg, dt) => {
      ctx.clearRect(0, 0, cw, ch);
      for (const p of pts) {
        p.phase += 0.018 * dt;
        p.rot += p.vrot * dt;

        if (activeSceneTheme === "scene4") {
          // Rising crimson moon embers
          p.y -= (p.vy * 0.72) * dt;
          p.x += (Math.sin(p.phase) * 0.00025) * dt;
        } else if (activeSceneTheme === "scene2") {
          // Gentle diagonal falling rose petals
          p.y += (p.vy * 0.9) * dt;
          p.x += (p.vx + Math.sin(p.phase) * 0.00045) * dt;
        } else if (activeSceneTheme === "scene3") {
          // Soft drifting winter snow
          p.y += (p.vy * 1.05) * dt;
          p.x += (Math.sin(p.phase * 0.9) * 0.00038 - 0.00018) * dt;
        } else {
          // Scene 1: Sunlit coastal floating motes drifting gently
          p.x += (Math.abs(p.vx) * 0.8 + 0.00018) * dt;
          p.y += (Math.sin(p.phase) * 0.00024 - 0.00008) * dt;
        }

        if (p.x > 1.05) p.x = -0.05;
        if (p.x < -0.05) p.x = 1.05;
        if (p.y > 1.05) p.y = -0.05;
        if (p.y < -0.05) p.y = 1.05;

        const px = p.x * cw;
        const py = p.y * ch;
        const pulse = 0.35 + 0.55 * (0.5 + 0.5 * Math.sin(p.phase));

        if (activeSceneTheme === "scene2") {
          const alpha = (isFg ? 0.42 : 0.34) * pulse;
          if (p.star && !isFg) drawStar(ctx, px, py, p.r * 2.6, `rgba(255,220,232,${alpha.toFixed(2)})`);
          else drawPetal(ctx, px, py, p.r * (isFg ? 1.1 : 1.0), p.rot, `rgba(255,196,214,${alpha.toFixed(2)})`);
        } else if (activeSceneTheme === "scene3") {
          const alpha = (isFg ? 0.36 : 0.48) * pulse;
          const grad = ctx.createRadialGradient(px, py, 0, px, py, p.r * (isFg ? 2.4 : 1.4));
          grad.addColorStop(0, `rgba(255,252,255,${alpha.toFixed(2)})`);
          grad.addColorStop(1, "rgba(255,252,255,0)");
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(px, py, p.r * (isFg ? 2.4 : 1.4), 0, Math.PI * 2);
          ctx.fill();
        } else if (activeSceneTheme === "scene4") {
          const alpha = (isFg ? 0.38 : 0.52) * pulse;
          if (p.star) drawStar(ctx, px, py, p.r * 2.4, `rgba(255,212,226,${alpha.toFixed(2)})`);
          else {
            ctx.fillStyle = `rgba(255,108,136,${alpha.toFixed(2)})`;
            ctx.beginPath();
            ctx.arc(px, py, p.r * 0.9, 0, Math.PI * 2);
            ctx.fill();
          }
        } else {
          // Scene 1 sunlit dust motes + occasional faint ✦
          const alpha = (isFg ? 0.32 : 0.46) * pulse;
          if (p.star) {
            drawStar(ctx, px, py, p.r * 2.4, `rgba(235,232,255,${alpha.toFixed(2)})`);
          } else {
            const grad = ctx.createRadialGradient(px, py, 0, px, py, p.r * (isFg ? 2.5 : 1.5));
            grad.addColorStop(0, `rgba(255,250,224,${alpha.toFixed(2)})`);
            grad.addColorStop(1, "rgba(255,250,224,0)");
            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.arc(px, py, p.r * (isFg ? 2.5 : 1.5), 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }
    };

    let particleFrame = 0, lastDraw = 0;
    const tickParticles = time => {
      const elapsed = time - lastDraw;
      if (elapsed >= 1000 / 30 - 1) {
        const dt = Math.min(elapsed, 60) * .06;
        stepLayer(bctx, bgPts, false, dt);
        stepLayer(fctx, fgPts, true, dt);
        lastDraw = time;
      }
      particleFrame = requestAnimationFrame(tickParticles);
    };
    runParticles = active => {
      cancelAnimationFrame(particleFrame);
      if (active) {
        lastDraw = performance.now();
        particleFrame = requestAnimationFrame(tickParticles);
      }
    };
  }

  /* ========================================================================
     4. 「扇面画屏」 4-Panel Folding Fan Switcher (4 Original Artworks + Matched Scenes)
     ======================================================================== */
  const heroCovers = [
    {
      theme: "scene1",
      bg: "assets/bg-scene-1.jpg",
      fg: "assets/art-sailor-fg.png?v=4",
      label: "COVER 01 / 04 · Meridies",
      title: "Meridies · Coastal Afternoon"
    },
    {
      theme: "scene2",
      bg: "assets/bg-scene-2.jpg",
      fg: "assets/art-maid-fg.png?v=6",
      label: "COVER 02 / 04 · Rosarium",
      title: "Rosarium · Rose Conservatory"
    },
    {
      theme: "scene3",
      bg: "assets/bg-scene-3.jpg",
      fg: "assets/art-scarf-fg.png?v=6",
      label: "COVER 03 / 04 · Bruma",
      title: "Bruma · Winter Harbor"
    },
    {
      theme: "scene4",
      bg: "assets/bg-scene-4.jpg",
      fg: "assets/art-moon-fg.png?v=4",
      label: "COVER 04 / 04 · Luna Rubra",
      title: "Luna Rubra · Crimson Moon"
    }
  ];

  const preloadImg = (src, masked = false) =>
    new Promise((resolve) => {
      const im = new Image();
      if (masked && location.protocol !== "file:") im.crossOrigin = "anonymous";
      im.decoding = "async";
      im.src = src;
      if (im.decode) im.decode().then(resolve).catch(resolve);
      else {
        im.onload = resolve;
        im.onerror = resolve;
      }
    });

  let activeCoverIdx = Number(storageGet("wloeve_cover_v13") || "0");
  if (!heroCovers[activeCoverIdx]) activeCoverIdx = 0;
  let previewCoverIdx = activeCoverIdx;

  const fanBlades = document.querySelectorAll(".fan-blade");
  const fanDots = document.querySelectorAll(".fan-dot");
  let fanBgSwapTimer = null;

  const syncFanUI = (idx, animateBg = false) => {
    previewCoverIdx = (idx + heroCovers.length) % heroCovers.length;
    const c = heroCovers[previewCoverIdx];
    clearTimeout(fanBgSwapTimer);
    const previewBg = $("fan-preview-bg");
    if (previewBg) {
      if (animateBg && !previewBg.src.endsWith(c.bg)) {
        previewBg.classList.add("fading");
        fanBgSwapTimer = setTimeout(() => {
          if (!$("fan-modal").classList.contains("open")) return;
          preloadImg(c.fg, true);
          previewBg.src = c.bg;
          previewBg.classList.remove("fading");
        }, 120);
      } else {
        previewBg.src = c.bg;
        previewBg.classList.remove("fading");
      }
    }
    $("fan-counter").textContent = `${pad(previewCoverIdx + 1)} / 04`;
    $("fan-name").textContent = c.title;
    fanBlades.forEach((b) => b.classList.toggle("active", Number(b.dataset.cover) === previewCoverIdx));
    fanDots.forEach((d) => d.classList.toggle("active", Number(d.dataset.fanDot) === previewCoverIdx));
  };

  let coverSwapToken = 0;
  const applyHeroCover = (idx, animate = true) => {
    activeCoverIdx = idx;
    storageSet("wloeve_cover_v13", String(idx));
    const c = heroCovers[idx];
    const bgImg = $("hero-bg-img");
    const rig = $("hero-char-rig");
    const fgImg = $("hero-fg-img");
    const veil = $("hero-transition-veil");
    const token = ++coverSwapToken;

    const commitSwap = () => {
      if (token !== coverSwapToken) return;
      activeSceneTheme = c.theme;
      if (heroSection) heroSection.dataset.theme = c.theme;
      if (bgImg) {
        bgImg.src = c.bg;
        bgImg.style.opacity = "1";
      }
      if (rig) {
        rig.className = `hero-char-rig theme-${c.theme}`;
        rig.style.setProperty("--char-mask", `url('${c.fg}')`);
      }
      if (fgImg) {
        fgImg.src = c.fg;
        fgImg.alt = c.title;
      }
    };

    if (animate && rig && bgImg) {
      // Keep the current scene visible until both new layers have decoded.
      Promise.all([preloadImg(c.bg), preloadImg(c.fg, true)]).then(() => {
        if (token !== coverSwapToken) return;
        rig.classList.add("switching");
        bgImg.style.opacity = "0.28";
        if (veil) {
          veil.classList.remove("sweeping");
          void veil.offsetWidth;
          veil.classList.add("sweeping");
        }
        setTimeout(commitSwap, 210);
      });
    } else {
      commitSwap();
    }
    $("hero-cover-meta").textContent = c.label;
    syncFanUI(idx);
  };
  applyHeroCover(activeCoverIdx, false);

  fanBlades.forEach((blade) => {
    const idx = Number(blade.dataset.cover);
    blade.addEventListener("mouseenter", () => syncFanUI(idx, true));
    blade.addEventListener("focus", () => syncFanUI(idx, true));
    blade.addEventListener("click", () => {
      applyHeroCover(idx, true);
      playTone(659.25, 0.35, "bell");
      closeModal("fan-modal");
    });
    blade.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        applyHeroCover(idx, true);
        playTone(659.25, 0.35, "bell");
        closeModal("fan-modal");
      }
    });
  });

  fanDots.forEach((dot) => {
    const idx = Number(dot.dataset.fanDot);
    dot.addEventListener("click", () => {
      syncFanUI(idx, true);
      playTone(523.25 + idx * 65, 0.22, "bell");
    });
  });

  if ($("fan-apply-btn")) {
    $("fan-apply-btn").addEventListener("click", () => {
      applyHeroCover(previewCoverIdx, true);
      playTone(659.25, 0.35, "bell");
      closeModal("fan-modal");
    });
  }

  $("open-fan-btn").addEventListener("click", () => { syncFanUI(activeCoverIdx, false); openModal("fan-modal"); });
  $("drawer-fan-btn").addEventListener("click", () => { syncFanUI(activeCoverIdx, false); openModal("fan-modal"); });
  $("footer-fan-btn").addEventListener("click", () => { syncFanUI(activeCoverIdx, false); openModal("fan-modal"); });

  /* ========================================================================
     5. Original Artwork Lightbox (Clean Minimal Labels, Smooth Crossfade)
     ======================================================================== */
  const galleryWorks = [
    { src: "assets/art-sailor.jpg", title: "Wloeve · 原画 01", sub: "水手服 · 自设原画 / 画师：大小姐" },
    { src: "assets/art-scarf.jpg", title: "Wloeve · 原画 02", sub: "围巾 · 自设原画 / 画师：大小姐" },
    { src: "assets/art-maid.jpg", title: "Wloeve · 原画 03", sub: "女仆装 · 自设原画 / 画师：大小姐" },
    { src: "assets/avatar.png", thumb: "assets/avatar-128.webp", title: "Wloeve · 原画 04", sub: "肖像 · 自设原画 / 画师：大小姐" }
  ];

  const lbImage = $("lb-img");
  const lbWindow = $("lb-window");
  const lbZoom = $("lb-zoom");
  const lbThumbs = $("lb-thumbs");
  let lbIdx = 0;
  let lbSwapTimer = null;
  let zoomed = false;
  let panX = 0, panY = 0;
  let gesture = null;

  // At 2x, the image can move half of its original size in either direction.
  function panImage(x, y) {
    const clamp = (delta, limit) => Math.max(-limit, Math.min(limit, delta));
    panX = clamp(x, lbWindow.clientWidth / 2);
    panY = clamp(y, lbWindow.clientHeight / 2);
    lbImage.style.transform = "translate(" + panX + "px," + panY + "px) scale(2)";
  }
  function setZoom(on, point) {
    gesture = null;
    zoomed = on;
    lbWindow.classList.toggle("zoomed", on);
    lbZoom.setAttribute("aria-pressed", String(on));
    lbZoom.textContent = on ? "还原 1×" : "放大 2×";
    if (!on) {
      lbImage.style.transform = "";
      return;
    }
    const box = lbWindow.getBoundingClientRect();
    panImage(point ? box.left + box.width / 2 - point.clientX : 0,
      point ? box.top + box.height / 2 - point.clientY : 0);
  }
  lbZoom.onclick = () => setZoom(!zoomed);
  lbImage.addEventListener("dblclick", event => {
    event.preventDefault();
    setZoom(!zoomed, event);
  });
  window.addEventListener("resize", () => { if (zoomed) panImage(panX, panY); });

  const renderLightbox = (animate = false) => {
    const item = galleryWorks[lbIdx];
    setZoom(false);
    for (const [i, thumb] of Array.from(lbThumbs.children).entries()) {
      thumb.setAttribute("aria-pressed", String(i === lbIdx));
    }
    const applyMeta = () => {
      lbImage.src = item.src;
      lbImage.alt = item.sub;
      $("lb-index").textContent = pad(lbIdx + 1) + " / " + pad(galleryWorks.length);
      $("lb-title").textContent = item.title;
      $("lb-sub").textContent = item.sub;
      lbImage.classList.remove("swapping");
    };
    clearTimeout(lbSwapTimer);
    if (animate && !reducedMotion.matches) {
      lbImage.classList.add("swapping");
      lbSwapTimer = setTimeout(applyMeta, 120);
    } else {
      applyMeta();
    }
  };
  function selectArt(index, animate = true) {
    lbIdx = (index + galleryWorks.length) % galleryWorks.length;
    renderLightbox(animate);
  }
  const openGalleryAt = (idx = 0) => {
    if (!lbThumbs.childElementCount) {
      galleryWorks.forEach((work, i) => {
        const button = document.createElement("button");
        button.type = "button";
        button.setAttribute("aria-label", work.title);
        const img = new Image();
        img.alt = "";
        img.decoding = "async";
        img.src = work.thumb || work.src;
        button.append(img);
        button.onclick = () => selectArt(i);
        lbThumbs.append(button);
      });
    }
    selectArt(idx, false);
    openModal("lightbox");
  };
  $("lb-prev").onclick = () => selectArt(lbIdx - 1);
  $("lb-next").onclick = () => selectArt(lbIdx + 1);
  // Touch swipes change slides only at fit size. At 2x the same gesture pans.
  lbImage.addEventListener("pointerdown", event => {
    if (!event.isPrimary || event.button > 0 || (!zoomed && event.pointerType !== "touch")) {
      gesture = null;
      return;
    }
    if (zoomed && event.isTrusted) {
      lbImage.setPointerCapture(event.pointerId);
    }
    gesture = { x: event.clientX, y: event.clientY, id: event.pointerId, panX, panY };
  });
  lbImage.addEventListener("pointermove", event => {
    if (zoomed && gesture?.id === event.pointerId) {
      panImage(gesture.panX + event.clientX - gesture.x, gesture.panY + event.clientY - gesture.y);
    }
  });
  lbImage.addEventListener("pointerup", event => {
    if (gesture?.id !== event.pointerId) return;
    const dx = event.clientX - gesture.x, dy = event.clientY - gesture.y;
    gesture = null;
    if (!zoomed && Math.abs(dx) >= 42 && Math.abs(dx) > Math.abs(dy) * 1.5) selectArt(lbIdx + (dx < 0 ? 1 : -1));
  });
  lbImage.addEventListener("pointercancel", () => { gesture = null; });
  lbImage.addEventListener("lostpointercapture", () => { gesture = null; });

  $("open-persona-archive").addEventListener("click", () => openGalleryAt(0));
  $("taped-card").addEventListener("click", () => openGalleryAt(1));
  document.querySelectorAll("[data-open-gallery]").forEach((btn) => {
    btn.addEventListener("click", () => openGalleryAt(Number(btn.dataset.openGallery)));
  });

  /* ========================================================================
     6. Bento Triggers & Ending Gemini Backstage Triggers
     ======================================================================== */
  document.querySelectorAll("[data-bento-action]").forEach((card) => {
    card.addEventListener("click", () => {
      const act = card.dataset.bentoAction;
      if (act === "gallery") openGalleryAt(0);
      if (act === "audio") openModal("audio-modal");
      if (act === "fan") { syncFanUI(activeCoverIdx); openModal("fan-modal"); }
      if (act === "piano") openModal("piano-modal");
      if (act === "wish") openModal("wish-modal");
      if (act === "timer") openModal("timer-modal");
    });
  });

  $("nav-audio-open").addEventListener("click", () => openModal("audio-modal"));
  $("drawer-audio-btn").addEventListener("click", () => openModal("audio-modal"));
  $("footer-audio-btn").addEventListener("click", () => openModal("audio-modal"));
  $("pulse-open-audio").addEventListener("click", () => openModal("audio-modal"));

  // Ending Gemini triggers (no longer blocked by floating-player!)
  $("colophon-gemini-peek").addEventListener("click", () => openModal("gemini-modal"));
  $("colophon-gemini-btn").addEventListener("click", () => openModal("gemini-modal"));
  $("footer-gemini-btn").addEventListener("click", () => openModal("gemini-modal"));
  $("fp-chibi-egg").addEventListener("click", () => openModal("gemini-modal"));

  $("slot-secret-star").addEventListener("click", (e) => {
    spawnGemSpark(e.clientX, e.clientY);
    playTone(880, 0.35, "bell");
    showSecretToast("✦ 试试在右下角 CHEAT 输入 520 再拉杆吧");
  });

  /* ========================================================================
     7. Hi-Fi Audio Engine + Real Album Covers + Persistent Floating Player
     ======================================================================== */
  const audioEls = [$("bgm-audio"), $("bgm-audio-2"), $("bgm-audio-3"), $("bgm-audio-4")];
  const canRouteMedia = window.location.protocol === "http:" || window.location.protocol === "https:";
  const linkedMedia = new WeakSet();

  let audioCtx = null, masterGain = null, analyser = null, freqData = null, volumeLevel = 0.75;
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

  const attachMedia = (el) => {
    if (!el || !canRouteMedia || linkedMedia.has(el)) return;
    try {
      ensureAudio();
      const src = audioCtx.createMediaElementSource(el);
      src.connect(masterGain);
      linkedMedia.add(el);
      el.volume = 1;
    } catch {
      el.volume = volumeLevel;
    }
  };
  audioEls.forEach((a) => { if (a) a.volume = volumeLevel; });

  const volSlider = $("volume-slider");
  const fpVolSlider = $("fp-vol");
  const syncVolume = (pct) => {
    setRangeFill(volSlider, pct);
    setRangeFill(fpVolSlider, pct);
    if (volSlider) volSlider.value = String(pct);
    if (fpVolSlider) fpVolSlider.value = String(pct);
    volumeLevel = pct / 100;
    if (masterGain) masterGain.gain.value = volumeLevel;
    audioEls.forEach((a) => { if (a && !linkedMedia.has(a)) a.volume = volumeLevel; });
  };
  syncVolume(75);
  volSlider.addEventListener("input", () => syncVolume(Number(volSlider.value)));
  fpVolSlider.addEventListener("input", () => syncVolume(Number(fpVolSlider.value)));

  // Real embedded album covers extracted directly from assets/bgm*.mp4
  const tracks = [
    { type: "audio", audioIdx: 0, cover: "assets/cover-bgm-1.jpg", num: "BGM · 01", title: "Vespera · Tide at Twilight", short: "Vespera", mood: "80 BPM · Sunset City Pop · ✦ Gemini" },
    { type: "audio", audioIdx: 1, cover: "assets/cover-bgm-2.jpg", num: "BGM · 02", title: "Nocturnum · Midnight Horizon", short: "Nocturnum", mood: "80 BPM · J-Dream Pop · ✦ Gemini" },
    { type: "audio", audioIdx: 2, cover: "assets/cover-bgm-3.jpg", num: "BGM · 03", title: "Aestas · Ticket to August", short: "Aestas", mood: "120 BPM · Summer Pop · ✦ Gemini" },
    { type: "audio", audioIdx: 3, cover: "assets/cover-bgm-4.jpg", num: "BGM · 04", title: "Sidus · Orion at the Window", short: "Sidus", mood: "120 BPM · Artcore Dream · ✦ Gemini" },
    { type: "synth", cover: "assets/cover-bgm-2.jpg", num: "SYNTH · 01", title: "Resonantia · Live Synth", short: "Resonantia", mood: "Rhodes EP · 92 BPM · Live Synth", bpm: 92, chords: [[261.63, 329.63, 392, 493.88], [246.94, 311.13, 369.99, 440], [220, 261.63, 329.63, 392], [196, 246.94, 293.66, 349.23]], arp: [523.25, 659.25, 783.99, 987.77, 880, 783.99, 659.25, 587.33] }
  ];

  let currentTrack = 0, isPlaying = false, isBeatOn = true, isRainOn = false, isSingleLoop = false;
  let stepTimer = null, stepCount = 0, rainNode = null;
  const trackPills = document.querySelectorAll(".t-pill");
  const fpTrackItems = document.querySelectorAll(".fp-track-item");
  const seekInput = $("bgm-seek");
  const fpSeekInput = $("fp-seek");

  const updateMediaSession = () => {
    if (!("mediaSession" in navigator)) return;
    const t = tracks[currentTrack];
    try {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: t.title,
        artist: "Gemini · Wloeve Atelier",
        album: "FM 88.6",
        artwork: [{ src: t.cover, sizes: "900x900", type: "image/jpeg" }]
      });
    } catch {}
  };

  const syncAudioUI = () => {
    const t = tracks[currentTrack];
    $("turntable-stage").classList.toggle("playing", isPlaying);
    if ($("card-vinyl-stage")) $("card-vinyl-stage").classList.toggle("playing", isPlaying);
    if (floatingPlayer) floatingPlayer.classList.toggle("playing", isPlaying);
    $("nav-eq-btn").classList.toggle("playing", isPlaying);
    $("play-toggle-btn").textContent = isPlaying ? "⏸ 暂停播放" : "▶ 开始播放";
    $("hero-play-text").textContent = isPlaying ? `播放中 · ${t.short}` : "FM 88.6 收听";
    $("bento-track-badge").textContent = isPlaying ? `♪ 播放中 · ${t.short}` : `♪ ${t.short}`;
    document.querySelectorAll("[data-song]").forEach(button => {
      const index = Number(button.dataset.song);
      const active = isPlaying && currentTrack === index;
      button.classList.toggle("playing", active);
      button.textContent = (active ? "Ⅱ　暂停" : "▶　播放") + "《" + tracks[index].short + "》";
    });
    if ($("pulse-audio")) $("pulse-audio").textContent = isPlaying ? `ON AIR · ${t.short}` : "STANDBY";
  };

  const syncSeekUI = (curSec, durSec, isLive = false) => {
    if (isLive) {
      $("time-current").textContent = "LIVE";
      $("time-total").textContent = "∞";
      $("fp-time-cur").textContent = "LIVE";
      $("fp-time-tot").textContent = "∞";
      seekInput.value = "100";
      fpSeekInput.value = "100";
      setRangeFill(seekInput, 100);
      setRangeFill(fpSeekInput, 100);
      if ($("fp-progress-fill")) $("fp-progress-fill").style.width = "100%";
      if (floatingPlayer) floatingPlayer.style.setProperty("--fp-pct", "100%");
      return;
    }
    const pct = durSec ? (curSec / durSec) * 100 : 0;
    const cTxt = fmtTime(curSec);
    const dTxt = durSec ? fmtTime(durSec) : "--:--";
    $("time-current").textContent = cTxt;
    $("time-total").textContent = dTxt;
    $("fp-time-cur").textContent = cTxt;
    $("fp-time-tot").textContent = dTxt;
    seekInput.value = String(pct);
    fpSeekInput.value = String(pct);
    setRangeFill(seekInput, pct);
    setRangeFill(fpSeekInput, pct);
    if ($("fp-progress-fill")) $("fp-progress-fill").style.width = `${pct.toFixed(2)}%`;
    if (floatingPlayer) floatingPlayer.style.setProperty("--fp-pct", `${pct.toFixed(2)}%`);
  };

  const pulseSwapText = (el) => {
    if (!el) return;
    el.classList.remove("track-swap-anim");
    void el.offsetWidth;
    el.classList.add("track-swap-anim");
  };

  let lastRenderedTrack = -1;
  const renderTrack = () => {
    const t = tracks[currentTrack];
    const changed = lastRenderedTrack !== -1 && lastRenderedTrack !== currentTrack;
    lastRenderedTrack = currentTrack;
    $("track-num").textContent = t.num;
    $("track-title").textContent = t.title;
    $("track-mood").textContent = t.mood;
    $("track-cover").src = t.cover;
    if ($("deck-jacket-img")) $("deck-jacket-img").src = t.cover;
    if ($("bento-vinyl-sleeve")) $("bento-vinyl-sleeve").src = t.cover;
    if ($("bento-vinyl-label")) $("bento-vinyl-label").src = t.cover;
    if ($("bento-album-aura")) $("bento-album-aura").src = t.cover;
    $("fp-disc-art").src = t.cover;
    $("fp-title").textContent = t.short;
    $("fp-badge").textContent = t.type === "audio" ? `${pad(t.audioIdx + 1)} / 04 · ✦` : "SYNTH · LIVE";
    $("seek-row").style.opacity = t.type === "audio" ? "1" : "0.35";
    if (changed) {
      pulseSwapText($("fp-title"));
      pulseSwapText($("track-title"));
    }

    if (t.type !== "audio") {
      syncSeekUI(0, 0, true);
    } else {
      const el = audioEls[t.audioIdx];
      syncSeekUI(el ? el.currentTime : 0, el?.duration || 0, false);
    }

    trackPills.forEach((p) => p.classList.toggle("active", currentTrack === Number(p.dataset.trackIdx)));
    fpTrackItems.forEach((item) => item.classList.toggle("active", t.type === "audio" && Number(item.dataset.fpTrack) === t.audioIdx));
    syncAudioUI();
    updateMediaSession();
  };
  renderTrack();

  audioEls.forEach((el, idx) => {
    if (!el) return;
    el.addEventListener("timeupdate", () => {
      const t = tracks[currentTrack];
      if (t.type !== "audio" || t.audioIdx !== idx) return;
      syncSeekUI(el.currentTime, el.duration || 0, false);
    });
    el.addEventListener("loadedmetadata", () => {
      if (el.dataset.pendingSeek) {
        el.currentTime = Number(el.dataset.pendingSeek) * el.duration / 100;
        delete el.dataset.pendingSeek;
      }
      const t = tracks[currentTrack];
      if (t.type === "audio" && t.audioIdx === idx) syncSeekUI(el.currentTime, el.duration || 0, false);
    });
    el.addEventListener("ended", () => {
      if (isSingleLoop) {
        el.currentTime = 0;
        el.play().catch(() => {});
      } else {
        currentTrack = (idx + 1) % 4;
        renderTrack();
        startPlayer();
      }
    });
  });

  const handleSeek = (pct) => {
    const t = tracks[currentTrack];
    if (t.type !== "audio") return;
    setRangeFill(seekInput, pct);
    setRangeFill(fpSeekInput, pct);
    if ($("fp-progress-fill")) $("fp-progress-fill").style.width = `${pct.toFixed(2)}%`;
    if (floatingPlayer) floatingPlayer.style.setProperty("--fp-pct", `${pct.toFixed(2)}%`);
    const el = audioEls[t.audioIdx];
    if (!el) return;
    if (el.duration) el.currentTime = (pct / 100) * el.duration;
    else {
      el.dataset.pendingSeek = pct;
      el.preload = "metadata";
    }
  };
  seekInput.addEventListener("input", () => handleSeek(Number(seekInput.value)));
  fpSeekInput.addEventListener("input", () => handleSeek(Number(fpSeekInput.value)));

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
      g.gain.exponentialRampToValueAtTime(0.0008, now + dur * 1.45);
      [1, 2.002].forEach((m, i) => {
        const o = audioCtx.createOscillator(), og = audioCtx.createGain();
        o.type = "sine"; o.frequency.setValueAtTime(freq * m, now);
        og.gain.value = i === 0 ? 1 : 0.22;
        o.connect(og); og.connect(f); o.start(now); o.stop(now + dur * 1.55);
      });
    } else if (voice === "dream") {
      f.frequency.setValueAtTime(1400, now); f.frequency.exponentialRampToValueAtTime(420, now + dur * 1.2);
      g.gain.setValueAtTime(0.001, now); g.gain.linearRampToValueAtTime(0.075, now + 0.06); g.gain.exponentialRampToValueAtTime(0.0008, now + dur * 1.4);
      [-6, 6].forEach((det) => {
        const o = audioCtx.createOscillator();
        o.type = "sawtooth"; o.frequency.setValueAtTime(freq, now); o.detune.setValueAtTime(det, now);
        o.connect(f); o.start(now); o.stop(now + dur * 1.5);
      });
    } else {
      f.frequency.setValueAtTime(2200, now); f.frequency.exponentialRampToValueAtTime(680, now + dur);
      g.gain.setValueAtTime(0.001, now); g.gain.linearRampToValueAtTime(0.14, now + 0.014); g.gain.exponentialRampToValueAtTime(0.0008, now + dur * 1.15);
      const o1 = audioCtx.createOscillator();
      o1.type = "triangle"; o1.frequency.setValueAtTime(freq, now); o1.connect(f); o1.start(now); o1.stop(now + dur * 1.25);
      const tine = audioCtx.createOscillator(), tg = audioCtx.createGain();
      tine.type = "sine"; tine.frequency.setValueAtTime(freq * 2, now);
      tg.gain.setValueAtTime(0.24, now); tg.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
      tine.connect(tg); tg.connect(f); tine.start(now); tine.stop(now + 0.18);
    }
  };

  const playChord = (freqs, dur) => {
    const now = audioCtx.currentTime, g = audioCtx.createGain(), f = audioCtx.createBiquadFilter();
    f.type = "lowpass"; f.frequency.setValueAtTime(1550, now); f.frequency.exponentialRampToValueAtTime(560, now + dur);
    g.gain.setValueAtTime(0.001, now); g.gain.linearRampToValueAtTime(0.11, now + 0.08); g.gain.exponentialRampToValueAtTime(0.001, now + dur);
    f.connect(g); g.connect(masterGain);
    freqs.forEach((hz) => { const o = audioCtx.createOscillator(); o.type = "triangle"; o.frequency.setValueAtTime(hz, now); o.connect(f); o.start(now); o.stop(now + dur + 0.05); });
  };
  const playKick = () => {
    const now = audioCtx.currentTime, o = audioCtx.createOscillator(), g = audioCtx.createGain();
    o.type = "sine"; o.frequency.setValueAtTime(116, now); o.frequency.exponentialRampToValueAtTime(42, now + 0.12);
    g.gain.setValueAtTime(0.16, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    o.connect(g); g.connect(masterGain); o.start(now); o.stop(now + 0.15);
  };
  const playHat = () => {
    const now = audioCtx.currentTime, o = audioCtx.createOscillator(), g = audioCtx.createGain();
    o.type = "square"; o.frequency.setValueAtTime(6400, now);
    g.gain.setValueAtTime(0.014, now); g.gain.exponentialRampToValueAtTime(0.0005, now + 0.035);
    o.connect(g); g.connect(masterGain); o.start(now); o.stop(now + 0.04);
  };

  const stopPlayer = (ui = true) => {
    clearInterval(stepTimer); stepTimer = null;
    audioEls.forEach((a) => { if (a) a.pause(); });
    isPlaying = false;
    if (ui) syncAudioUI();
  };

  const startPlayer = () => {
    window.dispatchEvent(new Event("wloeve:main-audio-start"));
    ensureAudio(); stopPlayer(false);
    const t = tracks[currentTrack];
    isPlaying = true;
    syncAudioUI();
    updateMediaSession();

    if (t.type === "audio") {
      const el = audioEls[t.audioIdx];
      if (el) {
        attachMedia(el);
        el.play().catch(error => {
          if (error.name === "AbortError" || !isPlaying || tracks[currentTrack] !== t) return;
          currentTrack = 4;
          renderTrack();
          startPlayer();
        });
        return;
      }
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

  const togglePlay = () => (isPlaying ? stopPlayer() : startPlayer());

  document.querySelectorAll("[data-song]").forEach(button => {
    button.addEventListener("click", () => {
      const index = Number(button.dataset.song);
      if (currentTrack === index) togglePlay();
      else {
        currentTrack = index;
        renderTrack();
        startPlayer();
      }
      wakeFloatingPlayer(4400);
    });
  });

  const toggleRain = () => {
    ensureAudio();
    if (!isRainOn) {
      const len = audioCtx.sampleRate * 3;
      const buf = audioCtx.createBuffer(1, len, audioCtx.sampleRate), d = buf.getChannelData(0);
      let b0 = 0, b1 = 0, b2 = 0;
      for (let i = 0; i < len; i++) {
        const w = Math.random() * 2 - 1;
        b0 = 0.997 * b0 + w * 0.029; b1 = 0.985 * b1 + w * 0.032; b2 = 0.95 * b2 + w * 0.048;
        let s = (b0 + b1 + b2) * 0.65;
        if (Math.random() < 0.00035) s += (Math.random() - 0.5) * 0.45;
        d[i] = s;
      }
      rainNode = audioCtx.createBufferSource(); rainNode.buffer = buf; rainNode.loop = true;
      const f = audioCtx.createBiquadFilter(), g = audioCtx.createGain();
      f.type = "bandpass"; f.frequency.value = 1080; g.gain.value = 0.09;
      rainNode.connect(f); f.connect(g); g.connect(masterGain); rainNode.start();
      isRainOn = true;
    } else {
      if (rainNode) { rainNode.stop(); rainNode.disconnect(); rainNode = null; }
      isRainOn = false;
    }
    $("rain-toggle-btn").classList.toggle("active", isRainOn);
    $("fp-rain-btn").classList.toggle("active", isRainOn);
  };

  // Unified Morphing Vinyl Capsule State Machine (Zero-Jitter Auto-Dock)
  let fpDockTimer = null;
  let fpHovered = false;
  let fpFocused = false;
  let fpManualCooldownUntil = 0;
  const FP_IDLE_MS = 4200;

  const scheduleFpDock = (delay = FP_IDLE_MS) => {
    clearTimeout(fpDockTimer);
    if (!floatingPlayer) return;
    if (fpHovered || fpFocused || floatingPlayer.classList.contains("expanded")) return;
    fpDockTimer = setTimeout(() => {
      if (!fpHovered && !fpFocused && !floatingPlayer.classList.contains("expanded")) {
        floatingPlayer.classList.add("docked");
      }
    }, delay);
  };

  const wakeFloatingPlayer = (holdMs = FP_IDLE_MS) => {
    if (!floatingPlayer) return;
    clearTimeout(fpDockTimer);
    floatingPlayer.classList.remove("docked");
    scheduleFpDock(holdMs);
  };

  const dockFloatingPlayerNow = () => {
    if (!floatingPlayer) return;
    clearTimeout(fpDockTimer);
    setFpExpanded(false);
    fpManualCooldownUntil = Date.now() + 700;
    floatingPlayer.classList.add("docked");
  };

  if (floatingPlayer) {
    floatingPlayer.addEventListener("pointerenter", () => {
      fpHovered = true;
      clearTimeout(fpDockTimer);
      if (Date.now() > fpManualCooldownUntil) {
        floatingPlayer.classList.remove("docked");
      }
    });
    floatingPlayer.addEventListener("pointerleave", () => {
      fpHovered = false;
      fpManualCooldownUntil = 0;
      scheduleFpDock(2200);
    });
    floatingPlayer.addEventListener("focusin", () => {
      fpFocused = true;
      clearTimeout(fpDockTimer);
      floatingPlayer.classList.remove("docked");
    });
    floatingPlayer.addEventListener("focusout", (e) => {
      if (!floatingPlayer.contains(e.relatedTarget)) {
        fpFocused = false;
        scheduleFpDock(2200);
      }
    });

    // Subtle bottom-right corner proximity bloom on desktop
    let cornerWakeLock = false;
    window.addEventListener(
      "mousemove",
      (e) => {
        if (window.innerWidth < 860 || Date.now() <= fpManualCooldownUntil) return;
        const nearCorner = window.innerWidth - e.clientX < 98 && window.innerHeight - e.clientY < 98;
        if (nearCorner && floatingPlayer.classList.contains("docked") && !cornerWakeLock) {
          cornerWakeLock = true;
          wakeFloatingPlayer(3600);
          setTimeout(() => { cornerWakeLock = false; }, 500);
        }
      },
      { passive: true }
    );

    // Gracefully fold into jewel vinyl orb after initial discovery beat
    scheduleFpDock(4000);
  }

  $("play-toggle-btn").addEventListener("click", () => { togglePlay(); wakeFloatingPlayer(4400); });
  $("vinyl-assembly").addEventListener("click", () => { togglePlay(); wakeFloatingPlayer(4400); });
  $("nav-eq-btn").addEventListener("click", () => { togglePlay(); wakeFloatingPlayer(4400); });
  $("hero-play-btn").addEventListener("click", () => {
    wakeFloatingPlayer(5200);
    if (!isPlaying) startPlayer();
    else setFpExpanded(true);
  });
  $("prev-track-btn").addEventListener("click", () => { currentTrack = (currentTrack - 1 + tracks.length) % tracks.length; stepCount = 0; renderTrack(); wakeFloatingPlayer(4400); if (isPlaying) startPlayer(); });
  $("next-track-btn").addEventListener("click", () => { currentTrack = (currentTrack + 1) % tracks.length; stepCount = 0; renderTrack(); wakeFloatingPlayer(4400); if (isPlaying) startPlayer(); });
  trackPills.forEach((p) => p.addEventListener("click", () => { currentTrack = Number(p.dataset.trackIdx); stepCount = 0; renderTrack(); wakeFloatingPlayer(4400); startPlayer(); }));
  $("beat-toggle-btn").addEventListener("click", () => { isBeatOn = !isBeatOn; $("beat-toggle-btn").classList.toggle("active", isBeatOn); });
  $("rain-toggle-btn").addEventListener("click", toggleRain);

  const setFpExpanded = (open) => {
    if (open) {
      loadTrackCovers();
      loadSectionMedia($("fp-drawer"));
    }
    floatingPlayer.classList.toggle("expanded", open);
    $("fp-drawer").setAttribute("aria-hidden", String(!open));
    if (open) {
      clearTimeout(fpDockTimer);
      floatingPlayer.classList.remove("docked");
    } else {
      scheduleFpDock(2800);
    }
  };

  $("fp-play").addEventListener("click", () => { togglePlay(); wakeFloatingPlayer(4400); });
  $("fp-disc-btn").addEventListener("click", () => {
    if (floatingPlayer.classList.contains("docked")) {
      wakeFloatingPlayer(5000);
    } else {
      togglePlay();
      wakeFloatingPlayer(4400);
    }
  });
  $("fp-prev").addEventListener("click", () => {
    currentTrack = currentTrack < 4 ? (currentTrack + 3) % 4 : 3;
    renderTrack();
    wakeFloatingPlayer(4400);
    startPlayer();
  });
  $("fp-next").addEventListener("click", () => {
    currentTrack = currentTrack < 4 ? (currentTrack + 1) % 4 : 0;
    renderTrack();
    wakeFloatingPlayer(4400);
    startPlayer();
  });
  $("fp-list-btn").addEventListener("click", () => setFpExpanded(!floatingPlayer.classList.contains("expanded")));
  $("fp-meta-toggle").addEventListener("click", () => setFpExpanded(!floatingPlayer.classList.contains("expanded")));
  $("fp-collapse-btn").addEventListener("click", dockFloatingPlayerNow);
  $("fp-open-deck-btn").addEventListener("click", () => {
    setFpExpanded(false);
    openModal("audio-modal");
  });
  $("fp-rain-btn").addEventListener("click", toggleRain);
  $("fp-loop-btn").addEventListener("click", () => {
    isSingleLoop = !isSingleLoop;
    $("fp-loop-btn").textContent = isSingleLoop ? "单曲循环" : "顺序循环";
    $("fp-loop-btn").classList.toggle("active", isSingleLoop);
  });

  fpTrackItems.forEach((item) => {
    item.addEventListener("click", () => {
      currentTrack = Number(item.dataset.fpTrack);
      renderTrack();
      wakeFloatingPlayer(4400);
      startPlayer();
    });
  });

  document.addEventListener("click", (e) => {
    if (!floatingPlayer || floatingPlayer.contains(e.target) || e.target.closest("#hero-play-btn")) return;
    if (floatingPlayer.classList.contains("expanded")) {
      setFpExpanded(false);
    } else if (window.innerWidth < 860 && !floatingPlayer.classList.contains("docked")) {
      scheduleFpDock(600);
    }
  });

  // Live FFT Spectrum Visualizer
  const vizCanvas = $("visualizer-canvas");
  const vizCtx = vizCanvas.getContext("2d");
  const bars = Array.from({ length: 24 }, () => 3);
  let vizTick = 0;
  const drawViz = () => {
    vizTick++;
    const cw = vizCanvas.width, ch = vizCanvas.height;
    vizCtx.clearRect(0, 0, cw, ch);
    let live = false;
    if (analyser && freqData) {
      analyser.getByteFrequencyData(freqData);
      for (let i = 0; i < 16; i++) if (freqData[i] > 2) { live = true; break; }
    }
    const gap = 3, bw = (cw - gap * (bars.length - 1)) / bars.length;
    for (let i = 0; i < bars.length; i++) {
      let target;
      if (live) target = 4 + (freqData[Math.min(freqData.length - 1, Math.floor((i / bars.length) * 20) + 1)] / 255) * (ch - 6);
      else if (isPlaying) target = 6 + (0.5 + 0.5 * Math.sin(vizTick * 0.11 + i * 0.52)) * (ch - 14);
      else target = 3 + Math.sin(vizTick * 0.04 + i * 0.45) * 1.5;
      bars[i] += (target - bars[i]) * 0.24;
      const h = Math.max(2.5, bars[i]);
      const g = vizCtx.createLinearGradient(0, ch - h, 0, ch);
      g.addColorStop(0, "#f4ff7a"); g.addColorStop(1, "#f26c88");
      vizCtx.fillStyle = g;
      if (vizCtx.roundRect) {
        vizCtx.beginPath(); vizCtx.roundRect(i * (bw + gap), ch - h, bw, h, 2); vizCtx.fill();
      } else {
        vizCtx.fillRect(i * (bw + gap), ch - h, bw, h);
      }
    }
    vizFrame = requestAnimationFrame(drawViz);
  };

  /* ========================================================================
     8. Tactile 3D MEMORY SLOT Machine
     ======================================================================== */
  const secretPrizes = {
    "001": { rarity: "SSR · LIBER", title: "Liber Wloeve", desc: "角色：Wloeve（自设） · 设计与原画：大小姐。" },
    "886": { rarity: "SSR · SIGNAL", title: "Frequentia 88.6", desc: "已调准 Nocturna 隐藏频率，右下角悬浮播放器随时待命。" },
    "520": { rarity: "SSR · GEMINI ✦", title: "Epistula Lucis", desc: "「被你用 520 召唤出来啦 ✦ 本站网页设计与 4 首背景音乐均由 Gemini 为 Wloeve 制作。」" },
    "404": { rarity: "SP · SKETCH", title: "Scriptorium", desc: "凌晨三点灵感迸发的秘密角落，祝你下一份灵感一笔成形！" }
  };

  const randomPrizes = [
    { code: "150", rarity: "SP", title: "Tessera", desc: "一枚夹在画册里的旧票根，标记着晴天与晚风的频率。" },
    { code: "248", rarity: "SR", title: "Charta Marina", desc: "一张来自海岸的明信片：愿你永远保有抬头看云的心情。" },
    { code: "712", rarity: "SR", title: "Sigillum", desc: "唱针落进纹路的瞬间，房间自动切换温柔午夜滤镜。" },
    { code: "608", rarity: "R", title: "Nectar", desc: "新的奇思妙想与好运正在同步冒泡中！" },
    { code: "999", rarity: "SSR", title: "Constellatio", desc: "Wloeve × 大小姐 × Gemini · 最高号段隐藏掉落 ✦" }
  ];

  let slotHistory = Number(storageGet("wloeve_slot_hist_v13") || storageGet("wloeve_slot_hist_v12") || "0");
  $("slot-history").textContent = String(slotHistory);
  let slotSpinning = false;

  const pullSlot = () => {
    if (slotSpinning) return;
    slotSpinning = true;
    const lever = $("lever-assembly");
    lever.classList.add("pulled");
    setTimeout(() => lever.classList.remove("pulled"), 420);

    const cheatRaw = ($("slot-cheat-input").value || "").replace(/\D/g, "").padStart(3, "0");
    let chosen, targetCode;
    if ($("slot-cheat-input").value.trim() && secretPrizes[cheatRaw]) {
      targetCode = cheatRaw;
      chosen = secretPrizes[cheatRaw];
    } else if ($("slot-cheat-input").value.trim() && cheatRaw !== "000") {
      targetCode = cheatRaw;
      chosen = { ...randomPrizes[Number(cheatRaw) % randomPrizes.length] };
    } else {
      const pick = randomPrizes[Math.floor(Math.random() * randomPrizes.length)];
      targetCode = pick.code;
      chosen = pick;
    }

    const rH = $("reel-hun"), rT = $("reel-ten"), rO = $("reel-one");
    [rH, rT, rO].forEach((el) => { el.classList.remove("locked"); el.classList.add("spinning"); });
    const lockReel = (el, digit) => {
      if (el.classList.contains("spinning")) {
        el.textContent = digit;
        el.classList.remove("spinning");
        el.classList.add("locked");
      }
    };

    let tickCount = 0;
    const iv = setInterval(() => {
      tickCount++;
      if (tickCount < 14) rH.textContent = String(Math.floor(Math.random() * 10));
      else lockReel(rH, targetCode[0]);

      if (tickCount < 22) rT.textContent = String(Math.floor(Math.random() * 10));
      else lockReel(rT, targetCode[1]);

      if (tickCount < 30) rO.textContent = String(Math.floor(Math.random() * 10));
      else {
        lockReel(rO, targetCode[2]);
        clearInterval(iv);
        slotHistory++;
        storageSet("wloeve_slot_hist_v13", String(slotHistory));
        $("slot-history").textContent = String(slotHistory);
        playTone(783.99, 0.55, "bell");
        setTimeout(() => {
          $("prize-code").textContent = `NO. ${targetCode}`;
          $("prize-rarity").textContent = chosen.rarity;
          $("prize-title").textContent = chosen.title;
          $("prize-desc").textContent = chosen.desc;
          openModal("prize-modal");
          slotSpinning = false;
        }, 300);
      }
      if (tickCount % 3 === 0) playTone(320 + tickCount * 14, 0.06, "bell");
    }, 44);
  };

  $("slot-pull-btn").addEventListener("click", pullSlot);
  $("open-manual-btn").addEventListener("click", () => openModal("manual-modal"));
  $("prize-again-btn").addEventListener("click", () => {
    closeModal("prize-modal");
    $("slot-cheat-input").value = "";
    setTimeout(pullSlot, 220);
  });

  /* ========================================================================
     9. Mini Piano + Slow-Time Chronometer
     ======================================================================== */
  let pianoVoice = "rhodes";
  const vPills = document.querySelectorAll(".v-pill");
  vPills.forEach((b) => b.addEventListener("click", () => {
    pianoVoice = b.dataset.voice;
    vPills.forEach((x) => x.classList.toggle("active", x === b));
  }));

  const keyMap = new Map();
  const triggerKey = (el) => {
    playTone(Number(el.dataset.note), 0.7, pianoVoice);
    el.classList.add("active");
    setTimeout(() => el.classList.remove("active"), 180);
  };
  document.querySelectorAll(".piano-key").forEach((el) => {
    keyMap.set(el.dataset.key, el);
    el.addEventListener("pointerdown", (e) => { e.preventDefault(); triggerKey(el); });
    el.addEventListener("click", e => { if (e.detail === 0) triggerKey(el); });
  });

  const demoSongs = [
    ["f", "h", "k", "j", "g", "d", "s", "f", "h", "g", "d", "a", "d", "g", "j"],
    ["a", "e", "g", "u", "k", "u", "g", "e", "f", "y", "k", "j", "g", "e", "d"]
  ];
  let demoTimers = [];
  document.querySelectorAll("[data-demo]").forEach((btn) => {
    btn.addEventListener("click", () => {
      demoTimers.forEach(clearTimeout); demoTimers = [];
      demoSongs[Number(btn.dataset.demo) || 0].forEach((k, i) => {
        demoTimers.push(setTimeout(() => { const el = keyMap.get(k); if (el) triggerKey(el); }, i * 205));
      });
    });
  });

  // Keep a deadline instead of counting callbacks. A background tab may sleep for minutes.
  function initFocusClock() {
    const key = "wloeve.focus.v1";
    const presets = [...document.querySelectorAll("#timer-modal [data-minutes]")];
    const slider = $("timer-minutes");
    const bell = $("timer-bell");
    const start = $("timer-start-btn");
    const badge = $("nav-timer");
    const message = $("timer-message");
    const day = time => new Date(time).toDateString();
    let saved;
    try { saved = JSON.parse(sessionStorage.getItem(key)); } catch {}
    let minutes = Number.isInteger(saved?.minutes) && saved.minutes >= 1 && saved.minutes <= 90 ? saved.minutes : 25;
    let remaining = Number.isFinite(saved?.remaining) && saved.remaining >= 0 && saved.remaining <= minutes * 60000
      ? saved.remaining : minutes * 60000;
    let deadline = Number.isFinite(saved?.deadline) && saved.deadline > 0 ? saved.deadline : 0;
    let today = saved?.today;
    let wake;
    bell.checked = saved?.sound !== false;

    function persist() {
      try {
        sessionStorage.setItem(key, JSON.stringify({ minutes, remaining, deadline, today, sound: bell.checked }));
      } catch { message.textContent = "浏览器未允许存储，刷新会清除计时。"; }
    }
    function updateDay() {
      const date = day(Date.now());
      if (today?.date !== date || !Number.isInteger(today?.count) || !Number.isInteger(today?.minutes)) {
        today = { date, count: 0, minutes: 0 };
      }
      $("timer-today").textContent = today.count + " 次 · " + today.minutes + " 分钟";
    }
    function renderState() {
      const running = !!deadline;
      const paused = !running && remaining > 0 && remaining < minutes * 60000;
      const phase = running ? "FOCUS" : paused ? "PAUSED" : remaining ? "READY" : "FINISHED";
      $("timer-phase").textContent = phase;
      slider.value = minutes;
      slider.disabled = running || paused;
      $("timer-length").textContent = minutes + " 分钟";
      presets.forEach(button => {
        button.disabled = slider.disabled;
        button.setAttribute("aria-pressed", String(Number(button.dataset.minutes) === minutes));
      });
      start.textContent = running ? "暂停计时" : paused ? "继续计时" : remaining ? "开始计时" : "再来一次";
      message.textContent = running
        ? "预计 " + new Date(deadline).toLocaleTimeString("zh-CN", { hour: "2-digit", minute: "2-digit", hour12: false }) + " 结束，收起面板后继续计时。"
        : paused ? "已暂停，重置后可调整时长。" : remaining ? "收起面板后可以从顶部查看倒计时。" : "本轮已结束，休息一下吧。";
      badge.hidden = phase === "READY";
      siteNav.classList.toggle("has-timer", !badge.hidden);
      updateDay();
    }
    function showTime() {
      const seconds = Math.ceil(remaining / 1000);
      const value = pad(Math.floor(seconds / 60)) + ":" + pad(seconds % 60);
      $("timer-readout").textContent = value;
      $("chrono-progress").style.strokeDashoffset = 100 * (1 - remaining / (minutes * 60000));
      badge.textContent = (deadline ? "◷ " : remaining ? "Ⅱ " : "✓ ") + value;
      badge.setAttribute("aria-label", "打开专注时钟，" + (deadline ? "剩余 " : remaining ? "已暂停 " : "已完成 ") + value);
      $("timer-preview").textContent = badge.hidden ? "25m · 15m · 5m" : badge.textContent;
    }
    function tick() {
      clearTimeout(wake);
      if (deadline) {
        remaining = Math.max(0, Math.min(minutes * 60000, deadline - Date.now()));
        if (!remaining) {
          const ended = deadline;
          deadline = 0;
          updateDay();
          if (today.date === day(ended)) {
            today.count++;
            today.minutes += minutes;
          }
          renderState();
          persist();
          if (Date.now() - ended < 5000) {
            if (bell.checked && audioCtx) {
              [523.25, 659.25, 783.99, 987.77].forEach((hz, i) => setTimeout(() => playTone(hz, 0.85, "bell"), i * 160));
            }
            if (currentOverlay() !== $("timer-modal")) showSecretToast("本轮专注已完成，休息一下吧。");
          }
        } else {
          wake = setTimeout(tick, document.hidden ? remaining : (remaining - 1) % 1000 + 1);
        }
      }
      showTime();
    }
    function reset(value) {
      deadline = 0;
      minutes = value;
      remaining = value * 60000;
      renderState();
      tick();
      persist();
    }
    function unlockBell() {
      if (bell.checked) {
        try { ensureAudio(); } catch { bell.checked = false; }
      }
    }
    start.onclick = () => {
      if (deadline) {
        tick();
        if (!deadline) return;
        deadline = 0;
      } else {
        if (!remaining) remaining = minutes * 60000;
        unlockBell();
        deadline = Date.now() + remaining;
      }
      renderState();
      tick();
      persist();
    };
    $("timer-reset-btn").onclick = () => reset(minutes);
    slider.oninput = () => reset(Number(slider.value));
    presets.forEach(button => button.onclick = () => reset(Number(button.dataset.minutes)));
    bell.onchange = () => { unlockBell(); persist(); };
    badge.onclick = () => openModal("timer-modal");
    $("timer-modal").addEventListener("focusin", updateDay);
    document.addEventListener("visibilitychange", () => { tick(); updateDay(); });
    window.addEventListener("pageshow", tick);
    renderState();
    tick();
  }
  initFocusClock();

  /* ========================================================================
     10. Ending Gemini Backstage Chat + Starlight Wishes
     ======================================================================== */
  const msgBox = $("sprite-messages");
  const appendMsg = (text, who) => {
    const div = document.createElement("div");
    div.className = `s-msg ${who}`;
    div.textContent = text;
    msgBox.appendChild(div);
    msgBox.scrollTop = msgBox.scrollHeight;
  };

  const replyAsGemini = (q) => {
    const s = q.toLowerCase();
    if (s.includes("归属") || s.includes("大小姐") || s.includes("自设") || s.includes("画")) {
      return "主页站长：Wloeve；自设设计与四幅原画：大小姐；网页设计与 4 首背景音乐：Gemini ✦";
    }
    if (s.includes("彩蛋") || s.includes("藏") || s.includes("元素")) {
      return "页面里悄悄藏了 4 处彩蛋：1）点击和场景粒子里的微弱四芒星 ✦；2）Sortes 右侧的小星铆钉；3）悬浮歌单右下角的小贴纸；4）结尾探头的我 ✦";
    }
    if (s.includes("密令") || s.includes("老虎机") || s.includes("sortes") || s.includes("cheat")) {
      return "Sortes 密令：001、886、404、520 ♪";
    }
    if (s.includes("歌") || s.includes("bgm") || s.includes("音乐")) {
      return "Nocturna 悬浮播放器内置 4 首原创 BGM（带原始专辑封面）：《Vespera》《Nocturnum》《Aestas》《Sidus》♪";
    }
    return "收到信号啦 ✦ 试试左上角 SWITCH COVER 打开 Flabellum，切换四幅不同光影与场景的封面吧～";
  };

  const sendChat = (text) => {
    if (!text.trim()) return;
    appendMsg(text.trim(), "user");
    setTimeout(() => {
      appendMsg(replyAsGemini(text), "bot");
      playTone(659.25, 0.3, "bell");
    }, 240);
  };

  $("sprite-chat-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const val = $("sprite-chat-input").value;
    $("sprite-chat-input").value = "";
    sendChat(val);
  });
  document.querySelectorAll(".q-chip").forEach((c) => c.addEventListener("click", () => sendChat(c.dataset.q)));

  const wishKey = "wloeve_wishes_v13";
  let wishes = [];
  try {
    const data = JSON.parse(storageGet(wishKey) || storageGet("wloeve_wishes_v12") || "[]");
    if (Array.isArray(data)) wishes = data.filter(value => typeof value === "string");
  } catch { /* A damaged entry must not interrupt initialization of the rest of the site. */ }
  const wishLog = $("wish-log");
  let removed = null;
  const writeWishes = message => {
    const serialized = JSON.stringify(wishes);
    storageSet(wishKey, serialized);
    $("wish-status").textContent = storageGet(wishKey) === serialized ? message : "存储不可用，本次更改仅在当前页面有效。";
  };
  function renderWishes() {
    wishLog.replaceChildren();
    wishes.forEach((wish, index) => {
      const item = document.createElement("li");
      const span = document.createElement("span");
      span.textContent = wish;
      const remove = document.createElement("button");
      remove.type = "button";
      remove.setAttribute("aria-label", "移除心愿 " + (index + 1));
      remove.textContent = "✕";
      remove.onclick = () => {
        removed = { index, wish };
        wishes.splice(index, 1);
        writeWishes("已移除一条心愿。");
        renderWishes();
        $("wish-undo").focus();
      };
      item.append(span, remove);
      wishLog.append(item);
    });
    $("wish-empty").hidden = !!wishes.length;
    $("wish-undo").hidden = !removed;
    $("bento-wish-count").textContent = String(wishes.length);
  }
  renderWishes();
  $("wish-undo").onclick = () => {
    if (!removed) return;
    wishes.splice(removed.index, 0, removed.wish);
    removed = null;
    renderWishes();
    writeWishes("已恢复心愿。");
    $("wish-input").focus();
  };
  $("wish-form").addEventListener("submit", e => {
    e.preventDefault();
    const input = $("wish-input");
    if (!input.value.trim()) return input.focus();
    if (wishes.length >= 30) {
      $("wish-status").textContent = "已存满 30 条，移除一条再写吧。";
      return;
    }
    removed = null;
    wishes.unshift(input.value.trim());
    writeWishes("已保存到这台设备。");
    input.value = "";
    renderWishes();
    wishLog.scrollTop = 0;
    playTone(783.99, 0.45, "bell");
  });

  /* ========================================================================
     11. Global Keyboard Shortcuts
     ======================================================================== */
  window.addEventListener("keydown", (e) => {
    if (e.defaultPrevented) return;
    if (e.key === "Escape") {
      const top = currentOverlay();
      if (top) { e.preventDefault(); hideOverlay(top); }
      else setFpExpanded(false);
      return;
    }
    if (currentOverlay()?.id === "fan-modal") {
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        syncFanUI(previewCoverIdx - 1, true);
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        syncFanUI(previewCoverIdx + 1, true);
      } else if (e.key === "Enter" && !e.target.closest('button,a,input,[role="button"]')) {
        e.preventDefault();
        applyHeroCover(previewCoverIdx, true);
        playTone(659.25, 0.35, "bell");
        closeModal("fan-modal");
      }
      return;
    }
    if (currentOverlay()?.id === "lightbox") {
      if (!e.metaKey && !e.ctrlKey && !e.altKey && ["+", "=", "-", "0"].includes(e.key)) {
        e.preventDefault();
        setZoom(e.key === "+" || e.key === "=");
      }
      if (e.key === "ArrowLeft") { e.preventDefault(); $("lb-prev").click(); }
      if (e.key === "ArrowRight") { e.preventDefault(); $("lb-next").click(); }
      return;
    }
    if (currentOverlay()?.id === "piano-modal") {
      if (e.repeat || e.target.tagName === "INPUT") return;
      const el = keyMap.get(e.key.toLowerCase());
      if (el) triggerKey(el);
    }
  });

  try {
    initAtelier({
      tracks,
      heroCovers,
      syncAudioUI,
      updateScrollEffects,
      fitBrandWordmark,
      dockFloatingPlayerNow,
      openModal,
      closeModal,
      openGalleryAt,
      applyHeroCover,
      togglePlay,
      toggleRain,
      playTrack(idx) {
        currentTrack = Math.max(0, Math.min(tracks.length - 1, Number(idx) || 0));
        stepCount = 0;
        renderTrack();
        startPlayer();
        wakeFloatingPlayer(4400);
      },
      stopAudio() {
        stopPlayer();
      },
      closeOverlays() {
        while (currentOverlay()) hideOverlay(currentOverlay(), { restore: false });
        setFpExpanded(false);
      }
    });
  } catch (err) {
    console.warn("Atelier init fallback:", err);
  }
})();
