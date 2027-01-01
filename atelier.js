function initAtelier({
  tracks, heroCovers = [], syncAudioUI, updateScrollEffects, fitBrandWordmark,
  dockFloatingPlayerNow, openModal, closeModal, openGalleryAt, applyHeroCover,
  togglePlay, toggleRain, playTrack, stopAudio, closeOverlays
}) {
  const $ = id => document.getElementById(id);
  const number = n => String(n).padStart(2, "0");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const move = (element, frames, duration, delay = 0) => {
    if (reduced.matches || !window.MotionMini || !element.animate || !element.getClientRects().length) return;
    MotionMini.animate(element, frames, { duration, delay, ease: [0.22, 1, 0.36, 1] });
  };

  // The postcard and the record shelf share the same coast, at different hours.
  const cards = document.querySelectorAll(".post-scene");
  const postcard = document.querySelector(".postcard");
  const stamp = postcard.querySelector(".postmark");
  const disc = document.querySelector(".record-sled");
  const reader = $("reader").querySelector("article");
  const finishMotion = elements => elements.forEach(el => el.getAnimations?.().forEach(anim => anim.finish()));
  function printStamp() {
    move(stamp, {
      opacity: [0, 1, 1],
      transform: ["rotate(-36deg) scale(1.75)", "rotate(-22deg) scale(.88)", "rotate(-22deg) scale(1)"]
    }, .38, .21);
  }
  let card = 0, requested = 0, turnId = 0;
  function loadCard(index) {
    cards[index].querySelectorAll("source[data-srcset]").forEach(source => {
      source.srcset = source.dataset.srcset;
      delete source.dataset.srcset;
    });
    const layers = Array.from(cards[index].querySelectorAll("img"));
    for (const img of layers) {
      if (img.dataset.src && (!img.src || (img.complete && !img.naturalWidth))) img.src = img.dataset.src;
    }
    return layers;
  }
  async function turnCard(step) {
    const id = ++turnId;
    requested = (requested + step + cards.length) % cards.length;
    const layers = loadCard(requested);
    // Keep the last postcard visible while the two new layers decode.
    try {
      await Promise.all(layers.map(img => img.decode?.()));
    } catch {
      if (id === turnId) requested = card;
      return;
    }
    if (id !== turnId) return;
    card = requested;
    cards.forEach((scene, i) => scene.setAttribute("aria-hidden", String(i !== card)));
    $("post-name").textContent = number(card + 1) + " / " + number(cards.length) + "　" + cards[card].dataset.title;
    move(postcard, { transform: [
      "translateX(0%) rotate(0deg)", "translateX(" + step * 4 + "%) rotate(" + step * 3 + "deg)",
      "translateX(0%) rotate(0deg)"
    ] }, .58);
    printStamp();
  }
  for (const step of [-1, 1]) {
    const button = $(step < 0 ? "post-prev" : "post-next");
    const prepare = () => loadCard((requested + step + cards.length) % cards.length);
    button.onpointerenter = button.onfocus = prepare;
    button.onclick = () => turnCard(step);
  }
  let pointerFrame = 0, pointerX = 0, pointerY = 0;
  function shiftLayers() {
    pointerFrame = 0;
    const rect = postcard.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const x = (pointerX - rect.left) / rect.width - .5;
    const y = (pointerY - rect.top) / rect.height - .5;
    postcard.style.setProperty("--coast-x", -x * 3 + "%");
    postcard.style.setProperty("--coast-y", -y * 3 + "%");
    postcard.style.setProperty("--oc-x", x * 5 + "%");
    postcard.style.setProperty("--oc-y", y * 2 + "%");
  }
  postcard.addEventListener("pointermove", event => {
    if (reduced.matches || event.pointerType !== "mouse") return;
    pointerX = event.clientX;
    pointerY = event.clientY;
    if (!pointerFrame) pointerFrame = requestAnimationFrame(shiftLayers);
  });
  postcard.addEventListener("pointerleave", () => {
    cancelAnimationFrame(pointerFrame);
    pointerFrame = 0;
    for (const key of ["--coast-x", "--coast-y", "--oc-x", "--oc-y"]) postcard.style.removeProperty(key);
  });

  const linkTo = note => "#/journal/" + note.slug;
  const reading = initReading({ letters, refresh: filterJournal, resume: slug => openSection("journal/" + slug) });
  const rows = [];
  const rowItems = [];
  const readingStats = note => {
    const chars = (note.paragraphs.join("") + (note.quote || "")).replace(/\s+/g, "").length;
    return { chars, mins: Math.max(1, Math.ceil(chars / 320)) };
  };
  const searchable = letters.map(note => [note.title, note.dek, note.category, note.slug, note.author, note.quote, ...note.paragraphs, tracks[note.track - 1].short].join(" ").toLocaleLowerCase());
  letters.forEach((note, index) => {
    const row = document.createElement("li");
    row.dataset.group = note.group || "essay";
    const top = document.createElement("div");
    top.className = "journal-card-top";
    const kicker = document.createElement("span");
    kicker.className = "journal-card-kicker";
    kicker.textContent = `${number(index + 1)} · ${note.category} · ${readingStats(note).mins} 分钟`;
    const select = document.createElement("button");
    select.type = "button";
    select.className = "journal-spin-btn";
    select.setAttribute("aria-label", "在左侧预览手记与唱片《" + tracks[note.track - 1].short + "》");
    select.textContent = "♪";
    select.onclick = () => feature(index, true);
    top.append(kicker, select, reading.addBookmark(note));

    const link = document.createElement("a");
    link.href = linkTo(note);
    const title = document.createElement("strong");
    title.textContent = note.title;
    const dek = document.createElement("span");
    dek.className = "journal-dek";
    dek.textContent = note.dek || "";
    const foot = document.createElement("div");
    foot.className = "journal-card-foot";
    const song = document.createElement("span");
    song.textContent = `♫ ${tracks[note.track - 1].short}`;
    const arrow = document.createElement("span");
    arrow.className = "journal-card-arrow";
    arrow.setAttribute("aria-hidden", "true");
    arrow.textContent = "↗";
    foot.append(song, arrow);
    link.append(title, dek, foot);

    row.append(top, link);
    row.addEventListener("pointerenter", event => {
      if (event.pointerType === "mouse") feature(index, false);
    });
    $("journal-list").append(row);
    rows.push(select);
    rowItems.push(row);
  });

  const filterButtons = document.querySelectorAll(".journal-filters button[data-filter]");
  const queryInput = $("journal-query");
  const clearQuery = $("journal-clear");
  let filterGroup = "all";
  function filterJournal() {
    const words = queryInput.value.trim().toLocaleLowerCase().split(/\s+/).filter(Boolean);
    let count = 0;
    rowItems.forEach((row, i) => {
      const matchesGroup = filterGroup === "all" || row.dataset.group === filterGroup || (filterGroup === "saved" && reading.saved.has(letters[i].slug));
      row.hidden = !matchesGroup || !words.every(word => searchable[i].includes(word));
      if (!row.hidden) count++;
    });
    $("journal-results").textContent = `${count} / ${letters.length} 篇手记`;
    $("journal-empty").hidden = count !== 0;
    $("journal-empty").textContent = filterGroup === "saved" && !reading.saved.size
      ? "还没有收藏。点手记上的书签，可以把它留在这台设备上。"
      : "没有找到匹配的手记。试试其他关键词，或切回「全部」。";
    document.querySelector(".journal-layout").classList.toggle("no-results", !count);
    const visible = rowItems.findIndex(row => !row.hidden);
    if (visible >= 0 && !rowItems.some(row => !row.hidden && row.dataset.active === "true")) feature(visible, false);
    clearQuery.hidden = queryInput.value.length === 0;
  }
  filterButtons.forEach(btn => {
    const group = btn.dataset.filter;
    const label = btn.textContent.split(" · ")[0];
    const count = letters.filter(note => group === "all" || (note.group || "essay") === group).length;
    btn.textContent = `${label} · ${number(count)}`;
    btn.addEventListener("click", () => {
      filterGroup = group;
      filterButtons.forEach(b => b.setAttribute("aria-pressed", String(b === btn)));
      filterJournal();
    });
  });
  queryInput.addEventListener("input", filterJournal);
  clearQuery.addEventListener("click", () => {
    queryInput.value = "";
    filterJournal();
    queryInput.focus();
  });

  function feature(index, animate = true) {
    const note = letters[index];
    const track = note.track - 1;
    rows.forEach((button, i) => button.setAttribute("aria-pressed", String(i === index)));
    rowItems.forEach((li, i) => li.dataset.active = String(i === index));
    if ($("featured-kicker")) $("featured-kicker").textContent = `${number(index + 1)} / ${number(letters.length)} · ${note.category} · ${readingStats(note).mins} 分钟`;
    if ($("featured-title")) $("featured-title").textContent = note.title;
    if ($("featured-dek")) $("featured-dek").textContent = note.dek || "";
    if ($("featured-read")) $("featured-read").href = linkTo(note);
    const sleeve = $("sleeve-art");
    if (sleeve.dataset.deferSrc) sleeve.dataset.deferSrc = tracks[track].cover;
    else sleeve.src = tracks[track].cover;
    sleeve.alt = tracks[track].short + "专辑封面";
    $("featured-track").dataset.song = track;
    syncAudioUI();
    if (!animate) return;
    move($("sleeve-art"), { opacity: [.45, 1], transform: ["translateY(-6%) rotate(-4deg)", "translateY(0%) rotate(0deg)"] }, .5);
    slideDisc();
  }
  function slideDisc() {
    move(disc, { transform: ["translateX(-37%)", "translateX(4%)", "translateX(0%)"] }, .86);
  }
  filterJournal();
  if ("IntersectionObserver" in window) {
    const reveal = new IntersectionObserver(entries => {
      for (const { target, isIntersecting } of entries) {
        if (!isIntersecting) continue;
        if (target === postcard) printStamp();
        else slideDisc();
        reveal.unobserve(target);
      }
    }, { threshold: .5 });
    reveal.observe(postcard);
    reveal.observe(disc);
  }
  const homeMotion = [postcard, stamp, $("sleeve-art"), disc];
  reduced.addEventListener("change", () => {
    if (reduced.matches) finishMotion([...homeMotion, reader]);
  });

  const siteTitle = document.title;
  window.addEventListener("keydown", event => {
    if ($("reader").hidden || document.querySelector(".overlay-modal.open, .mobile-drawer.open") || event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey) return;
    if (/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName || "")) return;
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    const path = location.hash.replace(/^#\/?/, "");
    const index = letters.findIndex(item => "journal/" + item.slug === path);
    if (index < 0) return;
    event.preventDefault();
    const next = letters[(index + (event.key === "ArrowRight" ? 1 : -1) + letters.length) % letters.length];
    const hash = linkTo(next);
    try {
      history.replaceState({ y: scrollY }, "", location.href);
      history.pushState(null, "", hash);
    } catch {
      location.hash = hash;
    }
    route({ smooth: false });
  });
  let activeLetter = null;
  $("letter-copy").addEventListener("click", async () => {
    if (!activeLetter) return;
    reading.report("");
    const url = new URL(linkTo(activeLetter), location.href).href;
    const status = $("letter-copy-status");
    try {
      await navigator.clipboard.writeText(url);
      reading.report("链接已复制");
    } catch {
      // In restricted/non-secure contexts, expose the exact URL for manual copying.
      const field = document.createElement("input");
      field.type = "url";
      field.readOnly = true;
      field.value = url;
      field.setAttribute("aria-label", "文章分享链接");
      status.replaceChildren(field);
      field.focus();
      field.select();
    }
  });
  function read(note) {
    activeLetter = note;
    $("letter-copy-status").replaceChildren();
    const index = letters.indexOf(note);
    feature(index, false);
    document.title = note.title + " · Wloeve";
    $("letter-number").textContent = "VOL. " + number(index + 1) + "　/　" + note.category;
    $("letter-title").textContent = note.title;
    if ($("letter-dek")) {
      $("letter-dek").textContent = note.dek || "";
      $("letter-dek").hidden = !note.dek;
    }
    const { chars, mins } = readingStats(note);
    if ($("letter-meta")) $("letter-meta").textContent = [`${chars} 字`, `约 ${mins} 分钟阅读`, `♫ ${tracks[note.track - 1].short}`, note.author].filter(Boolean).join(" · ");
    $("letter-track").dataset.song = note.track - 1;
    syncAudioUI();
    const art = $("letter-art");
    art.style.opacity = "0";
    art.onload = () => { art.style.opacity = "1"; };
    const source = $("letter-art-webp");
    if (note.imageVariants?.length) {
      source.srcset = note.imageVariants.map(variant => `assets/${variant.file} ${variant.width}w`).join(", ");
    } else source.removeAttribute("srcset");
    art.src = "assets/" + note.image;
    if (art.complete) art.style.opacity = "1";
    art.alt = note.alt;
    const bodyNodes = [];
    note.paragraphs.forEach((text, i) => {
      bodyNodes.push(noteParagraph(text));
      if (note.slug === "matrix" && i === 1) bodyNodes.push(bitDemo());
      if (i === (note.slug === "matrix" ? 2 : 1) && note.quote) {
        const bq = document.createElement("blockquote");
        bq.className = "reader-quote";
        bq.textContent = note.quote;
        bodyNodes.push(bq);
      }
    });
    $("letter-text").replaceChildren(...bodyNodes);
    const prev = letters[(index - 1 + letters.length) % letters.length];
    if ($("prev-letter")) {
      $("prev-letter").href = linkTo(prev);
      $("prev-letter").textContent = "← 上一篇 · " + prev.title;
    }
    const next = letters[(index + 1) % letters.length];
    $("next-letter").href = linkTo(next);
    $("next-letter").textContent = "下一篇 · " + next.title + " →";
    try { $("letter-title").focus({ preventScroll: true }); } catch { $("letter-title").focus(); }
    move(reader, { opacity: [.25, 1], transform: ["translateY(12px)", "translateY(0px)"] }, .42);
  }

  // Only switch the two main areas. The audio deck and its media nodes stay mounted.
  function route({ smooth = false, restore = null } = {}) {
    const path = location.hash.replace(/^#\/?/, "");
    const note = letters.find(item => "journal/" + item.slug === path);
    const wasReading = !$("reader").hidden;
    // Finish pending transitions before their targets leave the rendered tree.
    if (Boolean(note) !== wasReading) {
      finishMotion(wasReading ? [reader] : homeMotion);
    }
    $("home").hidden = !!note;
    $("reader").hidden = !note;
    reading.show(note);
    if (note) {
      read(note);
      dockFloatingPlayerNow();
      window.scrollTo(0, restore ?? 0);
    } else {
      document.title = siteTitle;
      if (wasReading) fitBrandWordmark();
      const labPath = /^projects\/(spectrum|unda|matrix|memory)$/.exec(path);
      if (labPath || path === "projects") switchLabTab(labPath?.[1] || "spectrum", false, false);
      const station = /^journey\/(august|tide|midnight)$/.exec(path);
      if (station) showStation(station[1]);
      const deskPath = /^desk\/(model|board|vinyl|portrait|coffee)$/.exec(path);
      if (deskPath) selectDesk(deskPath[1]);
      const nested = deskPath || station || labPath || path.startsWith("journal/");
      const sectionId = nested ? path.split("/")[0] : path;
      if (path.startsWith("journal/")) $("journal-results").textContent = "这篇手记暂不可用，请从目录选择其他文章。";
      else if (sectionId === "journal" || wasReading) filterJournal();
      const target = [...$("home").children].find(section => section.id === sectionId) || $("hero");
      if (restore !== null) window.scrollTo(0, restore);
      else if (smooth && !wasReading && !reduced.matches) {
        try { target.scrollIntoView({ behavior: "smooth" }); } catch { target.scrollIntoView(); }
      } else if (target === $("hero")) {
        window.scrollTo(0, 0);
      } else {
        target.scrollIntoView();
      }
      if (wasReading || smooth) {
        target.tabIndex = -1;
        try { target.focus({ preventScroll: true }); } catch { target.focus(); }
      }
    }
    updateScrollEffects();
  }

  function openSection(path) {
    const hash = "#/" + path;
    if (location.hash !== hash) {
      try {
        history.replaceState({ y: scrollY }, "", location.href);
        history.pushState(null, "", hash);
      } catch { location.hash = hash; }
    }
    closeOverlays();
    route({ smooth: true });
  }
  document.addEventListener("click", event => {
    const link = event.target.closest('a[href^="#/"]');
    if (!link || event.defaultPrevented || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    openSection(link.hash.slice(2));
  });
  window.addEventListener("popstate", event => {
    closeOverlays();
    route({ restore: event.state?.y ?? null });
  });
  const selectDesk = initDesk(move);
  const showStation = initCoastLine({ syncAudioUI, move });
  initSampler();
  const undaCtrl = initUnda({ stopAudio });

  const labTabs = [...document.querySelectorAll("[data-lab-tab]")];
  function switchLabTab(tab, scroll = false, updateUrl = true) {
    const hash = "#/projects/" + tab;
    if (scroll) return openSection("projects/" + tab);
    for (const button of labTabs) {
      const selected = button.dataset.labTab === tab;
      button.setAttribute("aria-selected", String(selected));
      button.tabIndex = selected ? 0 : -1;
      $(button.getAttribute("aria-controls")).hidden = !selected;
    }
    if (tab === "matrix" && !$("led-grid").childElementCount) initMatrix();
    if (tab === "memory" && !$("mem-total").textContent) initMemoryBench();
    undaCtrl.setActive(tab === "unda");
    if (updateUrl && location.hash !== hash) {
      try { history.replaceState(history.state, "", hash); } catch { location.hash = hash; }
    }
  }
  labTabs.forEach((tab, index) => {
    tab.onclick = () => switchLabTab(tab.dataset.labTab);
    tab.addEventListener("keydown", event => {
      const count = labTabs.length;
      const next = { ArrowLeft: (index + count - 1) % count, ArrowRight: (index + 1) % count, Home: 0, End: count - 1 }[event.key];
      if (next === undefined) return;
      event.preventDefault();
      labTabs[next].click();
      labTabs[next].focus();
    });
  });
  if ($("open-unda-from-work")) $("open-unda-from-work").onclick = () => switchLabTab("unda", true);
  // Initialize after the lab controllers so deep links select the correct tab.
  route();

  initCommandPalette({
    tracks,
    heroCovers,
    openModal,
    closeModal,
    openGalleryAt,
    applyHeroCover,
    togglePlay,
    toggleRain,
    playTrack,
    switchLabTab,
    navigateSection: openSection,
    openLetter: slug => openSection("journal/" + slug)
  });
}

function initSampler() {
  const image = document.getElementById("sample-image");
  const marker = document.getElementById("pick-marker");
  const value = document.getElementById("sample-hex");
  const rgbOut = document.getElementById("sample-rgb");
  const status = document.getElementById("copy-status");
  const choices = document.querySelectorAll(".scene-choices button");
  const scenes = [
    ["gallery-neon-drive.jpg", "Nox"],
    ["gallery-pastel-cloud.jpg", "Sol"],
    ["hero-banner.jpg", "Vespera"],
    ["bg-scene-2.jpg", "Rosarium"]
  ];
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  const points = [[0.13, 0.86], [0.33, 0.12], [0.68, 0.34], [0.78, 0.5], [0.92, 0.67]];
  let ready = false;
  let selected = points[2];
  let paletteColors = [];
  const pocketKey = "wloeve_spectrum_pocket_v1";
  const pocketList = document.getElementById("pocket-list");
  const pocketSave = document.getElementById("pocket-save");
  const pocketCopy = document.getElementById("pocket-copy");
  const pocketStatus = document.getElementById("pocket-status");
  let pocket = [];
  try {
    const saved = JSON.parse(localStorage.getItem(pocketKey) || "[]");
    if (Array.isArray(saved)) pocket = [...new Set(saved.filter(hex => typeof hex === "string" && /^#[0-9A-F]{6}$/i.test(hex)).map(hex => hex.toUpperCase()))].slice(0, 8);
  } catch {}
  function luminance(hex) {
    const linear = [1, 3, 5].map(i => {
      const s = parseInt(hex.slice(i, i + 2), 16) / 255;
      return s <= .04045 ? s / 12.92 : ((s + .055) / 1.055) ** 2.4;
    });
    return .2126 * linear[0] + .7152 * linear[1] + .0722 * linear[2];
  }
  function contrast(hex) {
    const lightness = luminance(hex);
    return { dark: (lightness + .05) / .05, light: 1.05 / (lightness + .05) };
  }
  function showContrast(hex) {
    const ratios = contrast(hex);
    for (const [id, ink, ratio] of [["contrast-dark", "#000", ratios.dark], ["contrast-light", "#fff", ratios.light]]) {
      const chip = document.getElementById(id);
      chip.style.background = hex; chip.style.color = ink;
      chip.querySelector("b").textContent = ratio.toFixed(2) + ":1";
      chip.title = (ratio >= 4.5 ? "达到普通文字 4.5:1 参考值" : "低于普通文字 4.5:1 参考值");
    }
  }
  function syncPocketSave() {
    pocketSave.disabled = !ready || pocket.includes(value.value) || pocket.length >= 8;
    pocketSave.textContent = pocket.includes(value.value) ? "✓ 已收藏" : pocket.length >= 8 ? "已收藏 8 枚" : "＋ 收藏当前色";
  }
  function persistPocket() {
    try { localStorage.setItem(pocketKey, JSON.stringify(pocket)); return true; } catch { return false; }
  }
  function renderPocket() {
    const nodes = pocket.map(hex => {
      const li = document.createElement("li");
      const copy = document.createElement("button");
      copy.type = "button"; copy.className = "pocket-swatch"; copy.textContent = hex;
      copy.style.background = hex; copy.style.color = contrast(hex).dark >= contrast(hex).light ? "#000" : "#fff";
      copy.setAttribute("aria-label", "复制收藏颜色 " + hex);
      copy.onclick = async () => {
        try { await navigator.clipboard.writeText(hex); pocketStatus.textContent = "已复制 " + hex; }
        catch { pocketStatus.textContent = hex; }
      };
      const remove = document.createElement("button");
      remove.type = "button"; remove.className = "pocket-remove"; remove.textContent = "×";
      remove.setAttribute("aria-label", "移除收藏颜色 " + hex);
      remove.onclick = () => {
        pocket = pocket.filter(color => color !== hex);
        pocketStatus.textContent = persistPocket() ? "已移除 " + hex : "已移除；浏览器未允许保存到下次访问";
        renderPocket();
        (pocketList.querySelector("button") || pocketSave).focus();
      };
      li.append(copy, remove); return li;
    });
    pocketList.replaceChildren(...nodes);
    document.getElementById("pocket-count").textContent = `${pocket.length} / 8`;
    document.getElementById("pocket-empty").hidden = pocket.length !== 0;
    pocketCopy.disabled = pocket.length === 0;
    syncPocketSave();
  }
  pocketSave.onclick = () => {
    if (!ready || pocket.length >= 8 || pocket.includes(value.value)) return;
    pocket.push(value.value);
    pocketStatus.textContent = persistPocket() ? "已收藏 " + value.value : "已收藏；浏览器未允许保存到下次访问";
    renderPocket();
  };
  pocketCopy.onclick = async () => {
    const css = ":root {\n" + pocket.map((hex, i) => `  --pocket-${i + 1}: ${hex};`).join("\n") + "\n}";
    try { await navigator.clipboard.writeText(css); pocketStatus.textContent = "已复制收藏 CSS"; }
    catch {
      // Clipboard may be blocked by browser settings; preserve the actual CSS for manual copying.
      const field = document.createElement("textarea");
      field.readOnly = true;
      field.rows = Math.min(pocket.length + 2, 10);
      field.value = css;
      field.setAttribute("aria-label", "收藏 CSS，供手动复制");
      pocketStatus.replaceChildren(document.createTextNode("请手动复制以下 CSS："), field);
      field.focus();
      field.select();
    }
  };
  renderPocket();

  function colorAt(x, y) {
    // Reverse the centered object-fit: cover crop to sample the visible pixels.
    const scale = Math.max(image.clientWidth / canvas.width, image.clientHeight / canvas.height);
    const px = Math.max(0, Math.min(canvas.width - 1, Math.floor(canvas.width / 2 + (x - 0.5) * image.clientWidth / scale)));
    const py = Math.max(0, Math.min(canvas.height - 1, Math.floor(canvas.height / 2 + (y - 0.5) * image.clientHeight / scale)));
    const d = ctx.getImageData(px, py, 1, 1).data;
    const hex = "#" + [d[0], d[1], d[2]].map(c => c.toString(16).padStart(2, "0")).join("").toUpperCase();
    return { hex, rgb: `rgb(${d[0]}, ${d[1]}, ${d[2]})` };
  }
  function pick(x, y, clearStatus = true) {
    if (!ready) return;
    selected = [x, y];
    const picked = colorAt(x, y);
    value.value = picked.hex;
    if (rgbOut) rgbOut.textContent = picked.rgb;
    document.getElementById("sample-chip").style.background = picked.hex;
    marker.style.left = x * 100 + "%";
    marker.style.top = y * 100 + "%";
    marker.hidden = false;
    showContrast(picked.hex);
    syncPocketSave();
    if (clearStatus) status.textContent = "";
  }
  function sample() {
    if (!image.naturalWidth) return;
    canvas.width = image.naturalWidth;
    canvas.height = image.naturalHeight;
    ctx.drawImage(image, 0, 0);
    refreshPalette();
  }
  function refreshPalette() {
    if (!image.clientWidth) return;
    try {
      const cols = [];
      const buttons = points.map(([x, y]) => {
        const swatch = document.createElement("button");
        swatch.type = "button";
        const { hex } = colorAt(x, y);
        cols.push(hex);
        swatch.setAttribute("aria-label", "选取 " + hex);
        swatch.style.background = hex;
        swatch.onclick = () => pick(x, y);
        return swatch;
      });
      paletteColors = cols;
      document.getElementById("swatches").replaceChildren(...buttons);
      ready = true;
      // Layout changes may re-sample the crop; don't erase feedback from the user's last action.
      pick(...selected, false);
    } catch (error) {
      if (error.name !== "SecurityError") throw error;
      status.textContent = "请通过本地服务器或 GitHub Pages 打开取色器。";
    }
  }
  image.onclick = event => {
    const rect = image.getBoundingClientRect();
    pick((event.clientX - rect.left) / rect.width, (event.clientY - rect.top) / rect.height);
  };
  image.addEventListener("keydown", event => {
    if (!ready || !["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(event.key)) return;
    event.preventDefault();
    const step = event.shiftKey ? .08 : .02;
    const clamp = n => Math.max(0, Math.min(1, n));
    let [x, y] = selected;
    x += event.key === "ArrowLeft" ? -step : event.key === "ArrowRight" ? step : 0;
    y += event.key === "ArrowUp" ? -step : event.key === "ArrowDown" ? step : 0;
    pick(clamp(x), clamp(y));
    status.textContent = "当前色值 " + value.value;
  });
  choices.forEach((choice, i) => {
    choice.onclick = () => {
      choices.forEach((button, j) => button.setAttribute("aria-pressed", String(i === j)));
      marker.hidden = true;
      selected = points[2];
      ready = false;
      status.textContent = "";
      syncPocketSave();
      delete image.dataset.deferSrc;
      image.src = "assets/" + scenes[i][0];
      image.alt = scenes[i][1];
    };
  });
  image.onload = sample;
  image.onerror = () => { status.textContent = "图片未加载，请切换场景重试。"; };
  if (image.complete) sample();
  if ("ResizeObserver" in window) {
    new ResizeObserver(() => {
      if (image.complete && image.naturalWidth) refreshPalette();
    }).observe(image);
  }

  document.getElementById("copy-hex").onclick = async () => {
    if (!ready) return;
    try {
      await navigator.clipboard.writeText(value.value);
      status.textContent = "已复制 " + value.value;
    } catch {
      value.select();
      status.textContent = "已选中色值，请手动复制。";
    }
  };

  const copyCssBtn = document.getElementById("copy-palette-css");
  if (copyCssBtn) {
    copyCssBtn.onclick = async () => {
      if (!ready || !paletteColors.length) return;
      const cssVars = ":root {\n" + paletteColors.map((hex, i) => `  --palette-${i + 1}: ${hex};`).join("\n") + "\n}";
      try {
        await navigator.clipboard.writeText(cssVars);
        status.textContent = "已复制 5 枚色板 CSS 变量";
      } catch {
        status.textContent = paletteColors.join(" · ");
      }
    };
  }
}

function initUnda({ stopAudio }) {
  const canvas = document.getElementById("unda-canvas");
  if (!canvas) return { setActive() {} };
  const ctx = canvas.getContext("2d");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");

  const inputs = {
    h1: document.getElementById("unda-h1"),
    h2: document.getElementById("unda-h2"),
    h3: document.getElementById("unda-h3"),
    h5: document.getElementById("unda-h5"),
    phase: document.getElementById("unda-phase")
  };
  const outs = {
    h1: document.getElementById("unda-h1-val"),
    h2: document.getElementById("unda-h2-val"),
    h3: document.getElementById("unda-h3-val"),
    h5: document.getElementById("unda-h5-val"),
    phase: document.getElementById("unda-phase-val")
  };
  const presets = {
    sinus: { h1: 1.0, h2: 0.0, h3: 0.0, h5: 0.0, phase: 0 },
    quadratum: { h1: 1.0, h2: 0.0, h3: 0.33, h5: 0.2, phase: 0 },
    dentes: { h1: 1.0, h2: -0.5, h3: 0.33, h5: 0.2, phase: 0 },
    campana: { h1: 0.85, h2: 0.42, h3: -0.25, h5: 0.32, phase: 45 }
  };
  const presetBtns = document.querySelectorAll("[data-unda-preset]");
  const audioBtn = document.getElementById("unda-audio-btn");
  const exportBtn = document.getElementById("unda-export-csv");
  const statusEl = document.getElementById("unda-status");

  let activeTab = false;
  let inViewport = false;
  let rafId = 0;
  let sweep = 0;

  // Dedicated lightweight Web Audio voice so Unda stays independent of BGM deck
  let undaCtx = null, undaOsc = null, undaGain = null, undaPlaying = false;

  const getParams = () => ({
    h1: Number(inputs.h1.value),
    h2: Number(inputs.h2.value),
    h3: Number(inputs.h3.value),
    h5: Number(inputs.h5.value),
    phase: Number(inputs.phase.value)
  });

  const evalWave = (theta, p) => {
    const phi = p.phase * Math.PI / 180;
    return p.h1 * Math.sin(theta) +
      p.h2 * Math.sin(2 * theta + phi) +
      p.h3 * Math.sin(3 * theta + phi) +
      p.h5 * Math.sin(5 * theta + phi);
  };

  function updateMetrics() {
    const p = getParams();
    outs.h1.textContent = p.h1.toFixed(2);
    outs.h2.textContent = p.h2.toFixed(2);
    outs.h3.textContent = p.h3.toFixed(2);
    outs.h5.textContent = p.h5.toFixed(2);
    outs.phase.textContent = p.phase + "°";

    const N = 1024;
    let min = Infinity, max = -Infinity, sumSq = 0;
    for (let i = 0; i < N; i++) {
      const y = evalWave((i / N) * Math.PI * 2, p);
      if (y < min) min = y;
      if (y > max) max = y;
      sumSq += y * y;
    }
    const vpp = max - min;
    const vrms = Math.sqrt(sumSq / N);
    const harm = Math.sqrt(p.h2 * p.h2 + p.h3 * p.h3 + p.h5 * p.h5);
    const thd = p.h1 > 0.01 ? (harm / p.h1) * 100 : (harm > 0 ? 100 : 0);
    const peak = Math.max(Math.abs(max), Math.abs(min));
    const cf = vrms > 1e-4 ? peak / vrms : 0;

    document.getElementById("unda-vpp").textContent = vpp.toFixed(2) + " V";
    document.getElementById("unda-vrms").textContent = vrms.toFixed(2) + " V";
    document.getElementById("unda-thd").textContent = thd.toFixed(1) + "%";
    document.getElementById("unda-cf").textContent = cf.toFixed(2);

    if (undaPlaying && undaCtx && undaOsc) applyPeriodicWave(p);
  }

  function applyPeriodicWave(p) {
    if (!undaCtx || !undaOsc) return;
    const real = new Float32Array(6);
    const imag = new Float32Array(6);
    const phi = p.phase * Math.PI / 180;
    const s = Math.sin(phi), c = Math.cos(phi);
    imag[1] = p.h1;
    real[2] = p.h2 * s; imag[2] = p.h2 * c;
    real[3] = p.h3 * s; imag[3] = p.h3 * c;
    real[5] = p.h5 * s; imag[5] = p.h5 * c;
    undaOsc.setPeriodicWave(undaCtx.createPeriodicWave(real, imag));
  }

  function stopSynth() {
    if (!undaPlaying) return;
    undaPlaying = false;
    if (audioBtn) {
      audioBtn.classList.remove("playing");
      audioBtn.textContent = "▶ Audire · 试听";
    }
    if (undaGain && undaCtx) {
      const t = undaCtx.currentTime;
      undaGain.gain.cancelScheduledValues(t);
      undaGain.gain.setTargetAtTime(0.0001, t, 0.02);
    }
    if (undaOsc) {
      const osc = undaOsc;
      undaOsc = null;
      setTimeout(() => { try { osc.stop(); osc.disconnect(); } catch {} }, 60);
    }
  }

  function startSynth() {
    stopAudio?.();
    if (!undaCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      undaCtx = new AC();
    }
    if (undaCtx.state === "suspended") undaCtx.resume();
    stopSynth();

    const filter = undaCtx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 1800;
    undaGain = undaCtx.createGain();
    undaGain.gain.setValueAtTime(0.0001, undaCtx.currentTime);
    undaGain.gain.linearRampToValueAtTime(0.11, undaCtx.currentTime + 0.04);

    undaOsc = undaCtx.createOscillator();
    undaOsc.frequency.value = 220;
    applyPeriodicWave(getParams());
    undaOsc.connect(filter);
    filter.connect(undaGain);
    undaGain.connect(undaCtx.destination);
    undaOsc.start();
    undaPlaying = true;
    if (audioBtn) {
      audioBtn.classList.add("playing");
      audioBtn.textContent = "⏸ Silere · 停止";
    }
  }

  function drawScope() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = canvas.clientWidth || 640;
    const h = canvas.clientHeight || 360;
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);

    // Sub-grid
    ctx.strokeStyle = "rgba(136, 247, 191, 0.1)";
    ctx.lineWidth = 1;
    const cols = 8, rowsCount = 6;
    for (let i = 1; i < cols; i++) {
      const gx = (w / cols) * i;
      ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, h); ctx.stroke();
    }
    for (let j = 1; j < rowsCount; j++) {
      const gy = (h / rowsCount) * j;
      ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(w, gy); ctx.stroke();
    }

    // Center axes
    ctx.strokeStyle = "rgba(168, 255, 214, 0.28)";
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(0, h / 2); ctx.lineTo(w, h / 2);
    ctx.moveTo(w / 2, 0); ctx.lineTo(w / 2, h);
    ctx.stroke();
    ctx.setLineDash([]);

    const p = getParams();
    const scaleY = h * 0.22;
    const pts = 220;

    ctx.save();
    ctx.strokeStyle = "#88f7bf";
    ctx.lineWidth = 2.6;
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    ctx.shadowColor = "rgba(128, 255, 192, 0.65)";
    ctx.shadowBlur = 10;
    ctx.beginPath();
    for (let i = 0; i <= pts; i++) {
      const t = i / pts;
      const x = t * w;
      const y = h / 2 - evalWave(t * Math.PI * 4 - sweep, p) * scaleY;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.restore();
  }

  function syncLoop() {
    const shouldAnimate = activeTab && inViewport && !document.hidden && !reduced.matches;
    if (shouldAnimate && !rafId) {
      const tick = () => {
        sweep = (sweep + 0.025) % (Math.PI * 2);
        drawScope();
        rafId = requestAnimationFrame(tick);
      };
      rafId = requestAnimationFrame(tick);
    } else if (!shouldAnimate && rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
  }

  function applyPreset(name, markBtn = true) {
    const data = presets[name];
    if (!data) return;
    Object.keys(data).forEach(k => { if (inputs[k]) inputs[k].value = String(data[k]); });
    if (markBtn) presetBtns.forEach(b => b.setAttribute("aria-pressed", String(b.dataset.undaPreset === name)));
    updateMetrics();
    drawScope();
  }

  presetBtns.forEach(btn => {
    btn.onclick = () => applyPreset(btn.dataset.undaPreset, true);
  });
  Object.values(inputs).forEach(input => {
    if (!input) return;
    input.addEventListener("input", () => {
      presetBtns.forEach(b => b.setAttribute("aria-pressed", "false"));
      updateMetrics();
      drawScope();
    });
  });

  if (audioBtn) {
    audioBtn.onclick = () => {
      if (undaPlaying) stopSynth();
      else startSynth();
    };
  }

  if (exportBtn) {
    exportBtn.onclick = () => {
      const p = getParams();
      const N = 1024;
      const samples = [];
      let peak = 0;
      for (let i = 0; i < N; i++) {
        const theta = (i / N) * Math.PI * 2;
        const val = evalWave(theta, p);
        peak = Math.max(peak, Math.abs(val));
        samples.push({ idx: i, theta, val });
      }
      const norm = peak > 1e-6 ? peak : 1;
      const lines = ["index,phase_rad,amplitude"];
      for (const s of samples) {
        lines.push(`${s.idx},${s.theta.toFixed(6)},${(s.val / norm).toFixed(6)}`);
      }
      const blob = new Blob([lines.join("\n") + "\n"], { type: "text/csv;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "unda-harmonic.csv";
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      if (statusEl) statusEl.textContent = "已导出 1024 点 ArbExpress CSV";
    };
  }

  if ("IntersectionObserver" in window) {
    new IntersectionObserver(entries => {
      inViewport = entries[0]?.isIntersecting || false;
      syncLoop();
    }, { threshold: 0.15 }).observe(canvas);
  }
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) stopSynth();
    syncLoop();
  });
  reduced.addEventListener("change", syncLoop);
  window.addEventListener("wloeve:main-audio-start", stopSynth);

  applyPreset("campana", true);

  return {
    setActive(on) {
      activeTab = on;
      if (!on) stopSynth();
      else {
        updateMetrics();
        drawScope();
      }
      syncLoop();
    }
  };
}

function initCommandPalette(api) {
  const modal = document.getElementById("index-modal");
  const input = document.getElementById("cmd-input");
  const list = document.getElementById("cmd-list");
  const easter = document.getElementById("cmd-easter");
  const openBtn = document.getElementById("nav-cmd-btn");
  const drawerBtn = document.getElementById("drawer-cmd-btn");
  if (!modal || !input || !list) return;

  const actions = [
    { group: "NAVIGATION", title: "Hero · 主页封面", sub: "回到景深首屏顶部", tag: "#hero", keys: "home hero 首页 顶部", run: () => api.navigateSection("hero") },
    { group: "NAVIGATION", title: "About · This Is Wloeve", sub: "个人简介与海岸明信片", tag: "#about", keys: "about 关于 简介 明信片", run: () => api.navigateSection("about") },
    { group: "NAVIGATION", title: "Officina · 海边工作台", sub: "从桌上的五件物品开始探索", tag: "#desk", keys: "desk tour 工作台 书桌", run: () => api.navigateSection("desk") },
    { group: "NAVIGATION", title: "Selected Work", sub: "W-cli / 局域网互传 / 谐波工具 / Personal Atelier", tag: "#work", keys: "work projects 作品 项目", run: () => api.navigateSection("work") },
    { group: "NAVIGATION", title: "Itinerarium · 海岸慢车", sub: "选站、听歌，带走一张纪念车票", tag: "#journey", keys: "coast ticket train 车票 纪念 旅行", run: () => api.navigateSection("journey") },
    { group: "NAVIGATION", title: "Epistulae", sub: `${letters.length} 篇海边随笔与工程笔记`, tag: "#journal", keys: "epistulae journal 手记 文章", run: () => api.navigateSection("journal") },
    { group: "NAVIGATION", title: "Laboratorium", sub: "取色器 / 示波器 / 点阵画板 / 显存估算", tag: "#projects", keys: "laboratorium lab spectrum unda 实验室", run: () => api.navigateSection("projects") },
    { group: "NAVIGATION", title: "Liber Imaginum", sub: "Wloeve 自设画集（画师：大小姐）", tag: "#archive", keys: "liber imaginum archive 画集 原画", run: () => api.navigateSection("archive") },
    { group: "NAVIGATION", title: "Pinacotheca · Bento", sub: "展廊 / Nocturna / Flabellum / Claviatura / Horologium", tag: "#explore", keys: "pinacotheca explore 探索 工坊", run: () => api.navigateSection("explore") },
    { group: "NAVIGATION", title: "Pulsus & Sortes", sub: "实时电台遥测 & 抽取彩蛋", tag: "#pulse", keys: "pulsus sortes slot 抽奖", run: () => api.navigateSection("pulse") },
    { group: "NAVIGATION", title: "Colophon", sub: "制作鸣谢 & Gemini 附言", tag: "#credits", keys: "colophon credits 鸣谢", run: () => api.navigateSection("credits") },

    ...letters.map((note, idx) => ({
      group: "EPISTULAE",
      title: note.title,
      sub: note.category + " · " + api.tracks[note.track - 1].short,
      tag: "VOL." + String(idx + 1).padStart(2, "0"),
      keys: note.slug + " " + note.category + " " + note.title,
      body: [note.dek, note.quote, ...note.paragraphs].join(" "),
      run: () => api.openLetter(note.slug)
    })),

    { group: "NOCTURNA", title: "播放 / 暂停 Nocturna", sub: "切换当前 FM 88.6 曲目状态", tag: "PLAY", keys: "play pause music audio 播放 暂停 音乐", run: () => api.togglePlay() },
    { group: "NOCTURNA", title: "Pluvia · 细雨底噪", sub: "开启或关闭环境雨声层", tag: "FX", keys: "pluvia rain 雨声 底噪", run: () => api.toggleRain() },
    ...api.tracks.map((t, idx) => ({
      group: "NOCTURNA",
      title: t.title,
      sub: t.mood,
      tag: t.num,
      keys: "track bgm " + t.short + " " + t.title,
      run: () => api.playTrack(idx)
    })),

    ...api.heroCovers.map((c, idx) => ({
      group: "FLABELLUM",
      title: c.title,
      sub: "切换首屏景深封面与氛围粒子",
      tag: "COVER 0" + (idx + 1),
      keys: "cover flabellum 封面 " + c.title,
      run: () => api.applyHeroCover(idx, true)
    })),

    { group: "INSTRUMENTA", title: "Memoria · 显存估算", sub: "计算模型权重和上下文缓存的显存开销", tag: "LAB 04", keys: "memoria memory vram llm kv cache 本地 AI 大模型 量化 显存 估算", run: () => api.switchLabTab("memory", true) },
    { group: "INSTRUMENTA", title: "Matrix · 点阵画板", sub: "画 16 × 16 像素图，导出 C 数组或 PNG", tag: "LAB 03", keys: "matrix led bitmap 像素 点阵 嵌入式 画板", run: () => api.switchLabTab("matrix", true) },
    { group: "INSTRUMENTA", title: "Unda · 谐波示波器", sub: "在 Laboratorium 中调节谐波并导出 CSV", tag: "LAB 02", keys: "unda oscilloscope wave csv 示波器 谐波", run: () => api.switchLabTab("unda", true) },
    { group: "INSTRUMENTA", title: "Spectrum · 取色实验室", sub: "像素取色与 CSS 色板导出", tag: "LAB 01", keys: "spectrum color hex rgb 取色器", run: () => api.switchLabTab("spectrum", true) },
    { group: "INSTRUMENTA", title: "Flabellum · 折扇画屏", sub: "打开四幅自设封面选择器", tag: "MODAL", keys: "flabellum 折扇", run: () => api.openModal("fan-modal") },
    { group: "INSTRUMENTA", title: "Claviatura · 合成器电钢", sub: "打开键盘演奏迷你电钢", tag: "SYNTH", keys: "claviatura piano synth 钢琴", run: () => api.openModal("piano-modal") },
    { group: "INSTRUMENTA", title: "Horologium · 计时器", sub: "自定义 1 到 90 分钟的专注时钟", tag: "TIMER", keys: "horologium timer 计时 专注时钟 番茄钟", run: () => api.openModal("timer-modal") },
    { group: "INSTRUMENTA", title: "Votum · 愿景胶囊", sub: "写下或查看留存的小心愿", tag: "WISH", keys: "votum wish 心愿", run: () => api.openModal("wish-modal") },
    { group: "INSTRUMENTA", title: "Pinacotheca · 全屏灯箱", sub: "浏览大小姐绘制的四幅自设原画", tag: "ART", keys: "pinacotheca gallery lightbox 原画 大图", run: () => api.openGalleryAt(0) },
    { group: "INSTRUMENTA", title: "Postscriptum · Gemini", sub: "打开结尾幕后手记与彩蛋说明", tag: "NOTE", keys: "postscriptum gemini 彩蛋 鸣谢", run: () => api.openModal("gemini-modal") }
  ];

  const easterEggs = {
    whoami: "wloeve@atelier\nRole: Student · Tinkerer (C++ / Rust / Python / PIO)\nOC Art: 大小姐   |   Web & BGM: Gemini ✦",
    neofetch: "        ✦   WLOEVE // ATELIER\n  OS    : GitHub Pages Static HTML5\n  Host  : Wloeve\n  Art   : 大小姐 (4 Original OC Plates)\n  Audio : Nocturna FM 88.6 (4 BGMs + WebAudio Synth)\n  Lab   : Spectrum + Unda Harmonic Scope",
    help: "可用快捷指令：\n• 输入关键词筛选页面版块、手记文章、BGM 或工具\n• 终端彩蛋命令：whoami / neofetch / 520 / help",
    "520": "✦ Epistula Lucis — 按 Enter 打开 Postscriptum · Gemini"
  };

  const search = actions.map(item => ({
    item, title: item.title.toLowerCase(),
    secondary: [item.sub, item.tag, item.keys].join(" ").toLowerCase(),
    body: (item.body || "").toLowerCase()
  }));
  let filtered = actions;
  let activeIdx = 0;

  function renderResults() {
    const raw = input.value.trim().toLowerCase();
    if (easter) {
      if (Object.hasOwn(easterEggs, raw)) {
        easter.textContent = easterEggs[raw];
        easter.hidden = false;
      } else {
        easter.hidden = true;
      }
    }

    // Prefer command names over incidental matches in an article's body.
    const words = raw.split(/\s+/);
    filtered = raw ? search.map(({ item, title, secondary, body }) => {
      const score = words.reduce((sum, word) => sum + (title.includes(word) ? 4 :
        secondary.includes(word) ? 2 : body.includes(word) ? 1 : -Infinity), 0);
      return { item, score };
    }).filter(hit => hit.score > 0).sort((a, b) => b.score - a.score).map(hit => hit.item) : actions;
    input.removeAttribute("aria-activedescendant");
    list.scrollTop = 0;

    activeIdx = 0;
    list.replaceChildren();
    if (!filtered.length) {
      const empty = document.createElement("div");
      empty.className = "cmd-empty";
      empty.textContent = easterEggs[raw] ? "按 Esc 返回，或换个关键词试试。" : "没有找到匹配项，试试输入 ep, unda, vesp, whoami。";
      list.appendChild(empty);
      return;
    }

    let lastGroup = "";
    filtered.forEach((item, i) => {
      if (!raw && item.group !== lastGroup) {
        lastGroup = item.group;
        const g = document.createElement("div");
        g.className = "cmd-group-title";
        g.textContent = item.group;
        list.appendChild(g);
      }
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "cmd-item" + (i === activeIdx ? " active" : "");
      btn.setAttribute("role", "option");
      btn.id = "cmd-result-" + i;
      btn.tabIndex = -1;
      if (!i) input.setAttribute("aria-activedescendant", btn.id);
      btn.setAttribute("aria-selected", String(i === activeIdx));

      const main = document.createElement("span");
      main.className = "cmd-item-main";
      const strong = document.createElement("strong");
      strong.textContent = item.title;
      const small = document.createElement("small");
      small.textContent = item.sub;
      main.append(strong, small);

      const tag = document.createElement("span");
      tag.className = "cmd-item-tag";
      tag.textContent = item.tag;

      btn.append(main, tag);
      btn.onclick = () => execute(i);
      btn.onmouseenter = () => setActive(i);
      list.appendChild(btn);
    });
  }

  function setActive(nextIdx) {
    const items = list.querySelectorAll(".cmd-item");
    if (!items.length) return;
    activeIdx = (nextIdx + items.length) % items.length;
    items.forEach((el, i) => {
      const on = i === activeIdx;
      el.classList.toggle("active", on);
      el.setAttribute("aria-selected", String(on));
      if (on) {
        input.setAttribute("aria-activedescendant", el.id);
        el.scrollIntoView({ block: "nearest" });
      }
    });
  }

  function execute(idx) {
    const raw = input.value.trim().toLowerCase();
    if (raw === "520") {
      api.closeModal("index-modal");
      api.openModal("gemini-modal");
      return;
    }
    const item = filtered[idx];
    if (!item) return;
    api.closeModal("index-modal");
    item.run();
  }

  function openPalette() {
    input.value = "";
    renderResults();
    api.openModal("index-modal");
    setTimeout(() => input.focus(), 40);
  }

  if (openBtn) openBtn.onclick = openPalette;
  if (drawerBtn) drawerBtn.onclick = openPalette;
  input.addEventListener("input", renderResults);
  input.addEventListener("keydown", e => {
    if (e.isComposing) return;
    if (e.key === "ArrowDown") { e.preventDefault(); setActive(activeIdx + 1); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setActive(activeIdx - 1); }
    else if (e.key === "Enter") { e.preventDefault(); execute(activeIdx); }
  });

  window.addEventListener("keydown", e => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
      e.preventDefault();
      if (modal.classList.contains("open")) api.closeModal("index-modal");
      else openPalette();
      return;
    }
    if (
      e.key === "/" &&
      !e.metaKey && !e.ctrlKey && !e.altKey &&
      !modal.classList.contains("open") &&
      !document.querySelector(".overlay-modal.open") &&
      !/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName || "")
    ) {
      e.preventDefault();
      openPalette();
    }
  });
}
