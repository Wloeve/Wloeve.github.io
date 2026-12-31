// Static GitHub Pages tools. No requests for artwork until the ticket is near the viewport.
function saveStudioFile(blob, name) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}

function initCoastLine({ syncAudioUI, move }) {
  const $ = id => document.getElementById(id);
  const stops = [...document.querySelectorAll("[data-stop]")];
  const canvas = $("rail-pass");
  const save = $("save-ticket");
  const status = $("ticket-status");
  const name = $("passenger");
  const scenes = {
    august: ["scene-dawn", "CLEAR SKY", "#176784"],
    tide: ["scene-twilight", "SUNSET BRIDGE", "#963c4a"],
    midnight: ["scene-midnight", "NIGHT HARBOR", "#433c80"]
  };
  let current, request = 0;
  const day = new Date();
  const date = [day.getFullYear(), day.getMonth() + 1, day.getDate()].map(n => String(n).padStart(2, "0")).join(".");
  function draw() {
    if (current) paintTicket(canvas, current, date, name.value.trim() || "Guest");
  }
  async function select(button) {
    const token = ++request;
    const slug = button.dataset.stop;
    const note = letters.find(item => item.slug === slug);
    const [scene, english, ink] = scenes[slug];
    const id = stops.indexOf(button) + 1;
    const station = button.querySelector("span").textContent;
    const time = button.querySelector("time").textContent;
    save.disabled = true;
    status.textContent = "正在出票…";
    const image = new Image();
    image.src = "assets/responsive/" + scene + "-1344.webp";
    try {
      await image.decode();
    } catch {
      if (token !== request) return;
      status.textContent = "风景暂未加载，点站名重试。";
      save.disabled = !current;
      return;
    }
    if (token !== request) return;
    current = { image, ink, id, english, station, time, slug };
    stops.forEach(stop => stop.setAttribute("aria-pressed", String(stop === button)));
    button.parentElement.style.setProperty("--stop", id - 1);
    $("journey").dataset.scene = slug;
    $("coast-song").dataset.song = note.track - 1;
    $("coast-story").href = "#/journal/" + slug;
    $("coast-story").textContent = note.title + " ↗";
    syncAudioUI();
    draw();
    const description = "海岸慢车纪念票，工作室至" + station + "，" + date + " " + time + " 发车";
    canvas.setAttribute("aria-label", description);
    $("ticket-caption").textContent = description;
    status.textContent = "";
    save.disabled = false;
    move(canvas, { transform: ["translateY(10px) rotate(-2deg)", "translateY(0) rotate(0)"] }, .46);
  }
  const initial = () => { if (!request) select(stops[1]); };
  if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) {
        observer.disconnect();
        initial();
      }
    }, { rootMargin: "320px" });
    observer.observe($("journey"));
  } else initial();
  stops.forEach(button => button.addEventListener("click", () => {
    try { history.replaceState(history.state, "", "#/journey/" + button.dataset.stop); } catch {}
    select(button);
  }));
  name.addEventListener("input", draw);
  save.addEventListener("click", () => {
    const filename = "Wloeve-" + current.slug + "-" + date + ".png";
    canvas.toBlob(blob => {
      if (blob) saveStudioFile(blob, filename);
      else status.textContent = "未能生成图片，请重试。";
    });
  });
  return slug => select(stops.find(button => button.dataset.stop === slug) || stops[1]);
}

// Draw the preview and the exported PNG from the same print layout at 2× scale.
function paintTicket(canvas, ticket, date, passenger) {
  const { image, ink, id, station, english, time } = ticket;
  const ctx = canvas.getContext("2d");
  const paper = "#fffaf0", red = "#c33936", dark = "#192d45";
  ctx.save();
  ctx.scale(2, 2);
  ctx.clearRect(0, 0, 720, 480);
  const text = (value, x, y, size, color = dark, max = 660, font = "monospace") => {
    ctx.font = "bold " + size + "px " + font;
    ctx.fillStyle = color;
    ctx.fillText(value, x, y, max);
  };
  const rect = (x, y, w, h, color) => {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
  };
  const line = (path, color, weight = 2) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = weight;
    ctx.stroke(new Path2D(path));
  };
  const cjk = '"PingFang SC", "Microsoft YaHei", sans-serif';
  rect(0, 0, 720, 480, paper);
  rect(0, 0, 720, 49, ink);
  // Railway logotype and three windows.
  ctx.fillStyle = paper;
  ctx.fill(new Path2D("M21 15h25q7 0 17 14H21ZM21 32h43v3H21Z"));
  for (let x = 26; x <= 46; x += 8) rect(x, 19, 5, 5, ink);
  text("WLOEVE   /   COAST RAILWAY", 79, 31, 18, paper);
  text("SINGLE TRIP", 463, 30, 14, paper);
  text("No. 08" + id, 607, 31, 18, paper);

  const w = image.naturalWidth, h = image.naturalHeight;
  const slice = Math.min(h, w * 242 / 578);
  ctx.drawImage(image, 0, (h - slice) * .56, w, slice, 0, 49, 578, 242);
  rect(0, 291, 578, 5, ink);
  text("工作室", 26, 352, 37, dark, 125, cjk);
  text("ATELIER", 29, 377, 15, ink);
  line("M166 341H252L239 330", dark, 3);
  text(station, 281, 352, 37, dark, 126, cjk);
  text(english, 283, 377, 15, ink);
  rect(26, 397, 523, 1, "#b9b6aa");
  text("DATE", 27, 422, 13, ink);
  text("DEPARTURE", 204, 422, 13, ink);
  text("PASSENGER", 350, 422, 13, ink);
  text(date, 26, 456, 23);
  text(time, 204, 456, 23);
  text(passenger, 350, 456, 23, dark, 198, cjk);

  // Cancellation mark, printed over both the landscape and the station name strip.
  ctx.save();
  ctx.translate(488, 311);
  ctx.rotate(-.24);
  ctx.globalAlpha = .88;
  for (const radius of [64, 58]) {
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, 2 * Math.PI);
    ctx.strokeStyle = red;
    ctx.lineWidth = radius === 64 ? 3 : 1.5;
    ctx.stroke();
  }
  ctx.textAlign = "center";
  text("✦  WCR  ✦", 0, -25, 15, red);
  line("M-48 -15H48M-48 17H48", red);
  text("海 岸 線", 0, 9, 21, red, 90, cjk);
  text("0" + id + "  /  03", 0, 39, 14, red);
  ctx.restore();
  ctx.textAlign = "center";
  text("WL", 649, 111, 27, ink);
  text("0" + id, 648, 178, 66, ink);
  text("CAR  01", 649, 219, 16, dark);
  text("SEAT  " + id + "A", 649, 246, 16, dark);
  rect(604, 273, 90, 2, ink);
  text("指定席", 649, 306, 17, ink, 98, cjk);
  // Decorative barcode, not a scannable identifier.
  const bars = "13112122411132221143112131231221112131412112432111";
  for (let i = 0, y = 335; i < bars.length; i++) {
    if (i % 2 === 0) rect(606, y, 85, Number(bars[i]), dark);
    y += Number(bars[i]);
  }
  text("WLOEVE", 649, 457, 15, ink);
  ctx.setLineDash([6, 5]);
  line("M578 0V480", "#8a8984", 1.5);
  ctx.globalCompositeOperation = "destination-out";
  for (const y of [0, 480]) {
    ctx.beginPath();
    ctx.arc(578, y, 14, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function initMatrix() {
  const $ = id => document.getElementById(id);
  const grid = $("led-grid");
  const status = $("led-status");
  const key = "wloeve.matrix.v1";
  // Each 16-bit word is one scanline. Bit 15 is the leftmost pixel.
  const patterns = {
    w:      [0,0,0x6006,0x6006,0x6006,0x6006,0x6186,0x63c6,0x33cc,0x33cc,0x366c,0x1e78,0x1c38,0x1818,0,0],
    coffee: [0x0880,0x1100,0x0880,0,0,0x7ff8,0x401c,0x4012,0x4012,0x401c,0x2010,0x1020,0x0fc0,0,0x7ffc,0],
    train:  [0x07e0,0x0420,0x1ff8,0x2004,0x2004,0x3ffc,0x2184,0x2184,0x3ffc,0x2004,0x2c34,0x2004,0x1ff8,0x0810,0x1ff8,0x2004]
  };
  const cells = [], undo = [];
  const hex = n => "0x" + n.toString(16).toUpperCase().padStart(4, "0");
  const bit = index => 1 << (15 - index % 16);
  let rows = patterns.w.slice();
  let cursor = 0, stroke = null, frame = 0;
  try {
    const saved = JSON.parse(localStorage.getItem(key));
    if (Array.isArray(saved) && saved.length === 16 &&
        saved.every(row => Number.isInteger(row) && row >= 0 && row <= 65535)) rows = saved;
  } catch { /* Storage may be blocked. Editing and export still work. */ }

  function isLit(index) { return !!(rows[index >> 4] & bit(index)); }
  function source() {
    const data = [];
    for (let i = 0; i < 16; i += 4) data.push("  " + rows.slice(i, i + 4).map(hex).join(", "));
    return "#include <stdint.h>\n// 16 x 16, top to bottom, bit 15 = left\nstatic const uint16_t bitmap[16] = {\n" +
      data.join(",\n") + "\n};\n";
  }
  function render() {
    frame = 0;
    let count = 0;
    cells.forEach((cell, index) => {
      const lit = isLit(index);
      if (lit) count++;
      if (cell.getAttribute("aria-selected") !== String(lit)) cell.setAttribute("aria-selected", String(lit));
    });
    $("led-count").textContent = String(count).padStart(3, "0") + " / 256";
    $("led-code").textContent = source();
    $("led-undo").disabled = !undo.length;
  }
  function commit(before) {
    if (before) {
      if (before.every((v, i) => v === rows[i])) return;
      undo.push(before);
      if (undo.length > 32) undo.shift();
    }
    render();
    try {
      localStorage.setItem(key, JSON.stringify(rows));
      status.textContent = "已保存在此浏览器";
    } catch {
      status.textContent = "本地存储不可用，请下载文件保留图案。";
    }
  }
  function focus(index) {
    cells[cursor].tabIndex = -1;
    cursor = index;
    cells[cursor].tabIndex = 0;
    cells[cursor].focus({ preventScroll: true });
  }
  for (let y = 0; y < 16; y++) {
    const row = document.createElement("div");
    row.setAttribute("role", "row");
    for (let x = 0; x < 16; x++) {
      const index = y * 16 + x;
      const cell = document.createElement("button");
      cell.type = "button";
      cell.tabIndex = index ? -1 : 0;
      cell.setAttribute("role", "gridcell");
      cell.setAttribute("aria-label", "第 " + (y + 1) + " 行，第 " + (x + 1) + " 列");
      cell.addEventListener("click", event => {
        // Pointer strokes are handled by the grid. Accept keyboard and assistive clicks here.
        if (event.detail || stroke) return;
        const before = rows.slice();
        rows[y] ^= bit(index);
        commit(before);
      });
      row.append(cell);
      cells.push(cell);
    }
    grid.append(row);
  }
  grid.addEventListener("keydown", event => {
    const x = cursor % 16;
    const delta = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -16, ArrowDown: 16, Home: -x, End: 15 - x }[event.key];
    if (delta === undefined) return;
    event.preventDefault();
    if ((x === 0 && event.key === "ArrowLeft") || (x === 15 && event.key === "ArrowRight")) return;
    if (cells[cursor + delta]) focus(cursor + delta);
  });
  function paint(event) {
    const bounds = stroke.bounds;
    const coord = value => Math.max(0, Math.min(15, Math.floor(value * 16)));
    const x = coord((event.clientX - bounds.left) / bounds.width);
    const y = coord((event.clientY - bounds.top) / bounds.height);
    const index = y * 16 + x;
    if (stroke.last === index) return;
    if (stroke.last === null) {
      stroke.last = index;
      stroke.on = !isLit(index);
      focus(index);
    }
    // Interpolate skipped cells on fast drags, keeping one undo entry per stroke.
    const x0 = stroke.last % 16, y0 = stroke.last >> 4;
    const steps = Math.max(1, Math.abs(x - x0), Math.abs(y - y0));
    for (let i = 1; i <= steps; i++) {
      const mask = bit(Math.round(x0 + (x - x0) * i / steps));
      const row = Math.round(y0 + (y - y0) * i / steps);
      if (stroke.on) rows[row] |= mask;
      else rows[row] &= ~mask;
    }
    stroke.last = index;
    if (!frame) frame = requestAnimationFrame(render);
  }
  grid.addEventListener("pointerdown", event => {
    if (stroke || !event.isPrimary || event.button !== 0) return;
    event.preventDefault();
    grid.setPointerCapture(event.pointerId);
    stroke = { id: event.pointerId, bounds: grid.getBoundingClientRect(), before: rows.slice(), last: null };
    paint(event);
  });
  grid.addEventListener("pointermove", event => {
    if (stroke?.id === event.pointerId) paint(event);
  });
  grid.addEventListener("lostpointercapture", event => {
    if (stroke?.id !== event.pointerId) return;
    const before = stroke.before;
    stroke = null;
    commit(before);
  });

  function replace(next) {
    const before = rows;
    rows = next;
    commit(before);
  }
  document.querySelectorAll("[data-pattern]").forEach(button => {
    button.onclick = () => replace(patterns[button.dataset.pattern].slice());
  });
  $("led-clear").onclick = () => replace(Array(16).fill(0));
  $("led-invert").onclick = () => replace(rows.map(row => row ^ 0xffff));
  $("led-undo").onclick = () => {
    if (!undo.length) return;
    rows = undo.pop();
    commit();
  };
  $("led-export").onclick = () => saveStudioFile(new Blob([source()], { type: "text/plain" }), "bitmap.h");
  $("led-copy").onclick = async () => {
    try {
      await navigator.clipboard.writeText(source());
      status.textContent = "C 数组已复制";
    } catch {
      const range = document.createRange();
      range.selectNodeContents($("led-code"));
      $("led-code").focus();
      const selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      status.textContent = "已选中代码，请手动复制。";
    }
  };
  $("led-png").onclick = () => {
    const png = document.createElement("canvas");
    png.width = png.height = 512;
    const ctx = png.getContext("2d");
    ctx.fillStyle = "#151621";
    ctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 256; i++) {
      ctx.fillStyle = isLit(i) ? "#ffbf80" : "#302c38";
      ctx.fillRect(i % 16 * 32 + 2, (i >> 4) * 32 + 2, 28, 28);
    }
    png.toBlob(blob => {
      if (blob) saveStudioFile(blob, "matrix.png");
      else status.textContent = "未能生成图片，请重试。";
    });
  };
  render();
}
