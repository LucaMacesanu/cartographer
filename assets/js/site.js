/* Cartographer project page: reveal-on-scroll, chapter nav, method tabs, charts, BibTeX copy, lightbox. */
(() => {
  "use strict";
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const NS = "http://www.w3.org/2000/svg";
  const el = (tag, attrs = {}, parent) => {
    const e = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
    if (parent) parent.appendChild(e);
    return e;
  };
  const pct = (x) => `${Math.round(x * 100)}%`;

  /* ------------------------------------------------------------ hero: word follows the reel */
  (() => {
    const word = $("#cycle-word"), video = $("#reel"), label = $("#clip-label"), R = window.REEL;
    if (!word) return;
    const WORDS = ["perception", "planning", "acting", "reflecting"];
    const setWord = (w) => {
      if (word.textContent === w) return;
      word.classList.add("swap");
      setTimeout(() => { word.textContent = w; word.classList.remove("swap"); }, 320);
    };
    let synced = false;
    if (video && R) {
      const clipAt = (t) => R.clips.reduce((c, x) => (x.start <= t + 0.05 ? x : c), R.clips[0]);
      let last = null;
      video.addEventListener("timeupdate", () => {
        synced = true;
        const c = clipAt(video.currentTime);
        if (c === last) return;
        last = c;
        setWord(c.word);
        if (label) label.innerHTML = `Training data · <b>${c.task}</b>`;
      });
      // parallax, as on the reference page
      let ticking = false;
      window.addEventListener("scroll", () => {
        if (ticking) return; ticking = true;
        requestAnimationFrame(() => { video.style.transform = `translateY(${window.scrollY * 0.18}px)`; ticking = false; });
      }, { passive: true });
    }
    // No video (blocked autoplay, reduced data): cycle on a timer instead.
    let i = 0;
    setInterval(() => { if (!synced || (video && video.paused)) setWord(WORDS[(i = (i + 1) % WORDS.length)]); }, 2400);
  })();

  /* ------------------------------------------------------------ reveal */
  const io = new IntersectionObserver((es) => es.forEach((e) => {
    if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
  }), { rootMargin: "0px 0px -8% 0px" });
  $$(".rv").forEach((n) => io.observe(n));

  /* ------------------------------------------------------------ chapter nav */
  const links = $$(".chapters a");
  const secs = links.map((a) => $(a.getAttribute("href")));
  const markChapter = () => {
    const y = window.scrollY + 120;
    let on = -1;
    secs.forEach((s, i) => { if (s && s.offsetTop <= y) on = i; });
    links.forEach((a, i) => a.classList.toggle("on", i === on));
  };
  window.addEventListener("scroll", markChapter, { passive: true });
  markChapter();

  /* ------------------------------------------------------------ method tabs */
  const tabs = $$(".loop button");
  const showStage = (stage) => {
    tabs.forEach((b) => b.setAttribute("aria-selected", b.dataset.stage === stage));
    $$(".stage-panel").forEach((p) => (p.hidden = p.dataset.panel !== stage));
  };
  tabs.forEach((b) => b.addEventListener("click", () => showStage(b.dataset.stage)));

  /* ------------------------------------------------------------ tooltip helper */
  const placeTip = (tip, box, x, y, html) => {
    tip.innerHTML = html;
    const r = box.getBoundingClientRect();
    tip.style.left = `${Math.min(Math.max(x - r.left, 90), r.width - 90)}px`;
    tip.style.top = `${y - r.top - 8}px`;
    tip.classList.add("on");
  };

  /* ------------------------------------------------------------ bar charts (Q1, Q2) */
  // Colours follow the paper figures (VICTR palette): pastel fill, darker edge.
  const METHODS = {
    Dynamem:      { label: "DynaMem",      f: "#bcfae3", l: "#e3fcf3", e: "#3f9a78" },
    Bumble:       { label: "BUMBLE",       f: "#acf790", l: "#dcfbd1", e: "#4f9a37" },
    Cartographer: { label: "Cartographer", f: "#ffe89f", l: "#fff4d4", e: "#b8901a", ours: true },
    "pi0.5":      { label: "π0.5",         f: "#ffc5c5", l: "#ffe5e5", e: "#c0504d" },
    SERF:         { label: "SERF",         f: "#b4ecfb", l: "#ddf6fd", e: "#4b93a8" },
    "pi-Atlas":   { label: "π-Atlas",      f: "#ffe89f", l: "#fff4d4", e: "#b8901a", ours: true },
  };
  const LIGHT_NAME = { progress: "progress rate", subtask: "subtask success" };

  const drawBars = (box, view) => {
    const R = window.RESULTS, lvl = R.levels[box.dataset.level];
    const methods = Object.keys(lvl.methods);
    const groups = view === "all" ? ["all"] : Object.keys(R.tasks);
    const svg = $("svg", box), tip = $(".tip", box);
    svg.innerHTML = "";
    const W = 900, H = 330, m = { l: 46, r: 10, t: 14, b: 44 };
    const iw = W - m.l - m.r, ih = H - m.t - m.b;
    const y = (v) => m.t + ih * (1 - v);
    // grid
    const g = el("g", { class: "grid" }, svg);
    [0, .25, .5, .75, 1].forEach((v) => {
      el("line", { x1: m.l, x2: W - m.r, y1: y(v), y2: y(v) }, g);
      el("text", { x: m.l - 8, y: y(v) + 4, "text-anchor": "end", class: "tick" }, g).textContent = pct(v);
    });
    const gw = iw / groups.length, bw = Math.min(64, (gw * .78) / methods.length), pad = (gw - bw * methods.length) / 2;
    groups.forEach((t, gi) => {
      const gx = m.l + gi * gw;
      el("text", { x: gx + gw / 2, y: H - 14, "text-anchor": "middle", class: "grp" }, svg)
        .textContent = t === "all" ? "All three tasks" : R.tasks[t];
      methods.forEach((meth, mi) => {
        const c = METHODS[meth], d = lvl.methods[meth][t], x = gx + pad + mi * bw + 3, w = bw - 6;
        const bar = el("g", { class: "bar", "data-m": meth }, svg);
        if (!d) {
          el("rect", { x, y: y(1), width: w, height: ih, rx: 4, class: "pending" }, bar);
          el("text", { x: x + w / 2, y: y(.5), "text-anchor": "middle", class: "tick" }, bar).textContent = "pending";
          return;
        }
        const light = d[lvl.light];
        el("rect", { x, y: y(light), width: w, height: ih * light, rx: 4, fill: c.l, stroke: c.e, "stroke-width": 1.2, "stroke-dasharray": "3 2" }, bar);
        if (d.success > 0)
          el("rect", { x, y: y(d.success), width: w, height: ih * d.success, rx: 4, fill: c.f, stroke: c.e, "stroke-width": c.ours ? 2.2 : 1.4 }, bar);
        else
          el("line", { x1: x, x2: x + w, y1: y(0), y2: y(0), stroke: c.e, "stroke-width": 2.5 }, bar);
        // success % inside the solid segment (or just above the axis when it is empty); light value above the bar
        const inside = ih * d.success > 22;
        el("text", { x: x + w / 2, y: inside ? y(d.success) + 16 : y(0) - 6, "text-anchor": "middle", class: "val-in" }, bar).textContent = pct(d.success);
        if (light - d.success > .04)
          el("text", { x: x + w / 2, y: y(light) - 6, "text-anchor": "middle", class: "val-light" }, bar).textContent = pct(light);
        const html = `<b>${c.label}</b> · ${t === "all" ? "all tasks" : R.tasks[t]}<br>` +
          `success ${pct(d.success)} (${Math.round(d.success * d.n)}/${d.n})<br>${LIGHT_NAME[lvl.light]} ${pct(light)}`;
        bar.addEventListener("mousemove", (ev) => placeTip(tip, box, ev.clientX, ev.clientY, html));
        bar.addEventListener("mouseleave", () => tip.classList.remove("on"));
      });
    });
    el("line", { x1: m.l, x2: W - m.r, y1: y(0), y2: y(0), stroke: "#9aa3ab" }, svg);
  };

  $$(".chart.bars").forEach((box) => {
    const lvl = window.RESULTS.levels[box.dataset.level];
    const leg = $(".legend", box);
    Object.keys(lvl.methods).forEach((meth) => {
      const c = METHODS[meth];
      const s = document.createElement("span");
      s.innerHTML = `<i style="--f:${c.f};--e:${c.e}"></i>${c.ours ? `<b>${c.label}</b>` : c.label}`;
      s.addEventListener("mouseenter", () => $$(".bar", box).forEach((b) => b.classList.toggle("dim", b.dataset.m !== meth)));
      s.addEventListener("mouseleave", () => $$(".bar", box).forEach((b) => b.classList.remove("dim")));
      leg.appendChild(s);
    });
    const key = document.createElement("span");
    key.innerHTML = `<i style="--f:#fff;--e:#9aa3ab"></i>success&nbsp;&nbsp;<i class="light" style="--l:#f3f4f2;--e:#9aa3ab"></i>${LIGHT_NAME[lvl.light]}`;
    key.style.marginLeft = "8px"; key.style.color = "var(--muted)";
    leg.appendChild(key);
    const btns = $$(".seg button", box);
    btns.forEach((b) => b.addEventListener("click", () => {
      btns.forEach((o) => o.setAttribute("aria-pressed", o === b));
      drawBars(box, b.dataset.view);
    }));
    drawBars(box, "task");
  });

  /* ------------------------------------------------------------ value trace (Reflect) */
  (() => {
    const T = window.TRACES, svg = $("#trace-svg"), box = $("#trace-chart"), tip = $("#trace-tip");
    if (!T || !svg) return;
    const series = [
      { d: T.value, col: "#3a9a4a", name: "pick up the T", end: "success" },
      { d: T.stall, col: "#e07b1c", name: "close the drawer", end: "stall" },
    ];
    const W = 900, H = 300, m = { l: 42, r: 16, t: 14, b: 38 };
    const tmax = Math.ceil(Math.max(...series.map((s) => s.d.t[s.d.t.length - 1])) / 5) * 5;
    const x = (t) => m.l + (W - m.l - m.r) * t / tmax, y = (v) => m.t + (H - m.t - m.b) * (1 - v);
    const g = el("g", { class: "grid" }, svg);
    [0, .25, .5, .75, 1].forEach((v) => {
      el("line", { x1: m.l, x2: W - m.r, y1: y(v), y2: y(v) }, g);
      el("text", { x: m.l - 8, y: y(v) + 4, "text-anchor": "end", class: "tick" }, g).textContent = v.toFixed(2).replace(/0$/, "");
    });
    for (let t = 0; t <= tmax; t += 5)
      el("text", { x: x(t), y: H - 16, "text-anchor": "middle", class: "tick" }, svg).textContent = `${t}s`;
    // stall region: where the stalled trace is past the successful run's end
    const sEnd = T.value.t[T.value.t.length - 1];
    el("rect", { x: x(sEnd), y: y(1), width: x(tmax) - x(sEnd), height: y(0) - y(1), class: "stallband" }, svg);
    const thr = T.ema_threshold;
    el("line", { x1: m.l, x2: W - m.r, y1: y(thr), y2: y(thr), class: "thr" }, svg);
    el("text", { x: W - m.r, y: y(thr) - 6, "text-anchor": "end", class: "tick" }, svg).textContent = `threshold ${thr}`;
    const path = (ts, vs) => ts.map((t, i) => `${i ? "L" : "M"}${x(t).toFixed(1)},${y(vs[i]).toFixed(1)}`).join("");
    series.forEach((s) => {
      el("path", { d: path(s.d.t, s.d.v), class: "raw", stroke: s.col }, svg);
      const p = el("path", { d: path(s.d.t, s.d.ema), class: "line", stroke: s.col }, svg);
      const n = s.d.t.length - 1;
      el("circle", { cx: x(s.d.t[n]), cy: y(s.d.ema[n]), r: 5, fill: s.col }, svg);
      el("text", { x: x(s.d.t[n]) + (s.end === "stall" ? -8 : 8), y: y(s.d.ema[n]) - 10, "text-anchor": s.end === "stall" ? "end" : "start",
        class: "val", fill: s.col }, svg).textContent = s.end;
      // draw-in animation
      const len = p.getTotalLength();
      p.style.strokeDasharray = len; p.style.strokeDashoffset = len;
      s.p = p;
    });
    const tio = new IntersectionObserver((es) => es.forEach((e) => {
      if (!e.isIntersecting) return;
      series.forEach((s) => { s.p.style.transition = "stroke-dashoffset 2.4s ease"; s.p.style.strokeDashoffset = 0; });
      tio.disconnect();
    }), { threshold: .4 });
    tio.observe(svg);
    $("#trace-legend").innerHTML = series.map((s) =>
      `<span><i style="--f:${s.col};--e:${s.col}"></i>${s.name}</span>`).join("") +
      `<span style="color:var(--muted)">thin: raw value · thick: EMA</span>`;
    // hover
    const cur = el("line", { y1: y(1), y2: y(0), class: "cursor" }, svg);
    const dots = series.map((s) => el("circle", { r: 4.5, fill: "#fff", stroke: s.col, "stroke-width": 2, class: "dot" }, svg));
    svg.addEventListener("mousemove", (ev) => {
      const r = svg.getBoundingClientRect(), t = ((ev.clientX - r.left) * W / r.width - m.l) / (W - m.l - m.r) * tmax;
      if (t < 0 || t > tmax) return;
      cur.setAttribute("x1", x(t)); cur.setAttribute("x2", x(t)); cur.style.opacity = .35;
      const rows = series.map((s, i) => {
        const ts = s.d.t;
        if (t > ts[ts.length - 1] + .5) { dots[i].style.opacity = 0; return ""; }
        let k = 0; ts.forEach((tt, j) => { if (Math.abs(tt - t) < Math.abs(ts[k] - t)) k = j; });
        dots[i].setAttribute("cx", x(ts[k])); dots[i].setAttribute("cy", y(s.d.ema[k])); dots[i].style.opacity = 1;
        return `<span style="color:${s.col}">●</span> ${s.name}: value ${s.d.v[k].toFixed(2)}, EMA ${s.d.ema[k].toFixed(2)}`;
      }).filter(Boolean);
      placeTip(tip, box, ev.clientX, ev.clientY, `<b>t = ${t.toFixed(1)} s</b><br>${rows.join("<br>")}`);
    });
    svg.addEventListener("mouseleave", () => { tip.classList.remove("on"); cur.style.opacity = 0; dots.forEach((d) => (d.style.opacity = 0)); });
  })();

  /* ------------------------------------------------------------ BibTeX copy */
  const copyBtn = $("#copy-bib");
  copyBtn?.addEventListener("click", async () => {
    try { await navigator.clipboard.writeText($("#bibtex").textContent); copyBtn.textContent = "Copied ✓"; }
    catch { copyBtn.textContent = "Select and copy"; }
    setTimeout(() => (copyBtn.textContent = "Copy BibTeX"), 1800);
  });

  /* ------------------------------------------------------------ lightbox */
  const lb = $("#lightbox"), lbImg = $("img", lb);
  const open = (src, alt) => { lbImg.src = src; lbImg.alt = alt || ""; lb.classList.add("on"); lb.setAttribute("aria-hidden", "false"); };
  const close = () => { lb.classList.remove("on"); lb.setAttribute("aria-hidden", "true"); };
  $$("figure.zoom img, .stage-panel img").forEach((img) => img.addEventListener("click", () => open(img.src, img.alt)));
  lb.addEventListener("click", close);
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") close(); });
})();
