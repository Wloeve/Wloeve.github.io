function initAtelier({ tracks, syncAudioUI, updateScrollEffects, fitBrandWordmark, dockFloatingPlayerNow, closeOverlays }) {
  const $ = id => document.getElementById(id);
  const number = n => String(n).padStart(2, "0");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const enter = (element, offset = 12) => {
    if (reduced.matches || !window.MotionMini || !element.animate || !element.getClientRects().length) return;
    MotionMini.animate(element, {
      opacity: [0.25, 1], transform: ["translateY(" + offset + "px)", "translateY(0px)"]
    }, { duration: 0.42, ease: [0.22, 1, 0.36, 1] });
  };

  // The postcard and the record shelf share the same coast, at different hours.
  const cards = [
    ["scene-dawn.jpg", "晴空站台", "晨光里的海边车站"],
    ["scene-twilight.jpg", "日落长桥", "晚霞中的海上长桥"],
    ["scene-midnight.jpg", "午夜公路", "雨后月光下的海岸线"]
  ];
  let card = 0;
  function turnCard(step) {
    card = (card + step + cards.length) % cards.length;
    const [image, name, description] = cards[card];
    $("post-scene").src = "assets/" + image;
    $("post-scene").alt = description;
    $("post-name").textContent = number(card + 1) + " / 03　" + name;
    enter($("post-scene"));
  }
  $("post-prev").onclick = () => turnCard(-1);
  $("post-next").onclick = () => turnCard(1);

  const linkTo = note => "#/journal/" + note.slug;
  const rows = letters.map((note, index) => {
    const row = document.createElement("li");
    const select = document.createElement("button");
    select.type = "button";
    select.setAttribute("aria-label", "选中唱片《" + tracks[note.track - 1].short + "》");
    select.textContent = number(index + 1);
    select.onclick = () => feature(index);
    const link = document.createElement("a");
    link.href = linkTo(note);
    const title = document.createElement("strong");
    title.textContent = note.title;
    const sub = document.createElement("small");
    sub.textContent = note.category + "　/　♫ " + tracks[note.track - 1].short;
    link.append(title, sub);
    row.append(select, link);
    $("journal-list").append(row);
    return select;
  });

  function feature(index) {
    const track = letters[index].track - 1;
    rows.forEach((button, i) => button.setAttribute("aria-pressed", String(i === index)));
    $("sleeve-art").src = tracks[track].cover;
    $("sleeve-art").alt = tracks[track].short + "专辑封面";
    $("featured-track").dataset.song = track;
    syncAudioUI();
    enter($("sleeve-art"), -8);
  }
  feature(0);

  const siteTitle = document.title;
  function read(note) {
    const index = letters.indexOf(note);
    feature(index);
    document.title = note.title + " · Wloeve";
    $("letter-number").textContent = "VOL. " + number(index + 1) + "　/　" + note.category;
    $("letter-title").textContent = note.title;
    $("letter-track").dataset.song = note.track - 1;
    syncAudioUI();
    const art = $("letter-art");
    art.style.opacity = "0";
    art.onload = () => { art.style.opacity = "1"; };
    art.src = "assets/" + note.image;
    if (art.complete) art.style.opacity = "1";
    art.alt = note.alt;
    $("letter-text").replaceChildren(...note.paragraphs.map(text => {
      const p = document.createElement("p");
      p.textContent = text;
      return p;
    }));
    const next = letters[(index + 1) % letters.length];
    $("next-letter").href = linkTo(next);
    $("next-letter").textContent = "下一篇 · " + next.title + " →";
    $("letter-title").focus({ preventScroll: true });
    enter($("reader").querySelector("article"));
  }

  // Only switch the two main areas. The audio deck and its media nodes stay mounted.
  function route({ smooth = false, restore = null } = {}) {
    const path = location.hash.replace(/^#\/?/, "");
    const note = letters.find(item => "journal/" + item.slug === path);
    const wasReading = !$("reader").hidden;
    // Finish pending transitions before their targets leave the rendered tree.
    if (Boolean(note) !== wasReading) {
      const outgoing = wasReading ? [$("reader").querySelector("article")] : [$("post-scene"), $("sleeve-art")];
      outgoing.forEach(element => element.getAnimations?.().forEach(animation => animation.finish()));
    }
    $("home").hidden = !!note;
    $("reader").hidden = !note;
    if (note) {
      read(note);
      dockFloatingPlayerNow();
      window.scrollTo({ top: restore ?? 0, behavior: "instant" });
    } else {
      document.title = siteTitle;
      if (wasReading) fitBrandWordmark();
      const target = [...$("home").children].find(section => section.id === path) || $("hero");
      if (restore !== null) window.scrollTo({ top: restore, behavior: "instant" });
      else target.scrollIntoView({ behavior: smooth && !wasReading && !reduced.matches ? "smooth" : "instant" });
      if (wasReading || smooth) {
        target.tabIndex = -1;
        target.focus({ preventScroll: true });
      }
    }
    updateScrollEffects();
  }

  document.addEventListener("click", event => {
    const link = event.target.closest('a[href^="#/"]');
    if (!link || event.defaultPrevented || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    if (link.hash !== location.hash) {
      history.replaceState({ y: scrollY }, "", location.href);
      history.pushState(null, "", link.hash);
    }
    closeOverlays();
    route({ smooth: true });
  });
  window.addEventListener("popstate", event => {
    closeOverlays();
    route({ restore: event.state?.y ?? null });
  });
  route();
  initSampler();
}

function initSampler() {
  const image = document.getElementById("sample-image");
  const marker = document.getElementById("pick-marker");
  const value = document.getElementById("sample-hex");
  const status = document.getElementById("copy-status");
  const choices = document.querySelectorAll(".scene-choices button");
  const scenes = [
    ["gallery-neon-drive.jpg", "月下的海岸公路"],
    ["gallery-pastel-cloud.jpg", "晴日的海滨站台"],
    ["hero-banner.jpg", "黄昏时的海湾"]
  ];
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  const points = [[0.13, 0.86], [0.33, 0.12], [0.68, 0.34], [0.78, 0.5], [0.92, 0.67]];
  let ready = false;
  let selected = points[2];

  function colorAt(x, y) {
    // Reverse the centered object-fit: cover crop to sample the visible pixels.
    const scale = Math.max(image.clientWidth / canvas.width, image.clientHeight / canvas.height);
    const px = canvas.width / 2 + (x - 0.5) * image.clientWidth / scale;
    const py = canvas.height / 2 + (y - 0.5) * image.clientHeight / scale;
    const pixel = ctx.getImageData(Math.min(canvas.width - 1, Math.floor(px)), Math.min(canvas.height - 1, Math.floor(py)), 1, 1).data;
    return "#" + [...pixel.slice(0, 3)].map(c => c.toString(16).padStart(2, "0")).join("").toUpperCase();
  }
  function pick(x, y) {
    if (!ready) return;
    selected = [x, y];
    value.value = colorAt(x, y);
    document.getElementById("sample-chip").style.background = value.value;
    marker.style.left = x * 100 + "%";
    marker.style.top = y * 100 + "%";
    marker.hidden = false;
    status.textContent = "";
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
      const buttons = points.map(([x, y]) => {
        const swatch = document.createElement("button");
        swatch.type = "button";
        const color = colorAt(x, y);
        swatch.setAttribute("aria-label", "选取 " + color);
        swatch.style.background = color;
        swatch.onclick = () => pick(x, y);
        return swatch;
      });
      document.getElementById("swatches").replaceChildren(...buttons);
      ready = true;
      pick(...selected);
    } catch (error) {
      if (error.name !== "SecurityError") throw error;
      status.textContent = "请通过本地服务器或 GitHub Pages 打开取色器。";
    }
  }
  image.onclick = event => {
    const rect = image.getBoundingClientRect();
    pick((event.clientX - rect.left) / rect.width, (event.clientY - rect.top) / rect.height);
  };
  choices.forEach((choice, i) => {
    choice.onclick = () => {
      choices.forEach((button, j) => button.setAttribute("aria-pressed", String(i === j)));
      marker.hidden = true;
      selected = points[2];
      ready = false;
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
}
