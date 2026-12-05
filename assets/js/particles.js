/* ==========================================================================
   Ocula Warp Field — the viewport as an Ocula input frame
   - A uniform lattice of samples is pushed through the real boundary-preserving
     Cauchy–Moser density flow (window.OculaMoser) around the gaze (= cursor).
   - Each sample is a round dot; its size and tone deepen with the local
     sampling density (cool grey → Ocula blue → deep blue).
   - A faint warped grid appears only around the gaze, like a lens.
   - Spring dynamics give the field a fluid, lagging flow; idle saccades take over
     when the pointer rests; clicks trigger a saccade ripple.
   ========================================================================== */

(function () {
  const canvas = document.getElementById("gaze-particle-canvas");
  if (!canvas || !window.OculaMoser) return;
  const ctx = canvas.getContext("2d");
  const MOSER = window.OculaMoser;

  const prefersReduced =
    window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  let W = 0;
  let H = 0;
  let dpr = 1;

  // Coarse Moser grid (solved) + fine sample lattice (interpolated)
  let GC = 22;
  let GR = 14;
  let parts = [];
  let vertDepth = new Float32Array(0);
  let grid = null;

  const gaze = {
    x: 0.72, y: 0.34, tx: 0.72, ty: 0.34, vx: 0, vy: 0,
    boost: 0, pinnedUntil: 0, hasPointer: false, lastInputAt: 0
  };

  const ripples = [];
  const arcs = [];
  const idleAnchors = [[0.88, 0.34], [0.1, 0.58], [0.86, 0.7], [0.12, 0.3], [0.9, 0.52], [0.14, 0.76]];
  let idleIdx = 0;
  let nextIdleAt = performance.now() + 4200;

  let intensity = 1;
  let targetIntensity = 1;
  let heroMode = true;
  let fogRect = null;
  const introStart = performance.now();

  // ---- deterministic hash for stable per-sample jitter / phase ----
  function hash(i, j, k) {
    const s = Math.sin(i * 127.1 + j * 311.7 + k * 74.7) * 43758.5453;
    return s - Math.floor(s);
  }

  function build() {
    const spacing = Math.max(20, Math.min(30, Math.sqrt((W * H) / 1900)));
    const nx = Math.max(8, Math.round(W / spacing));
    const ny = Math.max(6, Math.round(H / spacing));
    parts = new Array(nx * ny);
    let k = 0;
    for (let j = 0; j < ny; j++) {
      for (let i = 0; i < nx; i++) {
        const u = (i + 0.5 + (hash(i, j, 1) - 0.5) * 0.24) / nx;
        const v = (j + 0.5 + (hash(i, j, 2) - 0.5) * 0.24) / ny;
        parts[k++] = { u, v, x: u * W, y: v * H, vx: 0, vy: 0, ph: hash(i, j, 3) * 6.2832 };
      }
    }
    GC = Math.max(12, Math.min(26, Math.round(W / 64)));
    GR = Math.max(8, Math.min(16, Math.round(H / 64)));
    vertDepth = new Float32Array((GC + 1) * (GR + 1));
    grid = null;
  }

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth;
    H = window.innerHeight;
    canvas.width = Math.floor(W * dpr);
    canvas.height = Math.floor(H * dpr);
    canvas.style.width = W + "px";
    canvas.style.height = H + "px";
    build();
    measureFog();
  }

  // ---- tone ramp: sampling density → colour / alpha / width ----
  // Pure Ocula blues — cool grey periphery → Ocula blue → deep blue at the fovea (no violet)
  const RAMP = [
    [0.0, [194, 201, 216]],
    [0.32, [146, 168, 222]],
    [0.62, [88, 124, 226]],
    [0.84, [59, 104, 220]],
    [1.0, [42, 80, 184]]
  ];
  const BINS = 14;
  const binColor = [];
  const binWidth = [];
  for (let b = 0; b < BINS; b++) {
    const t = b / (BINS - 1);
    let i = 0;
    while (i < RAMP.length - 2 && t > RAMP[i + 1][0]) i++;
    const f = (t - RAMP[i][0]) / (RAMP[i + 1][0] - RAMP[i][0]);
    const a = RAMP[i][1];
    const c = RAMP[i + 1][1];
    const rgb = [0, 1, 2].map((q) => Math.round(a[q] + (c[q] - a[q]) * f));
    const alpha = 0.2 + 0.66 * Math.pow(t, 1.2);
    binColor.push(`rgba(${rgb[0]},${rgb[1]},${rgb[2]},${alpha.toFixed(3)})`);
    binWidth.push(1.7 + 1.9 * t); // dot diameter (px)
  }
  const binPaths = new Array(BINS);

  function triggerSaccade(nx, ny, isClick) {
    const px = gaze.x;
    const py = gaze.y;
    gaze.tx = Math.max(0.05, Math.min(0.95, nx));
    gaze.ty = Math.max(0.06, Math.min(0.94, ny));
    const dist = Math.hypot((gaze.tx - px) * W, (gaze.ty - py) * H);
    gaze.boost = isClick ? 0.12 : 0.06;
    if (dist > 48) {
      arcs.push({ x1: px, y1: py, x2: gaze.tx, y2: gaze.ty, born: performance.now(), life: isClick ? 1300 : 1000 });
      if (arcs.length > 3) arcs.shift();
    }
    ripples.push({ x: gaze.tx, y: gaze.ty, born: performance.now(), life: isClick ? 1500 : 1100, strong: isClick });
    if (ripples.length > 4) ripples.shift();
  }

  function detectSectionMode() {
    const sections = document.querySelectorAll("[data-particle-mode]");
    const midY = window.innerHeight * 0.42;
    let found = "subtle";
    for (let i = 0; i < sections.length; i++) {
      const r = sections[i].getBoundingClientRect();
      if (r.top <= midY && r.bottom >= midY) {
        found = sections[i].getAttribute("data-particle-mode") || "subtle";
        break;
      }
    }
    heroMode = found === "hero" && window.scrollY < window.innerHeight * 0.9;
    targetIntensity = found === "hero" ? 1 : found === "quiet" ? 0.26 : 0.42;
    measureFog();
  }

  // Soft fog behind the hero masthead so the title always reads cleanly
  function measureFog() {
    const els = [".hero-title", ".hero-authors", ".hero-resource-links"]
      .map((s) => document.querySelector(s))
      .filter(Boolean);
    if (!els.length) { fogRect = null; return; }
    let l = Infinity, t = Infinity, r = -Infinity, b = -Infinity;
    els.forEach((el) => {
      const q = el.getBoundingClientRect();
      if (!q.width) return;
      l = Math.min(l, q.left); t = Math.min(t, q.top);
      r = Math.max(r, q.right); b = Math.max(b, q.bottom);
    });
    fogRect = b > 0 && t < H ? { cx: (l + r) / 2, cy: (t + b) / 2, rx: (r - l) / 2 + 40, ry: (b - t) / 2 + 36 } : null;
  }

  window.addEventListener("pointermove", (e) => {
    const now = performance.now();
    gaze.hasPointer = true;
    gaze.lastInputAt = now;
    if (now < gaze.pinnedUntil) return;
    gaze.tx = Math.max(0.05, Math.min(0.95, e.clientX / Math.max(1, W)));
    gaze.ty = Math.max(0.06, Math.min(0.94, e.clientY / Math.max(1, H)));
  }, { passive: true });

  window.addEventListener("pointerdown", (e) => {
    if (e.target.closest("button, a, input, summary, select, canvas, svg, .site-bar")) return;
    const now = performance.now();
    gaze.hasPointer = true;
    gaze.lastInputAt = now;
    gaze.pinnedUntil = now + 900;
    triggerSaccade(e.clientX / Math.max(1, W), e.clientY / Math.max(1, H), true);
  });

  document.addEventListener("pointerleave", () => { gaze.hasPointer = false; });
  // Scroll/resize are coalesced to one measurement per frame. Resizes are also
  // debounced: mobile toolbars fire a stream of them while scrolling, and each one
  // reallocates the full-screen canvas and rebuilds the lattice.
  let lastScrollAt = 0;
  let modeQueued = false;
  window.addEventListener("scroll", () => {
    lastScrollAt = performance.now();
    if (modeQueued) return;
    modeQueued = true;
    requestAnimationFrame(() => { modeQueued = false; detectSectionMode(); });
  }, { passive: true });
  let resizeTimer = 0;
  window.addEventListener("resize", () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      if (window.innerWidth === W && Math.abs(window.innerHeight - H) < 2 && Math.min(window.devicePixelRatio || 1, 2) === dpr) return;
      resize();
      detectSectionMode();
      if (prefersReduced) frame(performance.now());
    }, 120);
  });

  let rafId = null;
  let paused = false;
  document.addEventListener("visibilitychange", () => {
    paused = document.hidden;
    if (!paused && !rafId && !prefersReduced) rafId = requestAnimationFrame(tick);
  });

  let lastGx = -1, lastGy = -1, lastA = -1;

  function solve(alpha) {
    grid = MOSER.solveMoserGrid(gaze.x, gaze.y, alpha, W / H, GC, GR, 0.125);
    // per-vertex sampling depth (averaged from adjacent cell densities)
    const pts = grid.pts;
    const s = GC + 1;
    const uniformArea = (W * H) / (GC * GR);
    const cell = new Float32Array(GC * GR);
    for (let r = 0; r < GR; r++) {
      for (let c = 0; c < GC; c++) {
        const i00 = (r * s + c) * 2, i10 = i00 + 2, i01 = ((r + 1) * s + c) * 2, i11 = i01 + 2;
        const dx1 = (pts[i11] - pts[i00]) * W, dy1 = (pts[i11 + 1] - pts[i00 + 1]) * H;
        const dx2 = (pts[i10] - pts[i01]) * W, dy2 = (pts[i10 + 1] - pts[i01 + 1]) * H;
        const area = Math.max(8, 0.5 * Math.abs(dx1 * dy2 - dy1 * dx2));
        const rho = uniformArea / area;
        cell[r * GC + c] = Math.max(0, Math.min(1, (Math.log(Math.max(0.45, rho)) + 0.55) / 2.05));
      }
    }
    for (let r = 0; r <= GR; r++) {
      for (let c = 0; c <= GC; c++) {
        let sum = 0, n = 0;
        for (let dr = -1; dr <= 0; dr++) {
          for (let dc = -1; dc <= 0; dc++) {
            const rr = r + dr, cc = c + dc;
            if (rr >= 0 && rr < GR && cc >= 0 && cc < GC) { sum += cell[rr * GC + cc]; n++; }
          }
        }
        vertDepth[r * s + c] = n ? sum / n : 0;
      }
    }
  }

  function frame(now) {
    if (!W || !H) return;
    const t = now * 0.001;

    // --- gaze: idle saccades when the pointer rests, spring pursuit otherwise ---
    if (!prefersReduced) {
      const idleFor = now - gaze.lastInputAt;
      if ((!gaze.hasPointer || idleFor > 6000) && now >= nextIdleAt) {
        idleIdx = (idleIdx + 1) % idleAnchors.length;
        nextIdleAt = now + 4200 + (idleIdx % 3) * 600;
        triggerSaccade(idleAnchors[idleIdx][0], idleAnchors[idleIdx][1], false);
      }
      gaze.vx = (gaze.vx + (gaze.tx - gaze.x) * 0.07) * 0.78;
      gaze.vy = (gaze.vy + (gaze.ty - gaze.y) * 0.07) * 0.78;
      gaze.x += gaze.vx;
      gaze.y += gaze.vy;
      gaze.boost *= 0.955;
      intensity += (targetIntensity - intensity) * 0.06;
    } else {
      intensity = targetIntensity;
    }

    // Intro: the uniform lattice warps into the fovea on first paint
    const ip = prefersReduced ? 1 : Math.min(1, (now - introStart) / 1800);
    const intro = 1 - Math.pow(1 - ip, 3);
    const alpha = (0.5 + Math.sin(t * 0.7) * 0.035 + gaze.boost) * intro;

    if (!grid || Math.abs(gaze.x - lastGx) > 0.0008 || Math.abs(gaze.y - lastGy) > 0.0008 || Math.abs(alpha - lastA) > 0.003) {
      solve(Math.max(0.0021, alpha));
      lastGx = gaze.x; lastGy = gaze.y; lastA = alpha;
    }

    const pts = grid.pts;
    const s = GC + 1;
    const gx = gaze.x * W;
    const gy = gaze.y * H;
    const minDim = Math.min(W, H);

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    ctx.globalAlpha = 1;

    // 1. Soft optical bloom at the fovea
    const bloomR = minDim * (0.34 + gaze.boost * 0.8);
    const bloom = ctx.createRadialGradient(gx, gy, 0, gx, gy, bloomR);
    bloom.addColorStop(0, `rgba(71, 123, 238, ${(0.075 * intensity).toFixed(3)})`);
    bloom.addColorStop(0.45, `rgba(99, 144, 241, ${(0.028 * intensity).toFixed(3)})`);
    bloom.addColorStop(1, "rgba(99, 144, 241, 0)");
    ctx.fillStyle = bloom;
    ctx.fillRect(gx - bloomR, gy - bloomR, bloomR * 2, bloomR * 2);

    // 2. Lens grid: the warped Moser grid, visible only around the gaze
    const lensR = Math.max(170, minDim * 0.3);
    const lens = [[], [], [], []];
    const pushSeg = (ax, ay, bx, by) => {
      const mx = (ax + bx) * 0.5 - gx;
      const my = (ay + by) * 0.5 - gy;
      const w = Math.exp(-(mx * mx + my * my) / (lensR * lensR));
      if (w < 0.08) return;
      lens[Math.min(3, Math.floor(w * 4))].push(ax, ay, bx, by);
    };
    for (let r = 0; r <= GR; r++) {
      for (let c = 0; c < GC; c++) {
        const a = (r * s + c) * 2;
        pushSeg(pts[a] * W, pts[a + 1] * H, pts[a + 2] * W, pts[a + 3] * H);
      }
    }
    for (let c = 0; c <= GC; c++) {
      for (let r = 0; r < GR; r++) {
        const a = (r * s + c) * 2, b = ((r + 1) * s + c) * 2;
        pushSeg(pts[a] * W, pts[a + 1] * H, pts[b] * W, pts[b + 1] * H);
      }
    }
    ctx.lineWidth = 0.75;
    ctx.lineCap = "round";
    for (let q = 0; q < 4; q++) {
      const arr = lens[q];
      if (!arr.length) continue;
      ctx.strokeStyle = `rgba(44, 110, 226, ${((0.03 + q * 0.03) * intensity).toFixed(3)})`;
      ctx.beginPath();
      for (let i = 0; i < arr.length; i += 4) {
        ctx.moveTo(arr[i], arr[i + 1]);
        ctx.lineTo(arr[i + 2], arr[i + 3]);
      }
      ctx.stroke();
    }

    // 3. Samples — fluid springs toward their warped positions, batched by tone
    for (let b = 0; b < BINS; b++) binPaths[b] = [];
    const nowRipples = ripples.length ? ripples : null;
    for (let i = 0; i < parts.length; i++) {
      const p = parts[i];
      const fx = p.u * GC;
      const fy = p.v * GR;
      const c = Math.min(GC - 1, fx | 0);
      const r = Math.min(GR - 1, fy | 0);
      const ax = fx - c;
      const ay = fy - r;
      const i00 = (r * s + c) * 2, i10 = i00 + 2, i01 = ((r + 1) * s + c) * 2, i11 = i01 + 2;
      const w00 = (1 - ax) * (1 - ay), w10 = ax * (1 - ay), w01 = (1 - ax) * ay, w11 = ax * ay;
      let tx = (pts[i00] * w00 + pts[i10] * w10 + pts[i01] * w01 + pts[i11] * w11) * W;
      let ty = (pts[i00 + 1] * w00 + pts[i10 + 1] * w10 + pts[i01 + 1] * w01 + pts[i11 + 1] * w11) * H;
      const v00 = r * s + c;
      let tone = vertDepth[v00] * w00 + vertDepth[v00 + 1] * w10 + vertDepth[v00 + s] * w01 + vertDepth[v00 + s + 1] * w11;

      if (!prefersReduced) {
        tx += Math.cos(t * 0.6 + p.ph) * 0.7;
        ty += Math.sin(t * 0.52 + p.ph * 1.3) * 0.7;
        p.vx = (p.vx + (tx - p.x) * 0.075) * 0.8;
        p.vy = (p.vy + (ty - p.y) * 0.075) * 0.8;
        p.x += p.vx;
        p.y += p.vy;
      } else {
        p.x = tx; p.y = ty;
      }

      if (nowRipples) {
        for (let q = 0; q < nowRipples.length; q++) {
          const rp = nowRipples[q];
          const age = Math.max(0, (now - rp.born) / rp.life);
          if (age >= 1) continue;
          const ringR = age * minDim * (rp.strong ? 0.55 : 0.38);
          const d = Math.hypot(p.x - rp.x * W, p.y - rp.y * H);
          tone += Math.exp(-Math.pow((d - ringR) / 38, 2)) * (1 - age) * (rp.strong ? 0.45 : 0.25);
        }
      }
      tone = Math.max(0, Math.min(1, tone));

      // A round sample dot: size and tone encode the local sampling density
      const bin = Math.min(BINS - 1, Math.round(tone * (BINS - 1)));
      binPaths[bin].push(p.x, p.y);
    }

    ctx.lineCap = "round";
    ctx.globalAlpha = intensity;
    for (let b = 0; b < BINS; b++) {
      const arr = binPaths[b];
      if (!arr.length) continue;
      ctx.strokeStyle = binColor[b];
      ctx.lineWidth = binWidth[b];
      ctx.beginPath();
      for (let i = 0; i < arr.length; i += 2) {
        ctx.moveTo(arr[i], arr[i + 1]);
        ctx.lineTo(arr[i] + 0.01, arr[i + 1]);
      }
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    // 4. Saccade arcs, ripples and the gaze mark (beneath the fog).
    // Ages are clamped at 0: an input event can stamp `born` with a time later than
    // this frame's rAF timestamp, and a negative age would give a negative arc radius.
    for (let i = arcs.length - 1; i >= 0; i--) {
      const a = arcs[i];
      const age = Math.max(0, (now - a.born) / a.life);
      if (age >= 1) { arcs.splice(i, 1); continue; }
      const x1 = a.x1 * W, y1 = a.y1 * H, x2 = a.x2 * W, y2 = a.y2 * H;
      const d = Math.hypot(x2 - x1, y2 - y1);
      if (d < 24) continue;
      const nxs = -(y2 - y1) / d, nys = (x2 - x1) / d;
      const bend = Math.min(d * 0.2, 64) * (nys < 0 ? 1 : -1);
      ctx.save();
      ctx.strokeStyle = `rgba(44, 110, 226, ${(Math.sin((1 - age) * Math.PI * 0.5) * 0.32 * intensity).toFixed(3)})`;
      ctx.lineWidth = 1.2;
      ctx.setLineDash([3, 6]);
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.quadraticCurveTo((x1 + x2) / 2 + nxs * bend, (y1 + y2) / 2 + nys * bend, x2, y2);
      ctx.stroke();
      ctx.restore();
    }
    for (let i = ripples.length - 1; i >= 0; i--) {
      const rp = ripples[i];
      const age = Math.max(0, (now - rp.born) / rp.life);
      if (age >= 1) { ripples.splice(i, 1); continue; }
      const e = 1 - Math.pow(1 - age, 2);
      ctx.strokeStyle = `rgba(44, 110, 226, ${((1 - age) * (rp.strong ? 0.22 : 0.12) * intensity).toFixed(3)})`;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(rp.x * W, rp.y * H, 6 + e * minDim * (rp.strong ? 0.55 : 0.38), 0, Math.PI * 2);
      ctx.stroke();
    }
    if (intensity > 0.4) {
      const ringR = 9 + Math.sin(t * 2) * 0.8 + gaze.boost * 20;
      ctx.strokeStyle = `rgba(44, 110, 226, ${(0.4 * intensity).toFixed(3)})`;
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.arc(gx, gy, ringR, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = `rgba(35, 87, 184, ${(0.75 * intensity).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(gx, gy, 2.1, 0, Math.PI * 2);
      ctx.fill();
    }

    // 5. Fog behind the hero masthead (keeps the title crisp and calm)
    if (heroMode && fogRect) {
      ctx.save();
      ctx.translate(fogRect.cx, fogRect.cy);
      ctx.scale(fogRect.rx, fogRect.ry);
      const fog = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
      fog.addColorStop(0, "rgba(255, 255, 255, 0.8)");
      fog.addColorStop(0.7, "rgba(255, 255, 255, 0.5)");
      fog.addColorStop(1, "rgba(255, 255, 255, 0)");
      ctx.fillStyle = fog;
      ctx.beginPath();
      ctx.arc(0, 0, 1, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

  }

  // When nothing is happening (no pointer input, no saccade in flight, no scroll) the field
  // only breathes by a fraction of a pixel per frame, so it is drawn at ~15 fps: every redraw
  // of this full-screen canvas makes the browser recomposite the whole viewport.
  let lastDrawAt = 0;
  function isCalm(now) {
    return (
      now - introStart > 2200 &&
      now - gaze.lastInputAt > 1200 &&
      now - lastScrollAt > 400 &&
      !ripples.length &&
      !arcs.length &&
      Math.abs(gaze.vx) + Math.abs(gaze.vy) < 0.0003 &&
      Math.abs(targetIntensity - intensity) < 0.01
    );
  }

  function tick(now) {
    rafId = null;
    if (paused) return;
    rafId = requestAnimationFrame(tick);
    const since = now - lastDrawAt;
    // The springs below advance once per drawn frame and are tuned for 60 Hz, so 120 Hz+
    // screens draw every other frame: the same motion, at half the cost.
    if (since < 10) return;
    if (since < 64 && isCalm(now)) return;
    // The canvas is fixed, so a scroll does not move it. Outside the hero (where the fog follows
    // the title up the screen) it is redrawn at ~30 fps while the page scrolls, which leaves the
    // frame to the content: this full-screen, full-resolution redraw is the heaviest paint per frame.
    const scrolling = now - lastScrollAt < 400 && !(heroMode && fogRect);
    if (since < 30 && scrolling) return;
    lastDrawAt = now;
    frame(now);
  }

  resize();
  detectSectionMode();
  if (prefersReduced) {
    frame(performance.now());
  } else {
    rafId = requestAnimationFrame(tick);
  }
})();
