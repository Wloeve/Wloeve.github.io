// The directory and reading view share bookmarks and a single local reading position.
function initReading({ letters, refresh, resume }) {
  const $ = id => document.getElementById(id);
  const main = $("reader");
  const key = "wloeve.reading.v1";
  const valid = slug => letters.some(note => note.slug === slug);
  let settings;
  try { settings = JSON.parse(localStorage.getItem(key)); } catch {}
  const saved = new Set(Array.isArray(settings?.saved) ? settings.saved.filter(valid) : []);
  const stars = new Map();
  const sizes = [16, 18, 20, 22, 24];
  let font = sizes.includes(settings?.font) ? settings.font : 18;
  let dark = settings?.dark === true;
  let last = settings?.last;
  if (!valid(last?.slug) || !Number.isFinite(last.ratio) || last.ratio <= 0 || last.ratio >= 1) last = null;
  let current = null;
  let writeTimer, statusTimer;

  function report(message) {
    clearTimeout(statusTimer);
    const status = $("letter-copy-status");
    status.textContent = message;
    statusTimer = setTimeout(() => { status.textContent = ""; }, 2600);
  }
  function store() {
    clearTimeout(writeTimer);
    writeTimer = null;
    try {
      localStorage.setItem(key, JSON.stringify({ saved: [...saved], dark, font, last }));
      return true;
    } catch { return false; }
  }
  function renderTools() {
    main.style.setProperty("--read-size", font + "px");
    main.classList.toggle("night", dark);
    document.body.classList.toggle("night-reading", dark && !!current);
    $("reader-night").setAttribute("aria-pressed", String(dark));
    $("font-smaller").disabled = font === sizes[0];
    $("font-larger").disabled = font === sizes.at(-1);
    const selected = saved.has(current);
    $("letter-save").setAttribute("aria-pressed", String(selected));
    $("letter-save").querySelector("span").textContent = selected ? "已收藏" : "收藏";
    stars.forEach((button, slug) => button.setAttribute("aria-pressed", String(saved.has(slug))));
    document.querySelector('[data-filter="saved"]').textContent = "收藏 · " + String(saved.size).padStart(2, "0");
  }
  function toggle(slug) {
    if (saved.has(slug)) saved.delete(slug);
    else saved.add(slug);
    renderTools();
    const persisted = store();
    if (!current) {
      refresh();
      if (!persisted) $("journal-results").textContent += " · 收藏仅本次有效";
    } else {
      report((saved.has(slug) ? "已收藏" : "已移出收藏") + (persisted ? "" : " · 仅本次有效"));
    }
  }
  $("letter-save").onclick = () => toggle(current);
  $("reader-night").onclick = () => {
    dark = !dark;
    renderTools();
    store();
  };
  function distance() {
    // Use the last line of text, not the footer, as the end of an article.
    return Math.max(1, $("letter-text").getBoundingClientRect().bottom + scrollY - innerHeight + 48);
  }
  function progress() {
    if (!current) return;
    const ratio = Math.max(0, Math.min(1, scrollY / distance()));
    $("reader-progress").style.transform = "scaleX(" + ratio + ")";
    $("read-percent").textContent = Math.floor(ratio * 100) + "%";
    if (ratio >= .99 && last?.slug === current) last = null;
    else if (ratio > .05 && ratio < .99) last = { slug: current, ratio };
    else return;
    clearTimeout(writeTimer);
    writeTimer = setTimeout(store, 300);
  }
  function directory() {
    const note = letters.find(item => item.slug === last?.slug);
    $("journal-resume").hidden = !note;
    if (note) $("continue-note").textContent = "继续阅读　" + note.title + "　·　" + Math.floor(last.ratio * 100) + "% →";
  }
  $("forget-note").onclick = () => {
    last = null;
    store();
    directory();
    $("journal-query").focus({ preventScroll: true });
  };
  $("continue-note").onclick = () => {
    if (!last) return;
    const { slug, ratio } = last;
    resume(slug);
    window.scrollTo(0, ratio * distance());
  };
  function resize(by) {
    const ratio = Math.min(1, scrollY / distance());
    font = sizes[sizes.indexOf(font) + by] ?? font;
    renderTools();
    store();
    window.scrollTo(0, ratio * distance());
    report("字号 " + font + " px");
  }
  $("font-smaller").onclick = () => resize(-1);
  $("font-larger").onclick = () => resize(1);
  let frame = 0;
  function schedule() {
    if (!current || frame) return;
    frame = requestAnimationFrame(() => { frame = 0; progress(); });
  }
  window.addEventListener("scroll", schedule, { passive: true });
  window.addEventListener("resize", schedule);
  window.addEventListener("pagehide", () => { if (writeTimer) store(); });
  if ("ResizeObserver" in window) new ResizeObserver(schedule).observe($("letter-text"));
  const related = {
    oscillator: ["去调节波形", "projects/unda"],
    "local-silicon": ["估算本地模型显存", "projects/memory"],
    vinyl: ["体验图像取色", "projects/spectrum"],
    matrix: ["打开点阵画板", "projects/matrix"]
  };
  directory();
  return {
    saved, report,
    addBookmark(note) {
      const star = document.createElement("button");
      star.type = "button";
      star.className = "note-bookmark";
      star.setAttribute("aria-label", "收藏《" + note.title + "》");
      star.setAttribute("aria-pressed", String(saved.has(note.slug)));
      star.append($("letter-save").querySelector("svg").cloneNode(true));
      star.onclick = () => {
        toggle(note.slug);
        if (star.closest("[hidden]")) document.querySelector('[data-filter="saved"]').focus({ preventScroll: true });
      };
      stars.set(note.slug, star);
      return star;
    },
    show(note) {
      clearTimeout(statusTimer);
      if (writeTimer) store();
      current = note?.slug || null;
      renderTools();
      if (!note) return directory();
      const destination = ["august", "tide", "midnight"].includes(note.slug) ? "journey/" + note.slug : "journey";
      const [label, target] = related[note.slug] || ["领取沿途车票", destination];
      $("letter-related").textContent = label + " ↗";
      $("letter-related").href = "#/" + target;
      schedule();
    }
  };
}

// Keep author-supplied markup literal. Only paired backticks turn into inline code.
function noteParagraph(text) {
  const p = document.createElement("p");
  text.split(/`([^`]+)`/g).forEach((part, index) => {
    if (!(index % 2)) p.append(part);
    else {
      const code = document.createElement("code");
      code.textContent = part;
      p.append(code);
    }
  });
  return p;
}

function bitDemo() {
  const lab = document.createElement("fieldset");
  lab.className = "bit-demo";
  const label = document.createElement("legend");
  label.textContent = "点亮这一行 · BIT 15 → 0";
  const strip = document.createElement("div");
  const value = document.createElement("output");
  let word = 0x8001;
  const render = () => {
    [...strip.children].forEach((led, i) => led.setAttribute("aria-pressed", String(!!(word & (1 << (15 - i))))));
    value.textContent = word.toString(2).padStart(16, "0") + "　0x" + word.toString(16).toUpperCase().padStart(4, "0");
  };
  for (let bit = 15; bit >= 0; bit--) {
    const led = document.createElement("button");
    led.type = "button";
    led.setAttribute("aria-label", "第 " + bit + " 位");
    led.onclick = () => { word ^= 1 << bit; render(); };
    strip.append(led);
  }
  render();
  lab.append(label, strip, value);
  return lab;
}
