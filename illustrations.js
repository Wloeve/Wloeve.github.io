// The project artwork is usable without the optional animation bundles.
(() => {
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  if (!("IntersectionObserver" in window)) return;

  function drawTerminal(art, timeline) {
    const logo = art.querySelector(".cli-logo");
    const length = logo.getTotalLength();
    const command = art.querySelector(".cli-command");
    const cursor = art.querySelector(".cli-cursor");
    const text = "w-cli";
    const type = { count: 0 };
    logo.style.strokeDasharray = length;
    timeline.call(() => {
      command.textContent = "";
      cursor.style.transform = "";
    }, 0)
      .add(logo, { strokeDashoffset: [length, 0], duration: 880, ease: "inOutQuad" }, 30)
      .add(type, {
        count: [0, text.length], duration: 530, ease: "linear",
        onUpdate: () => {
          const count = Math.round(type.count);
          if (count === command.textContent.length) return;
          command.textContent = text.slice(0, count);
          cursor.style.transform = "translateX(" + count * 8.5 + "px)";
        }
      }, 520)
      .add(cursor, { opacity: [1, 0, 1, 0, 1], duration: 870, ease: "inOutQuad" }, 1050);
  }

  function transferFiles(art, timeline) {
    const part = selector => art.querySelector(selector);
    timeline.add(part(".file-back"), { y: [0, -22, 0], rotate: [0, 7, 0], duration: 900 }, 0)
      .add(part(".file-front"), { y: [0, -32, 0], rotate: [0, -6, 0], duration: 970 }, 110)
      .add(part(".file-out"), { x: [0, 22, 0], duration: 650 }, 190)
      .add(part(".file-in"), { x: [0, -22, 0], duration: 650 }, 320);
  }

  async function oscilloscope(art, timeline) {
    const [{ default: lottie }, data] = await Promise.all([
      import("./vendor/lottie-light.mjs"),
      fetch("assets/scope.json").then(response => response.json())
    ]);
    const screen = art.querySelector(".scope-screen");
    const wave = lottie.loadAnimation({
      container: screen, renderer: "svg", animationData: data, autoplay: false, loop: false
    });
    // Sync the knob with the harmonic changes. Anime owns the only playback clock.
    const position = { frame: 0 };
    let drawn = -1;
    timeline.add(position, {
      frame: [0, data.op - 1], ease: "linear", duration: (data.op - 1) * 1000 / data.fr,
      onUpdate: () => {
        const frame = Math.round(position.frame);
        if (drawn === frame) return;
        drawn = frame;
        wave.goToAndStop(frame, true);
        if (!screen.classList.contains("ready")) screen.classList.add("ready");
      }
    }, 0);
    const dial = art.querySelector(".scope-dial");
    let angle = 0;
    for (const [from, to, next] of [[0, 20, -60], [20, 45, -145], [45, 73, 65], [73, 105, 0]]) {
      timeline.add(dial, { rotate: [angle, next], duration: (to - from) * 1000 / data.fr, ease: "inOutSine" }, from * 1000 / data.fr);
      angle = next;
    }
  }

  async function build(art) {
    const { createTimeline } = await import("./vendor/anime-timeline.mjs");
    const timeline = createTimeline({ autoplay: false, defaults: { ease: "inOutCubic" } });
    if (art.classList.contains("work-cli")) drawTerminal(art, timeline);
    if (art.classList.contains("work-files")) transferFiles(art, timeline);
    if (art.classList.contains("work-wave")) await oscilloscope(art, timeline);
    // Anime timelines are thenable. Keep the paused timeline out of Promise resolution.
    return { timeline };
  }

  const visible = new Set();
  const animations = new Map();
  const canPlay = art => visible.has(art) && !reduced.matches && !document.hidden;
  async function play(art) {
    if (!canPlay(art)) return;
    if (!animations.has(art)) animations.set(art, build(art).catch(error => {
      console.warn("Project animation unavailable", error);
      return null;
    }));
    const timeline = (await animations.get(art))?.timeline;
    if (!timeline) return;
    if (!canPlay(art)) timeline.complete();
    else if (timeline.paused) timeline.restart();
  }
  const finish = art => animations.get(art)?.then(result => { result?.timeline.complete(); });

  const observer = new IntersectionObserver(entries => {
    for (const { target, intersectionRatio } of entries) {
      if (intersectionRatio >= .45) {
        visible.add(target);
        play(target);
      } else {
        visible.delete(target);
        finish(target);
      }
    }
  }, { threshold: .45 });

  for (const art of document.querySelectorAll(".work-art")) {
    observer.observe(art);
    const link = art.closest("a");
    link.addEventListener("pointerenter", event => {
      if (event.pointerType === "mouse") play(art);
    });
    link.addEventListener("focus", () => {
      if (link.matches(":focus-visible")) play(art);
    });
    art.closest("article").querySelector("details").addEventListener("toggle", event => {
      if (event.target.open) play(art);
    });
  }
  const refresh = () => visible.forEach(art => canPlay(art) ? play(art) : finish(art));
  reduced.addEventListener("change", refresh);
  document.addEventListener("visibilitychange", refresh);
})();
