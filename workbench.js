// The desk doubles as a visual index. All the actions reuse the main player's
// controls, article routes, and gallery so navigation doesn't interrupt playback.
function initDesk(move) {
  const root = document.getElementById("desk");
  const buttons = [...root.querySelectorAll("[data-item]")];
  const pages = buttons.map(button => document.getElementById("desk-" + button.dataset.item));
  const number = n => String(n).padStart(2, "0");
  let active = 0;
  function select(index, updateUrl = true) {
    active = (index + buttons.length) % buttons.length;
    buttons.forEach((button, i) => {
      button.setAttribute("aria-pressed", String(i === active));
      pages[i].hidden = i !== active;
    });
    document.getElementById("desk-number").textContent = number(active + 1) + " / " + number(buttons.length);
    if (updateUrl) {
      try { history.replaceState(history.state, "", "#/desk/" + buttons[active].dataset.item); } catch {}
      move(pages[active], { opacity: [.45, 1], transform: ["translateY(7px)", "translateY(0px)"] }, .26);
    }
  }
  buttons.forEach((button, i) => {
    button.setAttribute("aria-controls", pages[i].id);
    button.onclick = () => select(i);
    button.addEventListener("keydown", event => {
      if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
      event.preventDefault();
      const next = { ArrowLeft: i - 1, ArrowRight: i + 1, Home: 0, End: buttons.length - 1 };
      select(next[event.key]);
      buttons[active].focus({ preventScroll: true });
    });
  });
  document.getElementById("desk-prev").onclick = () => select(active - 1);
  document.getElementById("desk-next").onclick = () => select(active + 1);

  const light = document.getElementById("desk-light");
  const scene = document.getElementById("desk-view");
  light.onclick = async () => {
    if (light.getAttribute("aria-busy") === "true") return;
    const night = root.dataset.light !== "night";
    const preload = new Image();
    light.setAttribute("aria-busy", "true");
    preload.src = "assets/responsive/scene-" + (night ? "midnight" : "twilight") + "-800.webp";
    try {
      await preload.decode();
      scene.src = preload.src;
      root.dataset.light = night ? "night" : "dusk";
      light.setAttribute("aria-pressed", String(night));
      light.querySelector("span").textContent = night ? "切换黄昏" : "切换夜景";
      move(scene, { opacity: [.6, 1] }, .4);
    } catch {
      light.querySelector("span").textContent = "重新加载";
    } finally {
      light.removeAttribute("aria-busy");
    }
  };
  return item => {
    const index = buttons.findIndex(button => button.dataset.item === item);
    if (index >= 0) select(index, false);
  };
}

function initMemoryBench() {
  const el = key => document.getElementById("mem-" + key);
  const panel = document.getElementById("lab-panel-memory");
  const inputs = [...panel.querySelectorAll("input,select")];
  const value = key => Number(el(key).value);
  const defaults = inputs.map(input => input.tagName === "SELECT"
    ? [...input.options].find(option => option.defaultSelected).value
    : input.defaultValue);
  const gib = 2 ** 30;
  const size = n => n.toFixed(2) + " GiB";
  const formatTokens = n => (n * 1024).toLocaleString("en-US") + " tokens";
  let summary, fit;
  function calculate() {
    el("status").replaceChildren();
    const tokens = value("context") * 1024;
    el("tokens").textContent = formatTokens(value("context"));
    el("context").setAttribute("aria-valuetext", el("tokens").textContent);
    const invalid = inputs.find(input => !input.validity.valid);
    inputs.forEach(input => input.setAttribute("aria-invalid", String(!input.validity.valid)));
    el("copy").disabled = !!invalid;
    if (invalid) {
      summary = "";
      el("fit").disabled = true;
      el("fit").textContent = "请先修正输入";
      panel.dataset.state = "invalid";
      const field = invalid.closest("label").firstChild.textContent.trim();
      el("balance").textContent = field + "请输入 " + invalid.min + " 到 " + invalid.max + (invalid.step === "any" ? " 之间的数值。" : " 之间的整数。");
      el("compact").textContent = el("balance").textContent;
      ["cap", "total", "weights", "kv", "overhead"].forEach(key => el(key).textContent = "—");
      return;
    }

    // Single sequence, full attention, all layers resident on the same device.
    const weights = value("params") * 1e9 * value("bits") / 8 / gib;
    const kvPerToken = 2 * value("layers") * value("heads") * value("width") * value("kvbits") / 8 / gib;
    const kv = kvPerToken * tokens;
    const reserve = value("reserve");
    const total = weights + kv + reserve;
    const budget = value("budget");
    const balance = budget - total;
    fit = Math.min(Number(el("context").max), Math.floor((budget - weights - reserve) / (kvPerToken * 1024)));
    el("fit").disabled = fit < 1 || fit === value("context");
    el("fit").textContent = fit < 1 ? "预算不足以容纳 1,024 tokens" :
      (fit === value("context") ? "已按预算设置为 " : "按预算设置为 ") + formatTokens(fit);
    el("weights").textContent = size(weights);
    el("kv").textContent = size(kv);
    el("overhead").textContent = size(reserve);
    el("total").textContent = total.toFixed(2);
    el("total").classList.toggle("long-total", total >= 1000);
    el("cap").textContent = "预算 " + budget + " GiB";
    panel.dataset.state = balance < 0 ? "over" : "within";
    el("balance").textContent = (balance < 0 ? "超出预算 " : "预计剩余 ") + size(Math.abs(balance));
    el("compact").textContent = "合计 " + size(total) + " · " + el("balance").textContent;
    const arc = n => 100 * n / Math.max(total, budget) + "%";
    panel.style.setProperty("--weights", arc(weights));
    panel.style.setProperty("--cache", arc(weights + kv));
    panel.style.setProperty("--used", arc(total));
    summary = [
      "Memoria · 单路推理显存估算",
      value("params") + "B × " + value("bits") + " bit，权重 " + size(weights),
      [value("layers") + " 层", value("heads") + " KV 头", "头维度 " + value("width"), value("kvbits") + " bit", tokens + " tokens"].join(" × "),
      "KV 缓存 " + size(kv) + "，预留 " + size(reserve),
      "合计 " + size(total) + "，" + el("cap").textContent + "，" + el("balance").textContent,
      "按标准全注意力和全部驻留显存估算，实际占用取决于模型与推理框架。"
    ].join("\n");
  }
  panel.addEventListener("input", calculate);
  el("fit").onclick = () => {
    el("context").value = fit;
    calculate();
    el("context").focus({ preventScroll: true });
  };
  el("reset").onclick = () => {
    inputs.forEach((input, i) => { input.value = defaults[i]; });
    calculate();
  };
  el("copy").onclick = async () => {
    const text = summary;
    try {
      await navigator.clipboard.writeText(text);
      if (summary === text) el("status").textContent = "已复制估算结果";
    } catch {
      if (summary !== text) return;
      const field = document.createElement("textarea");
      field.value = text;
      field.readOnly = true;
      field.rows = 6;
      field.setAttribute("aria-label", "手动复制估算结果");
      el("status").replaceChildren(field);
      field.focus();
      field.select();
    }
  };
  calculate();
}
