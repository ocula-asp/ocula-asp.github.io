/* ==========================================================================
   Ocula Interactive Modules Controller (Streamlined "Less is More" Edition)
   - Scroll-morphing masthead -> floating liquid-glass island (--fold + sliding marker)
   - Bidirectional magnetic .rv reveals + spring-cushioned .scroll-scale focus
   - Hero Pure-Blue Optical Eye Emblem (anatomical blink + micro-gaze iris)
   - Living Figure 1 Teaser: Human Eyes (retinal dots + saccade) vs. Ocula
     (panoramic composite + Moser flow + future blue horse + 4 thumbnails)
   - 02 · Gaze Lens: Slide-80 Un-Distorted ROI Resampling Playground
   - 03 · Method: Silent Auto-Cycling Closed-Loop SVG Architecture + 3 Tabs
   - 04 · Demos: Video-Ready Autonomous Gaze Showcase (Dual-Sync & MP4 slot)
   - 05 · Results: Bidirectional Viewport-Triggered Procedural SVG Charts
   - Citation: One-click BibTeX Copy
   ========================================================================== */

(function () {
  // Tells the <head> watchdog that reveals are driven from here (see index.html)
  window.OculaReady = true;
  const DATA = window.OCULA_DATA;
  const MOSER = window.OculaMoser;
  const prefersReduced =
    window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // One-off work (a module's first build, decoding the next images, adding web fonts) waits for
  // a moment when the page is not being scrolled, so it never costs a frame in the middle of one.
  let lastScrollAt = -1e9;
  window.addEventListener("scroll", () => { lastScrollAt = performance.now(); }, { passive: true });
  function whenStill(fn, quiet, maxWait) {
    quiet = quiet || 200;
    const deadline = performance.now() + (maxWait || 2000);
    (function check() {
      const now = performance.now();
      const left = quiet - (now - lastScrollAt);
      if (left <= 0 || now >= deadline) fn();
      else setTimeout(check, Math.max(40, left));
    })();
  }

  // Run `fn` once, when `el` comes within `margin` of the viewport: at the next still moment, or
  // straight away if a scroll carries `el` right up to the viewport first. Keeps below-the-fold
  // modules (image fetches + Moser resampling) off the critical path and out of the scroll.
  function whenNear(el, fn, margin) {
    if (!el || !("IntersectionObserver" in window)) { fn(); return; }
    let done = false;
    const run = () => {
      if (done) return;
      done = true;
      far.disconnect();
      near.disconnect();
      fn();
    };
    const far = new IntersectionObserver((entries) => {
      if (entries.some((en) => en.isIntersecting)) { far.disconnect(); whenStill(run, 160, 2500); }
    }, { rootMargin: margin || "150% 0px 150% 0px" });
    const near = new IntersectionObserver((entries) => {
      if (entries.some((en) => en.isIntersecting)) run();
    }, { rootMargin: "35% 0px 35% 0px" });
    far.observe(el);
    near.observe(el);
  }

  const imgCache = new Map();
  function loadImage(src) {
    if (imgCache.has(src)) return imgCache.get(src);
    const p = new Promise((resolve) => {
      const img = new Image();
      // decode before the first draw, so a scene swap never stalls a frame on a large JPEG
      img.onload = () => (img.decode ? img.decode().catch(() => {}).then(() => resolve(img)) : resolve(img));
      img.onerror = () => resolve(img);
      img.src = src;
    });
    imgCache.set(src, p);
    return p;
  }

  const pixCache = new Map();
  async function getPixels(src, w, h) {
    const key = `${src}|${w}x${h}`;
    if (pixCache.has(key)) return pixCache.get(key);
    const img = await loadImage(src);
    const pix = MOSER.getSourcePixels(img, w, h);
    pixCache.set(key, pix);
    return pix;
  }

  function drawCover(ctx, img, w, h) {
    if (!img || !img.complete || img.naturalWidth === 0) return;
    const ir = img.naturalWidth / img.naturalHeight;
    const cr = w / h;
    let sx = 0, sy = 0, sw = img.naturalWidth, sh = img.naturalHeight;
    if (ir > cr) {
      sw = img.naturalHeight * cr;
      sx = (img.naturalWidth - sw) * 0.5;
    } else {
      sh = img.naturalWidth / cr;
      sy = (img.naturalHeight - sh) * 0.5;
    }
    ctx.drawImage(img, sx, sy, sw, sh, 0, 0, w, h);
  }

  // Canvas font stacks (canvas cannot read CSS variables; mirror the page's SF stack)
  const SANS = '-apple-system, BlinkMacSystemFont, "SF Pro Text", "Inter", "Helvetica Neue", Arial, sans-serif';
  const MONO = '"JetBrains Mono", "SF Mono", ui-monospace, Menlo, monospace';
  const SERIF = '"STIX Two Text", "Times New Roman", Georgia, serif';

  // Frosted caption pill drawn inside a canvas (sizes in CSS px × u)
  function drawSmallOverlayBadge(c, text, x, y, u, shortText) {
    u = u || 1;
    c.save();
    c.font = `500 ${12 * u}px ${SANS}`;
    // keep the pill inside the canvas on narrow screens: fall back to the short form, then end with an ellipsis
    const maxW = c.canvas.width - x * 2 - 20 * u;
    let tw = c.measureText(text).width;
    if (tw > maxW && shortText) {
      text = shortText;
      tw = c.measureText(text).width;
    }
    if (tw > maxW) {
      while (text.length > 1 && c.measureText(`${text}…`).width > maxW) text = text.slice(0, -1);
      text = `${text.trimEnd()}…`;
      tw = c.measureText(text).width;
    }
    const bh = 24 * u;
    c.fillStyle = "rgba(0, 0, 0, 0.5)";
    c.beginPath();
    c.roundRect(x, y, tw + 20 * u, bh, bh / 2);
    c.fill();
    c.fillStyle = "rgba(255, 255, 255, 0.96)";
    c.textBaseline = "middle";
    c.fillText(text, x + 10 * u, y + bh / 2 + 0.5 * u);
    c.restore();
  }

  // Keep a canvas's backing store at device resolution; returns device px per CSS px
  function fitCanvas(cv) {
    if (!cv.dataset.aspect) cv.dataset.aspect = String(cv.width / cv.height);
    const aspect = Number(cv.dataset.aspect);
    const cssW = cv.clientWidth;
    if (!cssW) return cv.width / Math.max(1, cssW || cv.width);
    const dpr = Math.min(2, Math.max(1, window.devicePixelRatio || 1));
    const W = Math.round(cssW * dpr);
    // data-fill canvases take their height from CSS layout instead of a fixed aspect
    const H = cv.hasAttribute("data-fill") && cv.clientHeight
      ? Math.round(cv.clientHeight * dpr)
      : Math.round(W / aspect);
    if (cv.width !== W || cv.height !== H) {
      cv.width = W;
      cv.height = H;
    }
    return cv.width / cssW;
  }

  // Cross-fade a canvas into its next drawing: a snapshot of what it shows now is laid over it
  // and fades out while the canvas underneath is redrawn. Call just before drawing.
  function ghostCanvas(cv, dur) {
    if (prefersReduced || !cv || !cv.width || !cv.offsetParent || !cv.animate) return;
    const g = document.createElement("canvas");
    g.width = cv.width;
    g.height = cv.height;
    g.getContext("2d").drawImage(cv, 0, 0);
    const cs = getComputedStyle(cv);
    g.setAttribute("aria-hidden", "true");
    g.style.cssText =
      `position:absolute;margin:0;opacity:1;pointer-events:none;border-radius:${cs.borderRadius};` +
      `left:${cv.offsetLeft + (parseFloat(cs.borderLeftWidth) || 0)}px;top:${cv.offsetTop + (parseFloat(cs.borderTopWidth) || 0)}px;` +
      `width:${cv.clientWidth}px;height:${cv.clientHeight}px;`;
    cv.after(g);
    g.animate([{ opacity: 1 }, { opacity: 0 }], { duration: dur || 440, easing: "cubic-bezier(0.25, 0.1, 0.25, 1)", fill: "forwards" })
      .onfinish = () => g.remove();
  }

  // Background work: once the page is still, then in an idle gap (Safari has no idle callback)
  const whenIdle = (fn) => whenStill(() => {
    if (window.requestIdleCallback) window.requestIdleCallback(fn, { timeout: 1500 });
    else setTimeout(fn, 60);
  }, 300, 4000);

  /* ------------------------------------------------------------------------
     Web fonts — fetched in the background, added in one go while the page is still
     ------------------------------------------------------------------------
     A stylesheet of @font-face rules re-styles and re-lays out the whole page when it lands, and
     again as each font file arrives. Loaded the usual way, that happened whenever the network
     delivered — on a first visit, often in the middle of the first scroll (a full reflow of this
     page is several frames). Here the files the page's text needs are loaded off to the side
     first; the faces then join the document together at a still moment, so the page reflows
     once, unseen. Apple devices draw the interface in SF, so Inter is never fetched there, and
     Noto Sans Math only loads where no system math font covers its glyphs. */
  const FONT_CSS = "https://fonts.googleapis.com/css2?family=Inter:opsz,wght@14..32,400..700&family=JetBrains+Mono:wght@400;500;600&family=STIX+Two+Text:ital,wght@0,400;0,500;1,400;1,500&family=Noto+Sans+Math&display=swap";
  function announceFonts() {
    requestAnimationFrame(() => window.dispatchEvent(new Event("ocula:fonts")));
  }
  (function loadWebFonts() {
    const viaLink = () => {
      const link = document.createElement("link");
      link.rel = "stylesheet";
      link.href = FONT_CSS;
      link.media = "print";
      link.onload = () => whenStill(() => { link.media = "all"; announceFonts(); }, 220, 12000);
      document.head.appendChild(link);
    };
    if (!window.FontFace || !document.fonts || !document.fonts.add || !window.fetch) { viaLink(); return; }
    const appleUI = /Mac|iPhone|iPad|iPod/.test(navigator.platform || "") || /Macintosh|iPhone|iPad/.test(navigator.userAgent || "");
    fetch(FONT_CSS, { mode: "cors", credentials: "omit" })
      .then((r) => (r.ok ? r.text() : Promise.reject(new Error(String(r.status)))))
      .then((css) => {
        // every character the page can show: its text now, plus the captions and labels it swaps in
        const used = new Set();
        for (const ch of document.body.textContent + JSON.stringify(DATA || {})) used.add(ch.codePointAt(0));
        const covers = (range) => !range || range.split(",").some((part) => {
          const [lo, hi] = part.trim().replace(/^U\+/i, "").split("-").map((h) => parseInt(h, 16));
          for (const cp of used) if (cp >= lo && cp <= (hi || lo)) return true;
          return false;
        });
        const faces = [];
        const loads = [];
        css.replace(/@font-face\s*{([^}]*)}/g, (_, body) => {
          const get = (k) => { const m = body.match(new RegExp(`${k}\\s*:\\s*([^;]+);`)); return m ? m[1].trim() : ""; };
          const family = get("font-family").replace(/^['"]|['"]$/g, "");
          const src = get("src");
          if (!family || !src || (appleUI && family === "Inter")) return "";
          const range = get("unicode-range");
          let face;
          try {
            face = new FontFace(family, src, {
              style: get("font-style") || "normal",
              weight: get("font-weight") || "400",
              unicodeRange: range || "U+0-10FFFF",
              display: "swap"
            });
          } catch (_) { return ""; }
          faces.push(face);
          // math glyphs fall back to Noto only where no system math font has them: leave it lazy
          if (family !== "Noto Sans Math" && covers(range)) loads.push(face.load().catch(() => {}));
          return "";
        });
        if (!faces.length) throw new Error("no faces");
        Promise.all(loads).then(() => whenStill(() => {
          faces.forEach((f) => { try { document.fonts.add(f); } catch (_) {} });
          announceFonts();
        }, 220, 12000));
      })
      .catch(viaLink);
  })();

  // Filled portion of range tracks (Apple-style)
  function setRangeFill(input) {
    if (!input) return;
    const min = Number(input.min || 0);
    const max = Number(input.max || 100);
    const frac = Math.max(0, Math.min(1, (Number(input.value) - min) / Math.max(1e-9, max - min)));
    const field = input.closest(".range-field");
    if (!field) return;
    field.style.setProperty("--fillp", frac.toFixed(4));
    field.querySelectorAll(".range-stop").forEach((st) => {
      st.classList.toggle("is-on", Number(st.dataset.p) <= frac + 1e-4);
    });
  }

  // Liquid Glass lens behind the `.active` item of a segmented track. Its left and right
  // edges move independently (leading edge first), so the lens stretches toward its
  // target and settles; pressing anywhere on the track lifts it slightly.
  function attachSegThumb(container, itemSel) {
    if (!container || container.querySelector(":scope > .seg-thumb")) return null;
    const thumb = document.createElement("span");
    thumb.className = "seg-thumb no-anim";
    thumb.setAttribute("aria-hidden", "true");
    container.prepend(thumb);
    container.classList.add("has-thumb");
    let armed = false;
    let lastL = null;

    function place() {
      // Expose the selection to assistive tech: tabs are "selected", choice buttons "pressed"
      container.querySelectorAll(`:scope > ${itemSel}`).forEach((it) => {
        const attr = it.getAttribute("role") === "tab" ? "aria-selected" : "aria-pressed";
        const on = String(it.classList.contains("active"));
        if (it.getAttribute(attr) !== on) it.setAttribute(attr, on);
      });
      const active = container.querySelector(`${itemSel}.active`);
      if (!active || !active.offsetWidth) {
        thumb.style.opacity = "0";
        return;
      }
      const l = active.offsetLeft;
      const r = container.clientWidth - (l + active.offsetWidth);
      if (armed && lastL !== null && Math.abs(l - lastL) > 0.5) {
        thumb.dataset.dir = l > lastL ? "fwd" : "back";
      }
      lastL = l;
      // first/last option: settle without overshoot so the lens never pokes past the track
      const items = container.querySelectorAll(`:scope > ${itemSel}`);
      thumb.toggleAttribute("data-end", active === items[0] || active === items[items.length - 1]);
      thumb.style.setProperty("--l", `${l}px`);
      thumb.style.setProperty("--r", `${r}px`);
      thumb.style.setProperty("--t", `${active.offsetTop}px`);
      thumb.style.setProperty("--h", `${active.offsetHeight}px`);
      thumb.style.opacity = "1";
      // On narrow screens the track scrolls: keep the active option in view
      if (container.scrollWidth > container.clientWidth + 1) {
        const target = active.offsetLeft - (container.clientWidth - active.offsetWidth) / 2;
        container.scrollTo({ left: Math.max(0, target), behavior: armed && !prefersReduced ? "smooth" : "auto" });
      }
      if (!armed) {
        armed = true;
        requestAnimationFrame(() => requestAnimationFrame(() => thumb.classList.remove("no-anim")));
      }
    }

    const release = () => container.classList.remove("is-pressing");
    container.addEventListener("pointerdown", (e) => {
      if (e.button === 0 && e.target.closest(itemSel)) container.classList.add("is-pressing");
    });
    container.addEventListener("pointerleave", release);
    window.addEventListener("pointerup", release);
    window.addEventListener("pointercancel", release);

    const mo = new MutationObserver((records) => {
      // ignore the lens itself and the track's own press-state class flips
      if (records.some((r) => r.target !== thumb && !(r.type === "attributes" && r.target === container))) place();
    });
    mo.observe(container, { subtree: true, childList: true, attributes: true, attributeFilter: ["class"] });
    if ("ResizeObserver" in window) new ResizeObserver(place).observe(container);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(place);
    window.addEventListener("ocula:fonts", place);
    window.addEventListener("load", () => requestAnimationFrame(place));
    place();
    return place;
  }

  // Write text only when it changes (an unchanged write still re-lays out the line)
  function setText(el, text) {
    if (el && el.textContent !== text) el.textContent = text;
  }

  // Replay a short fade/slide when a block's content swaps
  function pulseSwap(el) {
    if (!el || prefersReduced) return;
    el.classList.remove("swap");
    void el.offsetWidth;
    el.classList.add("swap");
  }

  // Run `mutate`, then ease `el` from the height it had to the height its new content needs,
  // so a swap never jolts the page below it. The block clips while it moves, so taller text is
  // unveiled rather than spilling over what follows; a swap mid-glide starts from where it is.
  const HEIGHT_EASE = "cubic-bezier(0.32, 0.72, 0, 1)";
  // layout height in CSS px (unlike getBoundingClientRect, untouched by a scaling ancestor)
  const layoutHeight = (el) => parseFloat(getComputedStyle(el).height) || el.offsetHeight;
  function morphHeight(el, mutate, dur) {
    if (!el || prefersReduced || !el.animate || !el.offsetParent) { mutate(); return; }
    const h0 = layoutHeight(el);
    if (el._hAnim) {
      const running = el._hAnim;
      el._hAnim = null;
      running.cancel();
    }
    mutate();
    glideHeight(el, h0, layoutHeight(el), dur || 480);
  }
  function glideHeight(el, from, to, dur) {
    if (Math.abs(to - from) < 1) {
      el.style.overflow = "";
      return;
    }
    el.style.overflow = "hidden";
    el.style.overflow = "clip"; // kept only where supported: clips without making a scroll box
    const anim = el.animate([{ height: `${from}px` }, { height: `${to}px` }], { duration: dur, easing: HEIGHT_EASE, fill: "forwards" });
    el._hAnim = anim;
    anim.onfinish = () => {
      if (el._hAnim !== anim) return;
      el._hAnim = null;
      anim.cancel(); // release the held height before this frame paints...
      // ...and if the content changed mid-glide (a late web font, an image), follow it there
      glideHeight(el, to, layoutHeight(el), 280);
    };
  }

  // Per-frame smoothing that feels the same at 60, 120 or 144 Hz: `rate` is the share of the
  // remaining distance covered per 60 Hz frame, rescaled to the frame time actually elapsed.
  function lerpFactor(rate, dtMs) {
    return 1 - Math.pow(1 - rate, Math.min(4, Math.max(0.25, dtMs / (1000 / 60))));
  }

  // The canvas and SVG scenes below repaint at most ~60 times a second: their easing advances once
  // per painted frame and is tuned for 60 Hz, so a 120 Hz+ screen skips every other frame and shows
  // the same motion at half the cost (a 60 Hz frame is 16.7 ms, comfortably above this floor).
  const MIN_FRAME_MS = 10;

  /* ========================================================================
     0. Scroll-Morphing Island Masthead (--fold + Sliding Nav Marker)
     ======================================================================== */
  const bar = document.getElementById("navbar");
  const mainNav = document.getElementById("main-nav");
  const navLinks = mainNav ? Array.from(mainNav.querySelectorAll("a.nav-link")) : [];
  const navSections = navLinks.map((a) => document.querySelector(a.getAttribute("href")));
  const progressBar = document.getElementById("scroll-progress");

  let currentLink = navLinks[0] || null;
  let hoverLink = null;
  let markerLink = null;
  let markerLeft = 0;
  let markerRight = 0;

  function positionMarker(measure) {
    if (!mainNav || !navLinks.length) return;
    const focused = mainNav.querySelector("a:focus-visible");
    const target = focused || hoverLink || currentLink;
    if (!target) return;
    if (target === markerLink && !measure) return;

    const track = mainNav.getBoundingClientRect();
    if (!track.width) return;
    const item = target.getBoundingClientRect();
    const left = (item.left - track.left) / track.width;
    const right = (track.right - item.right) / track.width;
    let direction = left < markerLeft ? "back" : "forward";

    if (target === markerLink) {
      const diff = Math.max(Math.abs(left - markerLeft), Math.abs(right - markerRight));
      if (diff * track.width < 0.25) return;
      direction = "align";
    }
    if (mainNav.dataset.direction !== direction) mainNav.dataset.direction = direction;
    mainNav.style.setProperty("--mark-left", (left * 100).toFixed(4) + "%");
    mainNav.style.setProperty("--mark-right", (right * 100).toFixed(4) + "%");
    if (!markerLink) mainNav.dataset.marker = "";
    markerLink = target;
    markerLeft = left;
    markerRight = right;
  }

  if (mainNav) {
    mainNav.addEventListener("pointerover", (e) => {
      if (e.pointerType === "touch") return;
      const a = e.target.closest("a.nav-link");
      if (a) {
        hoverLink = a;
        positionMarker(false);
      }
    });
    mainNav.addEventListener("pointerleave", () => {
      hoverLink = null;
      positionMarker(false);
    });
    mainNav.addEventListener("focusin", () => positionMarker(false));
    mainNav.addEventListener("focusout", () => positionMarker(false));

    if ("ResizeObserver" in window) {
      const ro = new ResizeObserver(() => positionMarker(true));
      ro.observe(mainNav);
      navLinks.forEach((a) => ro.observe(a));
    }
  }

  // Phones: the section links fold into a menu whose label follows the current section
  const menuBtn = document.getElementById("nav-menu-btn");
  const menuLabel = document.getElementById("nav-menu-label");
  const navSheet = document.getElementById("nav-sheet");
  const sheetLinks = navSheet ? Array.from(navSheet.querySelectorAll("a")) : [];
  let menuOpenY = 0;
  let menuOpen = false;
  let sheetHideTimer = 0;
  sheetLinks.forEach((a, i) => a.style.setProperty("--i", i));

  function setMenu(open) {
    if (!menuBtn || !navSheet || open === menuOpen) return;
    menuOpen = open;
    menuBtn.setAttribute("aria-expanded", String(open));
    clearTimeout(sheetHideTimer);
    if (open) {
      menuOpenY = window.scrollY;
      navSheet.classList.remove("is-closing");
      navSheet.hidden = false;
      return;
    }
    // the sheet folds back toward the capsule before it leaves the page
    if (prefersReduced || !navSheet.offsetParent) {
      navSheet.hidden = true;
      return;
    }
    navSheet.classList.add("is-closing");
    sheetHideTimer = setTimeout(() => {
      navSheet.hidden = true;
      navSheet.classList.remove("is-closing");
    }, 190);
  }

  // The capsule resizes smoothly to the next section name while the new name rises in
  let labelAnims = [];
  let labelPrimed = false;
  function swapMenuLabel(name) {
    if (!labelPrimed || prefersReduced || !menuBtn.offsetParent || !menuBtn.animate) {
      menuLabel.textContent = name;
      return;
    }
    const w0 = menuBtn.getBoundingClientRect().width;
    labelAnims.forEach((a) => a.cancel());
    menuLabel.textContent = name;
    const w1 = menuBtn.getBoundingClientRect().width;
    menuBtn.classList.add("is-swapping");
    const label = menuLabel.animate(
      [{ opacity: 0, transform: "translateY(6px)" }, { opacity: 1, transform: "none" }],
      { duration: 340, easing: "cubic-bezier(0.22, 1, 0.36, 1)" }
    );
    labelAnims = [label];
    if (Math.abs(w1 - w0) > 0.5) {
      labelAnims.push(menuBtn.animate([{ width: `${w0}px` }, { width: `${w1}px` }], { duration: 420, easing: "cubic-bezier(0.32, 0.72, 0, 1)" }));
    }
    const done = labelAnims[labelAnims.length - 1];
    done.onfinish = () => menuBtn.classList.remove("is-swapping");
  }

  if (menuBtn && navSheet) {
    menuBtn.addEventListener("click", () => setMenu(!menuOpen));
    sheetLinks.forEach((a) => a.addEventListener("click", () => setMenu(false)));
    document.addEventListener("pointerdown", (e) => {
      if (menuOpen && !e.target.closest("#nav-sheet, #nav-menu-btn")) setMenu(false);
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && menuOpen) {
        setMenu(false);
        menuBtn.focus();
      }
    });
  }

  let navScheduled = false;
  let lastFold = "";
  function updateNavAndFold() {
    navScheduled = false;
    // every measurement first, then every change: the frame lays the page out once
    const scroll = Math.max(0, window.scrollY);
    const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
    const threshold = (bar ? bar.offsetHeight : 64) + 80;
    let activeIdx = 0;
    let reached = false; // still in the hero / film, before section 01
    navSections.forEach((sec, idx) => {
      if (sec && sec.getBoundingClientRect().top <= threshold) {
        activeIdx = idx;
        reached = true;
      }
    });
    if (scroll > 0 && Math.ceil(scroll) >= maxScroll - 4) {
      activeIdx = navLinks.length - 1;
      reached = true;
    }

    const p = Math.min(1, scroll / 210);
    const fold = (prefersReduced ? Number(scroll > 10) : p * p * (3 - 2 * p)).toFixed(3);
    // past the fold the island no longer changes: leave its styles alone
    if (bar && fold !== lastFold) {
      bar.style.setProperty("--fold", fold);
      lastFold = fold;
    }
    const frac = maxScroll > 0 ? Math.min(1, scroll / maxScroll) : 0;
    if (progressBar) progressBar.style.transform = `scaleX(${frac.toFixed(4)})`;

    if (navLinks[activeIdx] && currentLink !== navLinks[activeIdx]) {
      if (currentLink) currentLink.removeAttribute("aria-current");
      currentLink = navLinks[activeIdx];
      currentLink.setAttribute("aria-current", "location");
    }
    positionMarker(false);

    if (menuBtn && menuLabel && navLinks[activeIdx]) {
      const name = reached ? navLinks[activeIdx].textContent.trim() : "Sections";
      if (menuLabel.textContent !== name) {
        swapMenuLabel(name);
        menuBtn.setAttribute("aria-label", reached ? `Sections, current: ${name}` : "Sections");
      }
      labelPrimed = true;
      sheetLinks.forEach((a, i) => {
        const on = reached && i === activeIdx;
        if (a.hasAttribute("aria-current") !== on) {
          if (on) a.setAttribute("aria-current", "location");
          else a.removeAttribute("aria-current");
        }
      });
    }
    // a page scroll dismisses the open menu (taps inside it are not scrolls)
    if (navSheet && menuOpen && Math.abs(scroll - menuOpenY) > 80) setMenu(false);
  }

  function scheduleNav() {
    if (!navScheduled) {
      navScheduled = true;
      requestAnimationFrame(updateNavAndFold);
    }
  }

  window.addEventListener("scroll", scheduleNav, { passive: true });
  window.addEventListener("resize", () => { positionMarker(true); scheduleNav(); });
  window.addEventListener("load", () => requestAnimationFrame(() => { positionMarker(true); updateNavAndFold(); }));
  updateNavAndFold();

  // Rows that scroll sideways (phones) fade out at whichever edge still has more to show
  (function initEdgeFades() {
    const rows = Array.from(document.querySelectorAll(
      ".scene-selector, .diagram-steps-nav, .method-tab-list, .console-pills-row, .benchmark-tabs, .segmented-control, .budget-pills, .svg-diagram-stage, .svg-chart-wrap"
    ));
    const update = (el) => {
      const ox = getComputedStyle(el).overflowX;
      const max = el.scrollWidth - el.clientWidth;
      const on = (ox === "auto" || ox === "scroll") && max > 1;
      el.classList.toggle("edge-fade", on);
      el.classList.toggle("fade-l", on && el.scrollLeft > 1);
      el.classList.toggle("fade-r", on && el.scrollLeft < max - 1);
    };
    rows.forEach((el) => {
      let queued = false;
      const queue = () => {
        if (queued) return;
        queued = true;
        requestAnimationFrame(() => {
          queued = false;
          update(el);
        });
      };
      el.addEventListener("scroll", queue, { passive: true });
      if ("ResizeObserver" in window) new ResizeObserver(queue).observe(el);
      new MutationObserver(queue).observe(el, { childList: true }); // charts redraw their svg
      update(el);
    });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => rows.forEach(update));
    window.addEventListener("ocula:fonts", () => rows.forEach(update));
  })();

  /* ========================================================================
     0B. Bidirectional Magnetic Scroll Reveals, Hysteresis Count-Up & Spring Focus
     ======================================================================== */
  const rvEls = Array.from(document.querySelectorAll(".rv"));
  const rvHeroEls = rvEls.filter((el) => el.classList.contains("rv-hero"));
  const rvBodyEls = rvEls.filter((el) => !el.classList.contains("rv-hero"));

  if (prefersReduced) {
    rvEls.forEach((el) => el.classList.add("in"));
  } else {
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        rvHeroEls.forEach((el) => el.classList.add("in"));
      });
    });

    let rvScheduled = false;
    function updateMagneticReveals() {
      rvScheduled = false;
      const vh = window.innerHeight || 900;
      const docH = document.documentElement.scrollHeight;
      const atBottom = window.scrollY + vh >= docH - 28;
      const HYSTERESIS = 140;

      // measure every element before changing any (a class flip between reads would force a restyle)
      const rects = rvBodyEls.map((el) => el.getBoundingClientRect());
      for (let i = 0; i < rvBodyEls.length; i++) {
        const el = rvBodyEls[i];
        const rect = rects[i];
        const inView =
          (rect.top < vh * 0.92 && rect.bottom > vh * 0.06) ||
          (atBottom && rect.top < vh);

        if (inView) {
          if (!el.classList.contains("in")) el.classList.add("in");
        } else if (rect.top > vh + HYSTERESIS) {
          if (el.classList.contains("in")) el.classList.remove("in");
          if (el.dataset.rvFrom !== "bottom") el.dataset.rvFrom = "bottom";
        } else if (rect.bottom < -HYSTERESIS) {
          if (el.classList.contains("in")) el.classList.remove("in");
          if (el.dataset.rvFrom !== "top") el.dataset.rvFrom = "top";
        }
      }
    }

    // rAF-batched, with a timer fallback so reveals can never stall if frames are throttled
    let rvFallback = null;
    function scheduleReveals() {
      if (!rvScheduled) {
        rvScheduled = true;
        requestAnimationFrame(() => { if (rvScheduled) updateMagneticReveals(); });
      }
      clearTimeout(rvFallback);
      rvFallback = setTimeout(() => { if (rvScheduled) updateMagneticReveals(); }, 160);
    }

    window.addEventListener("scroll", scheduleReveals, { passive: true });
    window.addEventListener("resize", scheduleReveals);
    window.addEventListener("load", scheduleReveals);
    updateMagneticReveals();
  }

  const countEls = Array.from(document.querySelectorAll(".count-up"));
  const kpiGrid = document.querySelector(".kpi-grid");
  if (countEls.length && kpiGrid && !prefersReduced) {
    let kpiArmed = true;
    let kpiFirstRun = true;

    function runKpiCount() {
      const startRatio = kpiFirstRun ? 0.48 : 0.76;
      const dur = kpiFirstRun ? 760 : 520;
      kpiFirstRun = false;
      countEls.forEach((el) => {
        const target = parseFloat(el.dataset.target);
        const dec = parseInt(el.dataset.decimals || "0", 10);
        const startVal = target * startRatio;
        const t0 = performance.now();
        function step(now) {
          const p = Math.min(1, (now - t0) / dur);
          const e = 1 - Math.pow(1 - p, 3);
          el.textContent = (startVal + (target - startVal) * e).toFixed(dec);
          if (p < 1) requestAnimationFrame(step);
          else el.textContent = target.toFixed(dec);
        }
        requestAnimationFrame(step);
      });
    }

    function checkKpiHysteresis() {
      const vh = window.innerHeight || 900;
      const r = kpiGrid.getBoundingClientRect();
      if (kpiArmed && r.top < vh * 0.85 && r.bottom > vh * 0.15) {
        kpiArmed = false;
        runKpiCount();
      } else if (!kpiArmed && (r.top > vh + 140 || r.bottom < -140)) {
        kpiArmed = true;
      }
    }

    let kpiQueued = false;
    window.addEventListener("scroll", () => {
      if (kpiQueued) return;
      kpiQueued = true;
      requestAnimationFrame(() => { kpiQueued = false; checkKpiHysteresis(); });
    }, { passive: true });
    checkKpiHysteresis();
  }

  // Bidirectional Spring-Cushioned Magnetic Focus for Showcase Stages
  const scaleEls = Array.from(document.querySelectorAll(".scroll-scale"));
  const scaleStates = scaleEls.map((el) => ({
    el,
    sc: 1,
    ty: 0,
    op: 1,
    initialized: false
  }));
  let scaleRafId = null;
  let scaleLastT = 0;

  function computeStageTarget(rect, vh) {
    const fromBottom = Math.max(0, Math.min(1, (vh - rect.top) / (vh * 0.44)));
    const fromTop = Math.max(0, Math.min(1, rect.bottom / (vh * 0.40)));
    const vis = Math.min(fromBottom, fromTop);
    if (vis >= 0.998) return { sc: 1, ty: 0, op: 1 };
    const e = 1 - Math.pow(1 - vis, 2.35);
    const dir = fromBottom <= fromTop ? 1 : -1;
    return {
      sc: 0.955 + 0.045 * e,
      ty: dir * (1 - e) * (dir > 0 ? 22 : 18),
      op: 0.72 + 0.28 * e
    };
  }

  function stepScrollScales(ts) {
    scaleRafId = null;
    if (prefersReduced) {
      scaleStates.forEach((s) => {
        s.el.style.transform = "none";
        s.el.style.opacity = "1";
      });
      return;
    }

    const vh = window.innerHeight || 900;
    let needsMore = false;
    // a fresh glide starts with one nominal frame; later frames use the real frame time
    const now = typeof ts === "number" ? ts : performance.now();
    const lerp = lerpFactor(0.17, scaleLastT ? now - scaleLastT : 1000 / 60);
    scaleLastT = now;

    const rects = scaleStates.map((s) => s.el.getBoundingClientRect());
    for (let i = 0; i < scaleStates.length; i++) {
      const s = scaleStates[i];
      const tgt = computeStageTarget(rects[i], vh);

      if (!s.initialized) {
        s.sc = tgt.sc;
        s.ty = tgt.ty;
        s.op = tgt.op;
        s.initialized = true;
      } else {
        s.sc += (tgt.sc - s.sc) * lerp;
        s.ty += (tgt.ty - s.ty) * lerp;
        s.op += (tgt.op - s.op) * lerp;
      }

      if (
        Math.abs(tgt.sc - s.sc) > 0.0004 ||
        Math.abs(tgt.ty - s.ty) > 0.08 ||
        Math.abs(tgt.op - s.op) > 0.002
      ) {
        needsMore = true;
      } else {
        s.sc = tgt.sc;
        s.ty = tgt.ty;
        s.op = tgt.op;
      }

      const settled = s.sc >= 0.9992 && Math.abs(s.ty) <= 0.12 && s.op >= 0.996;
      const tf = settled ? "none" : `translate3d(0, ${s.ty.toFixed(2)}px, 0) scale(${s.sc.toFixed(4)})`;
      const op = settled ? "1" : s.op.toFixed(3);
      if (tf !== s.tf) { s.el.style.transform = tf; s.tf = tf; }
      if (op !== s.opS) { s.el.style.opacity = op; s.opS = op; }
    }

    if (needsMore) scaleRafId = requestAnimationFrame(stepScrollScales);
    else scaleLastT = 0;
  }

  function scheduleScalePaint() {
    if (!scaleRafId) scaleRafId = requestAnimationFrame(stepScrollScales);
  }

  window.addEventListener("scroll", scheduleScalePaint, { passive: true });
  window.addEventListener("resize", scheduleScalePaint);
  stepScrollScales();

  /* ========================================================================
     0C. HERO PURE-BLUE OPTICAL EYE EMBLEM — Anatomical Blink + Micro-Gaze
     ======================================================================== */
  (function initHeroEyeEmblem() {
    const badge = document.getElementById("hero-eye-logo");
    const clipPath = document.getElementById("hero-eye-clip-path");
    const fillPath = document.getElementById("hero-eye-fill");
    const upperPath = document.getElementById("hero-eye-upper");
    const lowerPath = document.getElementById("hero-eye-lower");
    const irisGroup = document.getElementById("hero-eye-iris");
    const gridGroup = document.getElementById("hero-eye-grid");
    if (!badge || !clipPath || !fillPath || !upperPath || !lowerPath || !irisGroup) return;
    if (prefersReduced) return;

    let visible = true;
    let blinkStart = -1;
    let blinkDur = 340;
    let nextBlinkAt = performance.now() + 1450;
    let curOpen = 1;
    let gx = 0, gy = 0, tx = 0, ty = 0;
    let lastPointerAt = 0;

    if ("IntersectionObserver" in window) {
      const io = new IntersectionObserver((entries) => {
        visible = entries[0].isIntersecting;
      }, { threshold: 0.05 });
      io.observe(badge);
    }

    function applyAperture(open) {
      const o = Math.max(0, Math.min(1, open));
      const yTopCtrl = 23.0 - 16.5 * o;
      const yTopApex = 22.6 - 19.1 * o;
      const yBotCtrl = 23.0 + 10.5 * o;
      const yBotApex = 22.6 + 13.9 * o;

      const dUpper = `M 4 20 C 12 ${yTopCtrl.toFixed(2)} 21.5 ${yTopApex.toFixed(2)} 32 ${yTopApex.toFixed(2)} C 42.5 ${yTopApex.toFixed(2)} 52 ${yTopCtrl.toFixed(2)} 60 20`;
      const dLower = `M 4 20 C 12 ${yBotCtrl.toFixed(2)} 21.5 ${yBotApex.toFixed(2)} 32 ${yBotApex.toFixed(2)} C 42.5 ${yBotApex.toFixed(2)} 52 ${yBotCtrl.toFixed(2)} 60 20`;
      const dFull = `${dUpper} C 52 ${yBotCtrl.toFixed(2)} 42.5 ${yBotApex.toFixed(2)} 32 ${yBotApex.toFixed(2)} C 21.5 ${yBotApex.toFixed(2)} 12 ${yBotCtrl.toFixed(2)} 4 20 Z`;

      upperPath.setAttribute("d", dUpper);
      lowerPath.setAttribute("d", dLower);
      lowerPath.setAttribute("opacity", (0.88 * Math.pow(o, 0.7)).toFixed(3));
      clipPath.setAttribute("d", dFull);
      fillPath.setAttribute("d", dFull);
    }

    function triggerBlink(now, dur) {
      blinkStart = now;
      blinkDur = dur || 340;
      nextBlinkAt = now + 4400 + Math.random() * 2400;
    }

    badge.addEventListener("click", () => triggerBlink(performance.now(), 320));
    badge.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        triggerBlink(performance.now(), 320);
      }
    });

    window.addEventListener("pointermove", (e) => {
      if (!visible) return;
      const r = badge.getBoundingClientRect();
      const cx = r.left + r.width * 0.5;
      const cy = r.top + r.height * 0.5;
      const dx = (e.clientX - cx) / Math.max(260, window.innerWidth * 0.42);
      const dy = (e.clientY - cy) / Math.max(200, window.innerHeight * 0.42);
      const mag = Math.hypot(dx, dy);
      const s = mag > 1 ? 1 / mag : 1;
      tx = dx * s * 4.4;
      ty = dy * s * 2.1;
      lastPointerAt = performance.now();
    }, { passive: true });

    let lastEyeAt = 0;
    function tickEye(now) {
      requestAnimationFrame(tickEye);
      if (!visible || document.hidden || now - lastEyeAt < MIN_FRAME_MS) return;
      lastEyeAt = now;

      if (now - lastPointerAt > 3200) {
        const phase = now * 0.00055;
        tx = Math.sin(phase) * 2.4;
        ty = Math.cos(phase * 0.8) * 0.7;
      }

      gx += (tx - gx) * 0.12;
      gy += (ty - gy) * 0.12;
      irisGroup.setAttribute("transform", `translate(${gx.toFixed(2)}, ${gy.toFixed(2)})`);
      if (gridGroup) {
        gridGroup.setAttribute("transform", `translate(${(gx * 0.35).toFixed(2)}, ${(gy * 0.35).toFixed(2)})`);
      }

      if (blinkStart < 0 && now >= nextBlinkAt) triggerBlink(now, 350);

      let targetOpen = 1;
      if (blinkStart >= 0) {
        const elapsed = now - blinkStart;
        if (elapsed >= blinkDur) {
          blinkStart = -1;
          targetOpen = 1;
        } else {
          const p = elapsed / blinkDur;
          if (p < 0.38) {
            const c = p / 0.38;
            targetOpen = 1 - (c * c * (3 - 2 * c));
          } else if (p < 0.48) {
            targetOpen = 0;
          } else {
            const o = (p - 0.48) / 0.52;
            targetOpen = 1 - Math.pow(1 - o, 2.4);
          }
        }
      }

      if (Math.abs(targetOpen - curOpen) > 0.002) {
        curOpen = targetOpen;
        applyAperture(curOpen);
      } else if (targetOpen === 1 && curOpen !== 1) {
        curOpen = 1;
        applyAperture(1);
      }
    }

    requestAnimationFrame(tickEye);
  })();

  /* ========================================================================
     1. LIVING FIGURE 1 TEASER — Human Eyes vs. Ocula (Zero redundant chrome)
     ======================================================================== */
  (function initLivingTeaser() {
    const humanCanvas = document.getElementById("teaser-human-canvas");
    const panoCanvas = document.getElementById("teaser-pano-canvas");
    const teaserRoot = document.getElementById("hero-teaser");
    if (!humanCanvas || !panoCanvas || !DATA.teaser) return;

    const hCtx = humanCanvas.getContext("2d");
    const pCtx = panoCanvas.getContext("2d");
    const T = DATA.teaser;

    const nodeBtns = document.querySelectorAll("#teaser-timeline .teaser-node");
    const thumbBtns = document.querySelectorAll("#teaser-thumbs .teaser-thumb");
    const thumbCanvases = [0, 1, 2, 3].map((i) => document.getElementById(`teaser-thumb-${i}`));

    let humanImg = null;
    let panoImg = null;
    let futureImg = null;
    let stepImgs = [];
    let visible = true;

    // Interactive state
    let activeStep = 2; // Opens on rich live horse `t` then smoothly cycles t-2 -> t-1 -> t -> t+1
    let manualHoverStep = -1;
    let stepTimer = 0;
    let curPanoGaze = T.steps[2].panoGaze.slice();

    // Subtle pointer interaction on Human Eyes saccade destination
    let curSaccade = T.humanSaccade.slice();
    let tgtSaccade = T.humanSaccade.slice();

    if (teaserRoot && "IntersectionObserver" in window) {
      const io = new IntersectionObserver((entries) => {
        visible = entries[0].isIntersecting;
      }, { threshold: 0.05 });
      io.observe(teaserRoot);
    }

    // Precompute concentric log-polar retinal sampling ring offsets (exact Figure 1 look!)
    const retinalPts = [];
    const ringRadii = [22, 34, 48, 66, 88, 115, 148, 188, 236, 294, 362, 442, 534];
    const ringCounts = [14, 18, 22, 24, 26, 26, 26, 26, 24, 24, 22, 20, 18];
    for (let ri = 0; ri < ringRadii.length; ri++) {
      const r = ringRadii[ri];
      const cnt = ringCounts[ri];
      const offset = (ri % 2) * (Math.PI / cnt);
      for (let k = 0; k < cnt; k++) {
        const ang = (k / cnt) * Math.PI * 2 + offset;
        retinalPts.push({
          dx: Math.cos(ang) * r,
          dy: Math.sin(ang) * r,
          ringNorm: ri / (ringRadii.length - 1),
          phase: ri * 0.7 + k * 0.37
        });
      }
    }

    function drawBullseye(ctx, x, y, r, isDashed, alpha) {
      ctx.save();
      ctx.globalAlpha = alpha === undefined ? 1 : alpha;
      ctx.shadowColor = "rgba(16, 32, 62, 0.30)";
      ctx.shadowBlur = 10;

      ctx.fillStyle = isDashed ? "rgba(255, 255, 255, 0.90)" : "#FFFFFF";
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();

      ctx.shadowBlur = 0;
      ctx.strokeStyle = "#2C6EE2";
      ctx.lineWidth = r * 0.20;
      if (isDashed) ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.arc(x, y, r * 0.74, 0, Math.PI * 2);
      ctx.stroke();

      ctx.setLineDash([]);
      ctx.fillStyle = "#2C6EE2";
      ctx.beginPath();
      ctx.arc(x, y, r * 0.34, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#FFFFFF";
      ctx.beginPath();
      ctx.arc(x, y, r * 0.12, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    function drawArrowhead(ctx, x, y, ang, size, color) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(ang);
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(-size, -size * 0.56);
      ctx.lineTo(-size * 0.78, 0);
      ctx.lineTo(-size, size * 0.56);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    /* Most of Figure 1 never moves (the photos, the ~300 retinal dots, the curves, the reticles and
       the shadowed labels), yet both canvases are redrawn every frame while they are on screen. So
       the still parts are drawn once into offscreen layers, again only when what they show changes,
       and each frame stacks those layers around the few marks that animate: the pulse and landing
       ring on the left, the breathing future frame and marching dashes on the right. The stack keeps
       the original paint order, so the figure looks exactly as it did when everything was redrawn.
       And since nothing else moves, once a canvas has been painted whole, each later frame repaints
       only the rectangle those marks move in. */
    function makeLayer() {
      const c = document.createElement("canvas");
      return { c, ctx: c.getContext("2d"), key: "" };
    }
    // true when the layer has to be redrawn for `key`: it is then sized and cleared
    function staleLayer(L, w, h, key) {
      if (L.key === key) return false;
      L.key = key;
      if (L.c.width !== w || L.c.height !== h) {
        L.c.width = w;
        L.c.height = h;
      } else {
        L.ctx.clearRect(0, 0, w, h);
      }
      return true;
    }
    // Copy a layer onto the canvas: all of it, or only the rectangle R (whole pixels: nothing is resampled)
    function blit(ctx, L, R) {
      if (R) ctx.drawImage(L.c, R.x, R.y, R.w, R.h, R.x, R.y, R.w, R.h);
      else ctx.drawImage(L.c, 0, 0);
    }
    // Whole-pixel rectangle around the points (x, y, x, y, ...), grown by pad and kept on the canvas
    function rectAround(w, h, pad, ...xy) {
      let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
      for (let i = 0; i < xy.length; i += 2) {
        x0 = Math.min(x0, xy[i]); x1 = Math.max(x1, xy[i]);
        y0 = Math.min(y0, xy[i + 1]); y1 = Math.max(y1, xy[i + 1]);
      }
      x0 = Math.max(0, Math.floor(x0 - pad)); y0 = Math.max(0, Math.floor(y0 - pad));
      x1 = Math.min(w, Math.ceil(x1 + pad)); y1 = Math.min(h, Math.ceil(y1 + pad));
      return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
    }
    const humanUnder = makeLayer();   // photo, retinal dots, saccade curve
    const humanOver = makeLayer();    // gaze reticle and the two labels
    const panoUnder = makeLayer();    // photo
    const futureSprite = makeLayer(); // the t+1 cut-out, scaled once (each frame only fades it)
    const panoGrid = makeLayer();     // Moser grid, foveal cells, solid t-1 -> t curve, gaze at rest
    const panoOver = makeLayer();     // arrowhead and trajectory reticles

    // the labels are set in the STIX web font: draw them again once it is in
    let fontEpoch = 0;
    const fontsChanged = () => { fontEpoch++; };
    window.addEventListener("ocula:fonts", fontsChanged);
    if (document.fonts && document.fonts.addEventListener) document.fonts.addEventListener("loadingdone", fontsChanged);

    // the layers each canvas was last painted whole from ("": paint it whole next frame)
    let humanShown = "";
    let panoShown = "";
    // a canvas whose pixels were dropped (a GPU reset) is painted whole again
    [humanCanvas, panoCanvas].forEach((cv) => cv.addEventListener("contextrestored", () => { humanShown = panoShown = ""; }));

    function drawHumanEyes(now) {
      const w = humanCanvas.width;
      const h = humanCanvas.height;
      const gx = T.humanGaze[0] * w;
      const gy = T.humanGaze[1] * h;
      const sx = curSaccade[0] * w;
      const sy = curSaccade[1] * h;
      const t = now * 0.001;
      // control point of the sweeping saccade curve (gaze -> saccade target)
      const cx = (gx + sx) * 0.5 + (sy - gy) * 0.26;
      const cy = (gy + sy) * 0.5 - (sx - gx) * 0.24;
      const key = `${w}x${h}:${sx},${sy}`;

      if (staleLayer(humanUnder, w, h, key)) {
        const c = humanUnder.ctx;
        drawCover(c, humanImg, w, h);

        // Concentric retinal sampling dots (dense near gaze, sparse in blurred periphery)
        c.lineWidth = 1.25;
        for (let i = 0; i < retinalPts.length; i++) {
          const pt = retinalPts[i];
          const px = gx + pt.dx;
          const py = gy + pt.dy;
          if (px < 10 || px > w - 10 || py < 10 || py > h - 10) continue;
          c.fillStyle = `rgba(255, 255, 255, ${(0.76 - pt.ringNorm * 0.24).toFixed(3)})`;
          c.strokeStyle = `rgba(35, 87, 184, ${(0.72 - pt.ringNorm * 0.22).toFixed(3)})`;
          c.beginPath();
          c.arc(px, py, 2.0 + pt.ringNorm * 2.1, 0, Math.PI * 2);
          c.fill();
          c.stroke();
        }

        // Sweeping curved saccade arrow (gaze -> saccade target)
        c.save();
        c.lineCap = "round";
        c.strokeStyle = "rgba(255, 255, 255, 0.90)";
        c.lineWidth = 8.5;
        c.beginPath();
        c.moveTo(gx, gy);
        c.quadraticCurveTo(cx, cy, sx, sy);
        c.stroke();
        c.strokeStyle = "#3A7AE6";
        c.lineWidth = 4.2;
        c.beginPath();
        c.moveTo(gx, gy);
        c.quadraticCurveTo(cx, cy, sx, sy);
        c.stroke();
        c.restore();
      }

      if (staleLayer(humanOver, w, h, `${key}:${fontEpoch}`)) {
        const c = humanOver.ctx;
        drawBullseye(c, gx, gy, 17, false, 1);

        // Clean editorial labels matching Figure 1 (`gaze`, `saccade`)
        c.save();
        c.font = `italic 500 34px ${SERIF}`;
        c.shadowColor = "rgba(15, 23, 38, 0.5)";
        c.shadowBlur = 14;
        c.fillStyle = "#FFFFFF";
        c.textAlign = "right";
        c.fillText("gaze", gx - 26, gy - 14);
        c.textAlign = "left";
        c.fillText("saccade", cx + 12, cy - 8);
        c.restore();
      }

      // Only the pulse (it runs along the curve, inside the hull of g, c, s) and the landing ring
      // (radius under 27 px around s) move, so after a whole paint just their rectangle is repainted.
      const shown = `${humanUnder.key}|${humanOver.key}`;
      const R = shown === humanShown ? rectAround(w, h, 30, gx, gy, cx, cy, sx, sy) : null;
      humanShown = shown;
      if (R) hCtx.clearRect(R.x, R.y, R.w, R.h); else hCtx.clearRect(0, 0, w, h);
      blit(hCtx, humanUnder, R);

      // Gliding luminous pulse flowing FROM previous fixation (sx, sy) UP TO current sharp gaze (gx, gy)
      const rawU = (t * 0.42) % 1;
      const pulseU = rawU * rawU * (3 - 2 * rawU);
      const u1 = 1 - pulseU;
      const bx = u1 * u1 * sx + 2 * u1 * pulseU * cx + pulseU * pulseU * gx;
      const by = u1 * u1 * sy + 2 * u1 * pulseU * cy + pulseU * pulseU * gy;
      hCtx.fillStyle = "rgba(255, 255, 255, 0.95)";
      hCtx.beginPath();
      hCtx.arc(bx, by, 4.2, 0, Math.PI * 2);
      hCtx.fill();

      // Target translucent saccade landing ring (breathing) + its inner dot
      hCtx.fillStyle = "rgba(183, 214, 255, 0.36)";
      hCtx.strokeStyle = "rgba(255, 255, 255, 0.90)";
      hCtx.lineWidth = 2.6;
      hCtx.beginPath();
      hCtx.arc(sx, sy, 23 + Math.sin(t * 2.4) * 1.4, 0, Math.PI * 2);
      hCtx.fill();
      hCtx.stroke();

      hCtx.fillStyle = "#4E8AED";
      hCtx.beginPath();
      hCtx.arc(sx, sy, 10.5, 0, Math.PI * 2);
      hCtx.fill();

      blit(hCtx, humanOver, R);
    }

    // Figure 1's trajectory over the panorama, in canvas px: t-1 -> t (solid), t -> t+1 (dashed)
    function panoPath(w, h) {
      const S = T.steps;
      const p1x = S[1].panoGaze[0] * w, p1y = S[1].panoGaze[1] * h;
      const p2x = S[2].panoGaze[0] * w, p2y = S[2].panoGaze[1] * h;
      const p3x = S[3].panoGaze[0] * w, p3y = S[3].panoGaze[1] * h;
      return {
        p1x, p1y, p2x, p2y, p3x, p3y,
        c12x: (p1x + p2x) * 0.5 + 36, c12y: (p1y + p2y) * 0.5 - 38,
        c23x: (p2x + p3x) * 0.5 + 6, c23y: (p2y + p3y) * 0.5 + 48
      };
    }

    // Moser grid around the current gaze, its foveal cells, and the solid t-1 -> t curve
    function drawPanoGrid(c, w, h, curIdx, P) {
      // Real curved Cauchy-Moser grid centered smoothly around active gaze!
      const COLS = 14, ROWS = 5;
      const grid = MOSER.solveMoserGrid(curPanoGaze[0], curPanoGaze[1], 0.43, w / h, COLS, ROWS);
      const { pts } = grid;
      const stride = COLS + 1;

      // Subtle full-frame Moser grid lines
      c.save();
      c.lineWidth = 1.1;
      c.strokeStyle = "rgba(255, 255, 255, 0.42)";
      c.beginPath();
      for (let r = 0; r <= ROWS; r++) {
        for (let col = 0; col <= COLS; col++) {
          const k = (r * stride + col) * 2;
          const x = pts[k] * w, y = pts[k + 1] * h;
          if (col === 0) c.moveTo(x, y); else c.lineTo(x, y);
        }
      }
      for (let col = 0; col <= COLS; col++) {
        for (let r = 0; r <= ROWS; r++) {
          const k = (r * stride + col) * 2;
          const x = pts[k] * w, y = pts[k + 1] * h;
          if (r === 0) c.moveTo(x, y); else c.lineTo(x, y);
        }
      }
      c.stroke();
      c.restore();

      // Paper-faithful translucent foveal cross around the active gaze
      const isFutureStep = curIdx === 3;
      MOSER.drawFoveaCells(c, grid, w, h, curPanoGaze[0], curPanoGaze[1], {
        fill: isFutureStep ? 0.3 : 0.42,
        stroke: 0.9,
        lineWidth: 2,
        dash: isFutureStep ? [7, 5] : null
      });

      // Multi-step trajectory arcs faithful to Figure 1: solid t-1 -> t here, dashed t -> t+1 per frame
      c.save();
      c.lineCap = "round";
      c.strokeStyle = "rgba(255, 255, 255, 0.88)";
      c.lineWidth = 7.5;
      c.beginPath();
      c.moveTo(P.p1x, P.p1y);
      c.quadraticCurveTo(P.c12x, P.c12y, P.p2x, P.p2y);
      c.stroke();
      c.strokeStyle = "#3A7AE6";
      c.lineWidth = 3.8;
      c.beginPath();
      c.moveTo(P.p1x, P.p1y);
      c.quadraticCurveTo(P.c12x, P.c12y, P.p2x, P.p2y);
      c.stroke();
      c.restore();
    }

    // Arrowhead of the predicted curve, and reticles on the trajectory points (active step pops crisply!)
    function drawPanoMarks(c, w, h, curIdx, P) {
      drawArrowhead(c, P.p3x - 18, P.p3y + 3, Math.atan2(P.p3y - P.c23y, P.p3x - P.c23x), 14, "#2C6EE2");
      if (curIdx === 0) {
        drawBullseye(c, T.steps[0].panoGaze[0] * w, T.steps[0].panoGaze[1] * h, 18, false, 1);
      }
      drawBullseye(c, P.p1x, P.p1y, curIdx === 1 ? 21 : 16, false, curIdx === 1 ? 1 : 0.84);
      drawBullseye(c, P.p2x, P.p2y, curIdx === 2 ? 22 : 17, false, curIdx === 2 ? 1 : 0.88);
      drawBullseye(c, P.p3x, P.p3y, curIdx === 3 ? 22 : 17, true, curIdx === 3 ? 1 : 0.82);
    }

    function drawOculaPano(now) {
      const w = panoCanvas.width;
      const h = panoCanvas.height;
      const t = now * 0.001;
      const curIdx = manualHoverStep >= 0 ? manualHoverStep : activeStep;
      const P = panoPath(w, h);
      const size = `${w}x${h}`;
      // While the gaze travels the grid bends every frame, so it is drawn directly; once the gaze
      // has arrived (tickTeaser snaps it onto its target) the settled grid is drawn once and reused.
      const tgt = T.steps[curIdx].panoGaze;
      const settled = curPanoGaze[0] === tgt[0] && curPanoGaze[1] === tgt[1];

      if (staleLayer(panoUnder, w, h, size)) drawCover(panoUnder.ctx, panoImg, w, h);
      if (settled && staleLayer(panoGrid, w, h, `${size}:${curIdx}`)) drawPanoGrid(panoGrid.ctx, w, h, curIdx, P);
      if (staleLayer(panoOver, w, h, `${size}:${curIdx}`)) drawPanoMarks(panoOver.ctx, w, h, curIdx, P);

      // Translucent luminous blue future horse at t+1 (breathes gently, brightens on step 3!), scaled
      // once into a sprite that sits on the pixel grid, so placing it never resamples
      let F = null;
      if (futureImg && futureImg.complete && futureImg.naturalWidth > 0) {
        const fw = w * 0.20;
        const fh = fw * (futureImg.naturalHeight / futureImg.naturalWidth);
        const fx = w * 0.658;
        const fy = h * 0.252;
        F = { x: Math.floor(fx), y: Math.floor(fy) };
        F.w = Math.ceil(fx + fw) - F.x;
        F.h = Math.ceil(fy + fh) - F.y;
        if (staleLayer(futureSprite, F.w, F.h, size)) futureSprite.ctx.drawImage(futureImg, fx - F.x, fy - F.y, fw, fh);
      }

      // With the gaze at rest only the future frame and the dashed curve change, so after a whole
      // paint just their rectangle is repainted.
      const shown = settled ? `${panoUnder.key}|${panoGrid.key}|${panoOver.key}|${futureSprite.key}` : "";
      const R = shown && shown === panoShown
        ? rectAround(w, h, 8, P.p2x, P.p2y, P.c23x, P.c23y, P.p3x - 16, P.p3y + 4, ...(F ? [F.x, F.y, F.x + F.w, F.y + F.h] : []))
        : null;
      panoShown = shown;
      if (R) pCtx.clearRect(R.x, R.y, R.w, R.h); else pCtx.clearRect(0, 0, w, h);
      blit(pCtx, panoUnder, R);

      if (F) {
        pCtx.save();
        pCtx.globalAlpha = (curIdx === 3 ? 0.92 : 0.72) + Math.sin(t * 2.1) * 0.05;
        pCtx.drawImage(futureSprite.c, F.x, F.y);
        pCtx.restore();
      }

      if (settled) blit(pCtx, panoGrid, R);
      else drawPanoGrid(pCtx, w, h, curIdx, P);

      // Animated marching dashed curve: t -> t+1 predicted gaze
      pCtx.save();
      pCtx.lineCap = "round";
      pCtx.setLineDash([12, 10]);
      pCtx.lineDashOffset = -t * 28;
      pCtx.strokeStyle = "rgba(255, 255, 255, 0.80)";
      pCtx.lineWidth = 6.5;
      pCtx.beginPath();
      pCtx.moveTo(P.p2x, P.p2y);
      pCtx.quadraticCurveTo(P.c23x, P.c23y, P.p3x - 16, P.p3y + 4);
      pCtx.stroke();
      pCtx.strokeStyle = "#2C6EE2";
      pCtx.lineWidth = 3.5;
      pCtx.beginPath();
      pCtx.moveTo(P.p2x, P.p2y);
      pCtx.quadraticCurveTo(P.c23x, P.c23y, P.p3x - 16, P.p3y + 4);
      pCtx.stroke();
      pCtx.restore();

      blit(pCtx, panoOver, R);
    }

    function renderThumbnails() {
      T.steps.forEach((st, idx) => {
        const cv = thumbCanvases[idx];
        const im = stepImgs[idx];
        if (!cv || !im) return;
        const c = cv.getContext("2d");
        const w = cv.width, h = cv.height;
        const grid = MOSER.solveMoserGrid(st.thumbGaze[0], st.thumbGaze[1], 0.43, w / h, 8, 5);

        drawCover(c, im, w, h);

        // Step t+1 predicted gaze gets Figure 1's iconic cool translucent blue veil!
        if (st.isFuture) {
          c.fillStyle = "rgba(221, 236, 255, 0.56)";
          c.fillRect(0, 0, w, h);
        }

        const { pts, cols, rows } = grid;
        const stride = cols + 1;
        c.save();
        c.lineWidth = 1.0;
        c.strokeStyle = st.isFuture ? "rgba(44, 110, 226, 0.46)" : "rgba(255, 255, 255, 0.52)";
        if (st.isFuture) c.setLineDash([4, 3]);
        c.beginPath();
        for (let r = 0; r <= rows; r++) {
          for (let col = 0; col <= cols; col++) {
            const k = (r * stride + col) * 2;
            const x = pts[k] * w, y = pts[k + 1] * h;
            if (col === 0) c.moveTo(x, y); else c.lineTo(x, y);
          }
        }
        for (let col = 0; col <= cols; col++) {
          for (let r = 0; r <= rows; r++) {
            const k = (r * stride + col) * 2;
            const x = pts[k] * w, y = pts[k + 1] * h;
            if (r === 0) c.moveTo(x, y); else c.lineTo(x, y);
          }
        }
        c.stroke();
        c.restore();

        // Paper-style foveal cross on each observation thumbnail
        const gx = st.thumbGaze[0] * w;
        const gy = st.thumbGaze[1] * h;
        MOSER.drawFoveaCells(c, grid, w, h, st.thumbGaze[0], st.thumbGaze[1], {
          fill: st.isFuture ? 0.3 : 0.46,
          stroke: 0.9,
          lineWidth: 1.3,
          dash: st.isFuture ? [4, 3] : null
        });

        drawBullseye(c, gx, gy, 13, st.isFuture, 1);
      });
    }

    function setActiveVisual(idx) {
      [nodeBtns, thumbBtns].forEach((list) => list.forEach((b, i) => {
        b.classList.toggle("active", i === idx);
        if (b.getAttribute("aria-pressed") !== String(i === idx)) b.setAttribute("aria-pressed", String(i === idx));
      }));
    }

    function bindStepControls(list) {
      list.forEach((el) => {
        const idx = Number(el.dataset.tstep);
        el.addEventListener("click", () => {
          activeStep = idx;
          stepTimer = 0;
          setActiveVisual(idx);
        });
        el.addEventListener("pointerenter", () => {
          manualHoverStep = idx;
          setActiveVisual(idx);
        });
        el.addEventListener("pointerleave", () => {
          manualHoverStep = -1;
          setActiveVisual(activeStep);
        });
      });
    }
    bindStepControls(nodeBtns);
    bindStepControls(thumbBtns);


    setActiveVisual(activeStep);

    Promise.all([
      loadImage(T.humanImg),
      loadImage(T.panoImg),
      loadImage(T.futureHorseImg),
      ...T.steps.map((s) => loadImage(s.img))
    ]).then((res) => {
      humanImg = res[0];
      panoImg = res[1];
      futureImg = res[2];
      stepImgs = res.slice(3);
      renderThumbnails();
      drawHumanEyes(performance.now());
      drawOculaPano(performance.now());
      if (teaserRoot) requestAnimationFrame(() => teaserRoot.classList.add("is-ready"));
    });

    let lastTs = performance.now();
    function tickTeaser(now) {
      requestAnimationFrame(tickTeaser);
      if (now - lastTs < MIN_FRAME_MS) return;
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;
      if (!visible || !humanImg || !panoImg || document.hidden) return;

      if (!prefersReduced && manualHoverStep < 0) {
        stepTimer += dt;
        if (stepTimer > 2.55) {
          stepTimer = 0;
          activeStep = (activeStep + 1) % T.steps.length;
          setActiveVisual(activeStep);
        }
      }

      const curIdx = manualHoverStep >= 0 ? manualHoverStep : activeStep;
      const tgtG = T.steps[curIdx].panoGaze;
      curPanoGaze[0] += (tgtG[0] - curPanoGaze[0]) * 0.14;
      curPanoGaze[1] += (tgtG[1] - curPanoGaze[1]) * 0.14;
      // a seventh of a pixel short of its target the gaze has arrived: snap onto it, so the
      // settled grid can be drawn once and reused (see drawOculaPano)
      if (Math.abs(tgtG[0] - curPanoGaze[0]) < 1e-4 && Math.abs(tgtG[1] - curPanoGaze[1]) < 1e-4) {
        curPanoGaze[0] = tgtG[0];
        curPanoGaze[1] = tgtG[1];
      }

      curSaccade[0] += (tgtSaccade[0] - curSaccade[0]) * 0.14;
      curSaccade[1] += (tgtSaccade[1] - curSaccade[1]) * 0.14;

      drawHumanEyes(now);
      drawOculaPano(now);
    }
    requestAnimationFrame(tickTeaser);
  })();

  /* ========================================================================
     2. SECTION 02: INTERACTIVE GAZE LENS (Un-Distorted Slide-80 ROI Crops)
     ======================================================================== */
  (function initPlayground() {
    const srcCanvas = document.getElementById("pg-source-canvas");
    const warpCanvas = document.getElementById("pg-warped-canvas");
    const uniCanvas = document.getElementById("pg-uniform-canvas");
    if (!srcCanvas || !warpCanvas || !uniCanvas) return;

    const srcCtx = srcCanvas.getContext("2d");
    const warpCtx = warpCanvas.getContext("2d");
    const uniCtx = uniCanvas.getContext("2d");

    const alphaSlider = document.getElementById("alpha-slider");
    const alphaVal = document.getElementById("alpha-value");
    const coordPill = document.getElementById("pg-coord-pill");
    const densityPill = document.getElementById("pg-density-pill");
    const roiAlphaBadge = document.getElementById("pg-roi-alpha");
    const roiDensBadge = document.getElementById("pg-roi-density");
    const scenePills = document.querySelectorAll("#pg-scene-pills .pill-btn");
    const presetChips = document.querySelectorAll(".alpha-presets .mini-chip");

    const COLS = 10, ROWS = 6, ENC_W = 160, ENC_H = 96;
    let sceneKey = "horse";
    let alpha = 0.43;
    let curGaze = DATA.playgroundScenes.horse.defaultGaze.slice();
    let tgtGaze = curGaze.slice();
    let curImg = null;
    let curPix = null;
    let userTouchedPg = false;

    // The pill answers at once, but the picture, its gaze and its read-outs switch together once the
    // next scene has decoded (the gaze never travels over the old photo); then the frames cross-fade.
    // A slow network dims the stage after a beat so the wait reads as loading, not as a stuck click.
    const pgShellEl = document.getElementById("playground-shell");
    let sceneToken = 0;
    async function setScene(key) {
      const token = ++sceneToken;
      const sc = DATA.playgroundScenes[key];
      scenePills.forEach((b) => b.classList.toggle("active", b.dataset.scene === key));
      const slow = setTimeout(() => { if (token === sceneToken && pgShellEl) pgShellEl.classList.add("is-loading"); }, 160);
      const img = await loadImage(sc.img);
      const pix = await getPixels(sc.img, 480, 288);
      clearTimeout(slow);
      if (token !== sceneToken) return; // a newer scene was chosen while this one loaded
      if (curImg) [srcCanvas, warpCanvas, uniCanvas].forEach((cv) => ghostCanvas(cv));
      if (pgShellEl) pgShellEl.classList.remove("is-loading");
      sceneKey = key;
      curImg = img;
      curPix = pix;
      tgtGaze = sc.defaultGaze.slice();
      drawAll();
      if (pgShellEl && !pgShellEl.classList.contains("is-ready")) {
        pgShellEl.classList.add("is-ready");
        // the other scenes are small; fetch them while idle so later switches are instant
        whenIdle(() => Object.values(DATA.playgroundScenes).forEach((s) => loadImage(s.img)));
      }
    }

    let srcUnit = fitCanvas(srcCanvas);
    if ("ResizeObserver" in window) {
      new ResizeObserver(() => {
        srcUnit = fitCanvas(srcCanvas);
        drawAll();
      }).observe(srcCanvas);
    }

    function drawAll() {
      if (!curImg || !curPix) return;
      const aspect = srcCanvas.width / srcCanvas.height;
      const grid = MOSER.solveMoserGrid(curGaze[0], curGaze[1], alpha, aspect, COLS, ROWS);
      const roiBox = MOSER.makeRoiBox(curGaze[0], curGaze[1], 0.32, 0.32);

      MOSER.drawSourceOverlay(srcCtx, curImg, srcCanvas.width, srcCanvas.height, grid, curGaze[0], curGaze[1], {
        showGrid: true,
        roiBox,
        unit: srcUnit,
        foveaFill: 0.2
      });

      MOSER.drawFoveatedResampledRegion(
        warpCtx, curPix, warpCanvas.width, warpCanvas.height, grid, ENC_W, ENC_H, roiBox
      );
      MOSER.drawUniformResampledRegion(
        uniCtx, curImg, uniCanvas.width, uniCanvas.height, ENC_W, ENC_H, roiBox
      );

      const mult = grid.peakLinear.toFixed(2);
      setText(coordPill, `(${curGaze[0].toFixed(2)}, ${curGaze[1].toFixed(2)})`);
      setText(densityPill, `${mult}× linear density`);
      setText(roiAlphaBadge, `α ${alpha.toFixed(2)}`);
      setText(roiDensBadge, `${mult}× linear density`);
    }

    function updateFromPointer(e) {
      const rect = srcCanvas.getBoundingClientRect();
      tgtGaze = [
        Math.max(0.05, Math.min(0.95, (e.clientX - rect.left) / rect.width)),
        Math.max(0.06, Math.min(0.94, (e.clientY - rect.top) / rect.height))
      ];
    }

    srcCanvas.addEventListener("pointermove", updateFromPointer);
    srcCanvas.addEventListener("pointerdown", updateFromPointer);
    scenePills.forEach((b) => {
      b.addEventListener("click", () => {
        userTouchedPg = true;
        if (!b.classList.contains("active")) setScene(b.dataset.scene);
      });
      // hovering or focusing a pill starts its download ahead of the click
      const warm = () => loadImage(DATA.playgroundScenes[b.dataset.scene].img);
      b.addEventListener("pointerenter", warm);
      b.addEventListener("focus", warm);
    });

    function setAlpha(val) {
      alpha = Number(val);
      if (alphaSlider.value !== String(alpha)) alphaSlider.value = String(alpha);
      setText(alphaVal, alpha.toFixed(2));
      setRangeFill(alphaSlider);
      presetChips.forEach((c) => {
        const on = Math.abs(Number(c.dataset.alpha) - alpha) < 0.015;
        c.classList.toggle("active", on);
        if (c.getAttribute("aria-pressed") !== String(on)) c.setAttribute("aria-pressed", String(on));
      });
    }
    setRangeFill(alphaSlider);

    alphaSlider.addEventListener("input", () => { userTouchedPg = true; setAlpha(alphaSlider.value); drawAll(); });
    presetChips.forEach((c) => c.addEventListener("click", () => { userTouchedPg = true; setAlpha(c.dataset.alpha); drawAll(); }));

    // Welcome foveation morph on first discovery (advanced by tickPg)
    let morph = null;
    const pgShell = document.getElementById("playground-shell");
    srcCanvas.addEventListener("pointerdown", () => { userTouchedPg = true; });
    srcCanvas.addEventListener("pointermove", () => { userTouchedPg = true; });
    alphaSlider.addEventListener("input", () => { userTouchedPg = true; });

    if (pgShell && !prefersReduced && "IntersectionObserver" in window) {
      const pgIO = new IntersectionObserver((entries) => {
        if (entries[0].isIntersecting) {
          pgIO.disconnect();
          if (userTouchedPg) return;
          curGaze = [0.50, 0.50];
          tgtGaze = DATA.playgroundScenes[sceneKey].defaultGaze.slice();
          morph = { t0: performance.now(), dur: 1050 };
        }
      }, { threshold: 0.25 });
      pgIO.observe(pgShell);
    }

    // The welcome morph and the gaze glide share this one loop, so a frame draws once
    let lastPgAt = 0;
    function tickPg(now) {
      requestAnimationFrame(tickPg);
      if (now - lastPgAt < MIN_FRAME_MS) return;
      lastPgAt = now;
      let dirty = false;
      if (morph) {
        if (userTouchedPg) morph = null;
        else {
          if (!curPix) morph.t0 = now; // the morph starts with the first frame it can draw
          const p = Math.max(0, Math.min(1, (now - morph.t0) / morph.dur));
          setAlpha((0.43 * (1 - Math.pow(1 - p, 3))).toFixed(2));
          if (p >= 1) { morph = null; setAlpha(0.43); }
          dirty = true;
        }
      }
      const dx = tgtGaze[0] - curGaze[0];
      const dy = tgtGaze[1] - curGaze[1];
      if (Math.abs(dx) > 0.0005 || Math.abs(dy) > 0.0005) {
        curGaze[0] += dx * 0.22;
        curGaze[1] += dy * 0.22;
        dirty = true;
      }
      if (dirty) drawAll();
    }

    attachSegThumb(document.getElementById("pg-scene-pills"), ".pill-btn");
    whenNear(document.getElementById("playground"), () => setScene("horse"));
    requestAnimationFrame(tickPg);
  })();

  /* ========================================================================
     3. SECTION 03: METHOD — Silent Auto-Cycling SVG Pipeline + 3 Tabs
     ======================================================================== */
  (function initMethodSection() {
    const svg = document.getElementById("pipeline-svg");
    const stepTabs = document.querySelectorAll("#loop-step-tabs .loop-pill");
    const captionBar = document.getElementById("loop-step-caption");
    const diagramCard = document.getElementById("loop-diagram-card");

    if (svg) {
      const NS = "http://www.w3.org/2000/svg";
      const nodes = Array.from(svg.querySelectorAll(".pipe-node"));
      const edges = Array.from(svg.querySelectorAll(".pipe-edge"));
      const cometLayer = document.getElementById("pipe-comets");
      const deckLayer = document.getElementById("pipe-deck");
      const progLayer = document.getElementById("pipe-progress");
      const vtLayer = document.getElementById("pipe-vt");
      const memLayer = document.getElementById("pipe-mem");
      const imgA = document.getElementById("pipe-img-a");
      const imgB = document.getElementById("pipe-img-b");
      const cellsPath = document.getElementById("pipe-warp-cells");
      const linesPath = document.getElementById("pipe-warp-lines");
      const gazeMark = document.getElementById("pipe-gaze");
      const gazePulse = gazeMark.querySelector(".pipe-gaze-pulse");
      const wNode = document.getElementById("pipe-w");
      const wRipple = document.getElementById("pipe-w-ripple");
      const gNext = document.getElementById("pipe-gnext");
      const merger = document.getElementById("pipe-merger");
      const block8 = document.getElementById("pipe-block8");
      const block14 = document.getElementById("pipe-block14");
      const qs = Array.from(svg.querySelectorAll(".pipe-q"));

      // ---- One clip = a stream of frame pairs (real Demos clips + their gaze trajectories).
      // The first two pairs are narrated act by act (01 → 02 → 03, twice, so the loop visibly closes);
      // in act 04 the rest of the clip streams through, then the frozen LLM answers from 𝒱_T.
      const CLIPS = ["horse", "butterfly", "table_tennis"];
      // The diagram shows each frame at most ~300 x 224 device px, so it draws the 400 x 300 copies in
      // seq/sm/ rather than the full Demos frames, and only once the section is near the viewport.
      const thumbOf = (src) => src.replace("/img/seq/", "/img/seq/sm/");
      const ACT = 3.5;                     // seconds per narrated act
      const BURST = 0.8;                   // seconds per remaining pair in act 04
      const REUSE = 7.8;
      const SEGS = [[0, 0], [1, 0], [2, 0], [0, 1], [1, 1], [2, 1], [3, 2]]; // [act, pair]
      const segStart = (i) => i * ACT;
      const totalT = () => 6 * ACT + REUSE;
      const BOX = { x: 294, y: 84.5, w: 148, h: 111 };
      const COLS = 8, ROWS = 8;            // 64 patches
      const ALPHA = 0.43;
      const BLUE = "#2c6ee2";
      const MINT = "#2d765e";
      const CARD = { w: 100, h: 75 };
      // Deck anchors: −1 = consumed by 𝒲, 0 = current pair I_t, 1 = next pair I_{t+1} (dashed), 2 = hidden
      const DECK = [
        { x: 80, y: 104, s: 0.9, o: 0 },
        { x: 44, y: 100, s: 1, o: 1 },
        { x: 62, y: 76, s: 1, o: 0.82 },
        { x: 80, y: 52, s: 1, o: 0 }
      ];
      const VT = { x: 812, y: 98, w: 42, h: 9, gap: 13 };
      const VT_TONES = ["#abc8fa", "#90b7f7", "#74a2f2", "#5a91ed", "#407ee6"];
      const MEM = { x: 524, y: 317, w: 9, h: 26, gap: 13 };

      const ease = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
      const easeOut = (x) => 1 - Math.pow(1 - x, 3);
      const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
      const win = (t, a, b) => clamp01((t - a) / (b - a));
      const lerp = (a, b, m) => a + (b - a) * m;
      const hash = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
      const mk = (tag, attrs, parent) => {
        const e = document.createElementNS(NS, tag);
        for (const k in attrs) e.setAttribute(k, attrs[k]);
        if (parent) parent.appendChild(e);
        return e;
      };

      let clipIdx = 0;
      let pairs = [];
      let cards = [];
      let framesOn = false; // the SVG draws its frames only once the section comes near (fetched ahead at idle)
      let dots = [];
      let T = 0;
      let lastNow = 0;
      let act = -1;
      let inView = false;
      let rafId = null;

      // ---- Light pulses along wires (glow + core)
      const comets = {};
      function comet(id) {
        if (comets[id]) return comets[id];
        const src = document.getElementById(id);
        if (!src || typeof src.getTotalLength !== "function" || !cometLayer) return null;
        const len = src.getTotalLength();
        const make = (cls) => mk("path", { d: src.getAttribute("d"), class: cls }, cometLayer);
        const glow = make("pipe-comet-glow");
        const core = make("pipe-comet");
        const dash = Math.min(30, len * 0.55);
        [glow, core].forEach((p) => (p.style.strokeDasharray = `${dash} ${len + dash}`));
        comets[id] = { glow, core, len, dash };
        return comets[id];
      }
      function drawComets(list) {
        const live = new Set();
        if (!prefersReduced) {
          list.forEach(([id, col, m]) => {
            if (!(m > 0 && m < 1)) return;
            const c = comet(id);
            if (!c) return;
            const off = -(-c.dash + ease(m) * (c.len + c.dash));
            const fade = Math.min(1, Math.min(m, 1 - m) * 6 + 0.2);
            [c.glow, c.core].forEach((p) => {
              p.style.strokeDashoffset = off.toFixed(2);
              p.style.stroke = col;
            });
            c.core.style.opacity = fade.toFixed(3);
            c.glow.style.opacity = (fade * 0.55).toFixed(3);
            live.add(id);
          });
        }
        Object.keys(comets).forEach((id) => {
          if (live.has(id)) return;
          comets[id].core.style.opacity = "0";
          comets[id].glow.style.opacity = "0";
        });
      }

      // ---- Live Moser layout inside the foveated-patches box
      let warpKey = "";
      function plusMask(du, dv) {
        const a = Math.abs(du), b = Math.abs(dv);
        const d = Math.min(Math.max(a / 2, b), Math.max(a, b / 2));
        return d <= 0.82 ? 1 : d >= 1.12 ? 0 : 1 - (d - 0.82) / 0.3;
      }
      function setWarp(alpha, g) {
        const key = `${alpha.toFixed(3)}|${g[0].toFixed(4)}|${g[1].toFixed(4)}`;
        if (key === warpKey) return;
        warpKey = key;
        const grid = MOSER.solveMoserGrid(g[0], g[1], Math.max(0.0021, alpha), BOX.w / BOX.h, COLS, ROWS);
        const pts = grid.pts, st = COLS + 1;
        const X = (k) => (BOX.x + pts[k] * BOX.w).toFixed(2);
        const Y = (k) => (BOX.y + pts[k + 1] * BOX.h).toFixed(2);
        let dl = "";
        for (let r = 1; r < ROWS; r++) for (let c = 0; c <= COLS; c++) { const k = (r * st + c) * 2; dl += `${c ? "L" : "M"}${X(k)} ${Y(k)}`; }
        for (let c = 1; c < COLS; c++) for (let r = 0; r <= ROWS; r++) { const k = (r * st + c) * 2; dl += `${r ? "L" : "M"}${X(k)} ${Y(k)}`; }
        let dc = "";
        const uv = MOSER.gridCoordOf(grid, g[0], g[1]);
        if (uv) {
          for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
            if (plusMask(c + 0.5 - uv[0], r + 0.5 - uv[1]) < 0.5) continue;
            const a = (r * st + c) * 2, b = a + 2, d = ((r + 1) * st + c) * 2, e = d + 2;
            dc += `M${X(a)} ${Y(a)}L${X(b)} ${Y(b)}L${X(e)} ${Y(e)}L${X(d)} ${Y(d)}Z`;
          }
        }
        linesPath.setAttribute("d", dl);
        cellsPath.setAttribute("d", dc);
        cellsPath.style.opacity = String(clamp01(alpha / ALPHA));
      }

      // ---- Deck cards (raw frame pairs), progress dots, 𝒱_T rows, memory slots
      function buildCard(src) {
        const g = mk("g", { class: "deck-card" }, null);
        mk("rect", { width: CARD.w, height: CARD.h, rx: 8, fill: "#ffffff", filter: "url(#pipe-shadow)" }, g);
        const img = mk("image", { width: CARD.w, height: CARD.h, preserveAspectRatio: "xMidYMid slice", "clip-path": "url(#clip-card-unit)" }, g);
        if (framesOn) img.setAttribute("href", src);
        const veil = mk("rect", { class: "deck-veil", width: CARD.w, height: CARD.h, rx: 8 }, g);
        const rim = mk("rect", { class: "deck-rim", width: CARD.w, height: CARD.h, rx: 8 }, g);
        const dash = mk("rect", { class: "deck-rim is-unseen", width: CARD.w, height: CARD.h, rx: 8 }, g);
        return { g, img, src, veil, rim, dash };
      }
      function deckAt(p) {
        const i = Math.max(0, Math.min(DECK.length - 2, Math.floor(p + 1)));
        const a = DECK[i], b = DECK[i + 1];
        const m = clamp01(p + 1 - i);
        // a consumed card slips toward 𝒲 and is gone quickly
        const o = p < 0 ? Math.pow(1 + p, 2.2) : lerp(a.o, b.o, m);
        return { x: lerp(a.x, b.x, m), y: lerp(a.y, b.y, m), s: lerp(a.s, b.s, m), o };
      }

      const vtRows = [];
      for (let i = 0; i < VT_TONES.length; i++) {
        const y = VT.y + i * VT.gap;
        mk("rect", { class: "pipe-vt-slot", x: VT.x, y, width: VT.w, height: VT.h, rx: 4 }, vtLayer);
        vtRows.push(mk("rect", { x: VT.x, y, width: 0, height: VT.h, rx: 4, fill: VT_TONES[i] }, vtLayer));
      }
      const memFills = [];
      for (let i = 0; i < 4; i++) {
        const x = MEM.x + i * MEM.gap;
        mk("rect", { class: "pipe-mem-well", x, y: MEM.y, width: MEM.w, height: MEM.h, rx: 3.5 }, memLayer);
        memFills.push(mk("rect", { x: x + 1.5, y: MEM.y + MEM.h - 1.5, width: MEM.w - 3, height: 0, rx: 2.2, fill: "url(#g-mem)" }, memLayer));
      }
      // Slot contents after pair k: a time-gated blend of the previous state and new evidence.
      // (Illustrative levels, deterministic per clip so seeking is exact; empty at episode start.)
      const memCache = {};
      function memLevels(k) {
        if (k < 0) return [0, 0, 0, 0];
        const key = `${clipIdx}|${k}`;
        if (memCache[key]) return memCache[key];
        const prev = memLevels(k - 1);
        const out = prev.map((v, i) => {
          const gate = k === 0 ? 0 : 0.3 + 0.35 * hash(clipIdx * 31 + k * 7 + i * 3.1);
          return gate * v + (1 - gate) * (0.38 + 0.6 * hash(clipIdx * 97 + k * 13 + i * 5.3));
        });
        memCache[key] = out;
        return out;
      }

      function loadClip(idx) {
        clipIdx = idx % CLIPS.length;
        const seq = DATA.trajectories[CLIPS[clipIdx]];
        pairs = seq.frames.slice(0, VT_TONES.length).map((f) => ({ img: thumbOf(f.img), gaze: f.gaze }));
        deckLayer.textContent = "";
        progLayer.textContent = "";
        // earlier pairs sit on top of later ones
        cards = pairs.map((p) => buildCard(p.img));
        for (let i = cards.length - 1; i >= 0; i--) deckLayer.appendChild(cards[i].g);
        const cx = 103, gap = 10;
        dots = pairs.map((_, i) => mk("circle", { class: "pipe-dot", cx: cx + (i - (pairs.length - 1) / 2) * gap, cy: 196, r: 2.4 }, progLayer));
        warpKey = "";
        if (framesOn) warmClip(clipIdx + 1);
      }
      // the next clip's frames load while this one plays, so its cards never appear blank
      function warmClip(idx) {
        DATA.trajectories[CLIPS[idx % CLIPS.length]].frames.slice(0, VT_TONES.length).forEach((f) => loadImage(thumbOf(f.img)));
      }

      function setAct(a) {
        if (a === act) return;
        act = a;
        stepTabs.forEach((t, i) => t.classList.toggle("active", i === a));
        nodes.forEach((n) => {
          const on = (n.dataset.nodeStep || "").split(" ").includes(String(a));
          n.classList.toggle("focused", on);
          n.classList.toggle("dimmed", !on);
        });
        edges.forEach((e) => {
          const on = (e.dataset.edgeStep || "").split(" ").includes(String(a));
          const mint = e.classList.contains("mint");
          e.classList.toggle("active-blue", on && !mint);
          e.classList.toggle("active-mint", on && mint);
          e.setAttribute("marker-end", on ? (mint ? "url(#arr-mint)" : "url(#arr-blue)") : "url(#arr-muted)");
        });
        const info = DATA.loopSteps[a];
        if (captionBar && info) {
          const html = `<p>${info.html.replace(/\s*—/g, "⁠—")}</p>`;
          if (captionBar.innerHTML.trim() !== html) {
            captionBar.innerHTML = html;
            pulseSwap(captionBar);
          }
        }
      }

      const segOf = (t) => Math.min(SEGS.length - 1, Math.floor(t / ACT));

      function render(t) {
        const n = pairs.length;
        const si = segOf(t);
        const [a, pair] = SEGS[si];
        const tau = t - segStart(si);
        const C = [];

        // Stream state for the pair currently in flight
        let k, adv, mix, glide, alpha, markO, rowFill, um, wLit = false, armed = false, rip = 0, pulse = 0;
        let lit8 = false, lit14 = false, litM = false, gOn = false;

        if (a < 3) {
          k = pair;
          adv = a === 0 ? ease(win(tau, 0, 0.8)) : 1;
          mix = a === 0 ? ease(win(tau, 1.35, 1.85)) : 1;
          glide = a === 0 ? ease(win(tau, 1.45, 2.35)) : 1;
          alpha = k === 0 && a === 0 ? ALPHA * ease(win(tau, 1.5, 2.5)) : ALPHA;
          markO = k === 0 && a === 0 ? win(tau, 1.45, 1.85) : 1;
          rowFill = a === 1 ? easeOut(win(tau, 2.3, 2.85)) : a === 2 ? 1 : 0;
          um = a === 2 ? ease(win(tau, 1.0, 1.75)) : 0;
          if (a === 0) {
            wLit = tau > 1.0 && tau < 1.5;
            armed = k > 0 && tau < 1.05;
            pulse = win(tau, 2.3, 3.0);
            C.push(["pe-frames-w", BLUE, win(tau, 0.55, 1.15)], ["pe-w-patches", BLUE, win(tau, 1.12, 1.55)]);
          } else if (a === 1) {
            lit8 = tau > 0.6 && tau < 1.4;
            lit14 = tau > 0.85 && tau < 1.65;
            litM = tau > 1.8 && tau < 2.35;
            C.push(["pe-patches-enc", BLUE, win(tau, 0.15, 0.7)], ["pe-enc-merger", BLUE, win(tau, 1.5, 1.95)], ["pe-merger-vt", BLUE, win(tau, 1.95, 2.4)]);
          } else {
            lit8 = lit14 = tau < 0.85;
            gOn = tau > 1.75;
            armed = tau > 2.65;
            rip = win(tau, 2.6, 3.3);
            C.push(["pe-b8-pred", MINT, win(tau, 0.2, 0.95)], ["pe-b14-pred", MINT, win(tau, 0.3, 1.15)], ["pe-pred-w", BLUE, win(tau, 1.75, 2.7)]);
          }
        } else {
          // Act 04: the remaining pairs stream through quickly, then the questions arrive
          const nb = n - 2;
          const j = Math.min(nb - 1, Math.floor(tau / BURST));
          const b = tau < nb * BURST ? tau - j * BURST : BURST;
          k = 2 + j;
          adv = ease(win(b, 0, 0.3));
          mix = ease(win(b, 0.18, 0.4));
          glide = ease(win(b, 0.2, 0.5));
          alpha = ALPHA;
          markO = 1;
          rowFill = easeOut(win(b, 0.48, 0.72));
          um = ease(win(b, 0.5, 0.76));
          wLit = b > 0.12 && b < 0.3;
          C.push(["pe-frames-w", BLUE, win(b, 0.02, 0.16)], ["pe-w-patches", BLUE, win(b, 0.14, 0.26)],
                 ["pe-patches-enc", BLUE, win(b, 0.27, 0.39)], ["pe-enc-merger", BLUE, win(b, 0.38, 0.47)],
                 ["pe-merger-vt", BLUE, win(b, 0.46, 0.56)]);
          lit8 = b > 0.36 && b < 0.5;
          lit14 = b > 0.4 && b < 0.54;
          const q0 = nb * BURST + 0.35;
          let qm = 0;
          qs.forEach((q, i) => {
            const s = q0 + i * 1.05;
            q.classList.toggle("on", tau > s + 0.5);
            if (tau > s && tau < s + 0.55) qm = win(tau, s, s + 0.55);
          });
          C.push(["pe-vt-llm", BLUE, qm]);
        }
        if (a < 3) qs.forEach((q) => q.classList.remove("on"));

        // Deck: card i sits at depth (i − k + 1 − adv)
        cards.forEach((c, i) => {
          const p = i - k + 1 - adv;
          const vis = p > -1 && p < 2;
          c.g.style.display = vis ? "" : "none";
          if (!vis) return;
          const q = deckAt(p);
          c.g.setAttribute("transform", `translate(${q.x.toFixed(2)} ${q.y.toFixed(2)}) scale(${q.s.toFixed(4)})`);
          c.g.style.opacity = q.o.toFixed(3);
          const unseen = clamp01(p);
          c.veil.style.opacity = unseen.toFixed(3);
          c.dash.style.opacity = unseen.toFixed(3);
          c.rim.style.opacity = (1 - unseen).toFixed(3);
        });
        const cur = adv > 0.5 ? k : k - 1;
        dots.forEach((d, i) => {
          d.classList.toggle("is-done", i < cur);
          d.classList.toggle("is-current", i === cur);
        });

        // Foveated patches: the new pair fades in and the gaze glides to g_t
        const prev = k > 0 ? pairs[k - 1] : null;
        const now = pairs[k];
        if (framesOn) {
          const hrefA = prev ? prev.img : now.img;
          if (imgA.getAttribute("href") !== hrefA) imgA.setAttribute("href", hrefA);
          if (imgB.getAttribute("href") !== now.img) imgB.setAttribute("href", now.img);
        }
        imgA.style.opacity = prev ? "1" : "0";
        imgB.style.opacity = mix.toFixed(3);
        const g0 = prev ? prev.gaze : now.gaze;
        const g = [lerp(g0[0], now.gaze[0], glide), lerp(g0[1], now.gaze[1], glide)];
        setWarp(alpha, g);
        linesPath.style.opacity = prev ? "1" : mix.toFixed(3);
        gazeMark.setAttribute("transform", `translate(${(BOX.x + g[0] * BOX.w).toFixed(2)} ${(BOX.y + g[1] * BOX.h).toFixed(2)})`);
        gazeMark.style.opacity = markO.toFixed(3);
        const pl = pulse > 0 && pulse < 1;
        gazePulse.style.opacity = pl ? ((1 - pulse) * 0.8).toFixed(3) : "0";
        gazePulse.setAttribute("r", (7.6 + pulse * 13).toFixed(2));

        // 𝒱_T: one row per encoded pair, never discarded
        vtRows.forEach((r, i) => {
          const f = i < k ? 1 : i === k ? rowFill : 0;
          r.setAttribute("width", (VT.w * f).toFixed(2));
          r.style.opacity = f > 0 ? Math.min(1, f * 3).toFixed(3) : "0";
        });

        // Recurrent memory: previous state blends with the new pair's features
        const L0 = memLevels(k - 1), L1 = memLevels(k);
        memFills.forEach((m, i) => {
          const h = (MEM.h - 3) * lerp(L0[i], L1[i], um);
          m.setAttribute("y", (MEM.y + MEM.h - 1.5 - h).toFixed(2));
          m.setAttribute("height", h.toFixed(2));
        });

        // 𝒲 flashes as a pair passes; it holds g_{t+1} once the predictor sends it
        wNode.classList.toggle("lit", wLit);
        wNode.classList.toggle("armed", armed);
        const rp = rip > 0 && rip < 1;
        wRipple.style.opacity = rp ? ((1 - rip) * 0.75).toFixed(3) : "0";
        wRipple.setAttribute("r", (24 + rip * 22).toFixed(2));
        gNext.classList.toggle("on", gOn);
        block8.classList.toggle("lit", lit8);
        block14.classList.toggle("lit", lit14);
        merger.classList.toggle("lit", litM);

        drawComets(C);
        setAct(a);
      }

      // Settled moment shown for each act under reduced motion
      const actPose = (i) => (i < 3 ? segStart(i) + ACT - 0.05 : totalT() - 0.05);
      const actStart = (i) => (i < 3 ? segStart(i) : segStart(6));

      function fadeIn() {
        svg.classList.remove("is-seeking");
        void svg.getBoundingClientRect();
        svg.classList.add("is-seeking");
      }
      function seek(i) {
        T = prefersReduced ? actPose(i) : actStart(i) + 0.001;
        fadeIn();
        render(T);
      }

      function loop(now) {
        rafId = null;
        if (!inView || document.hidden) { lastNow = 0; return; }
        if (lastNow && now - lastNow < MIN_FRAME_MS) { rafId = requestAnimationFrame(loop); return; }
        const dt = lastNow ? Math.min(0.1, (now - lastNow) / 1000) : 0;
        lastNow = now;
        T += dt;
        if (T >= totalT()) {
          loadClip(clipIdx + 1);
          T = 0;
          fadeIn();
        }
        render(T);
        rafId = requestAnimationFrame(loop);
      }
      function wake() {
        if (!rafId && inView && !prefersReduced) { lastNow = 0; rafId = requestAnimationFrame(loop); }
      }

      if (diagramCard && "IntersectionObserver" in window) {
        new IntersectionObserver((entries) => {
          const was = inView;
          inView = entries[0].isIntersecting;
          if (inView && !was && !prefersReduced) T = segStart(segOf(T)); // replay the current act on arrival
          wake();
        }, { threshold: 0.2 }).observe(diagramCard);
      } else {
        inView = true;
      }
      document.addEventListener("visibilitychange", wake);

      stepTabs.forEach((tab) => tab.addEventListener("click", () => { seek(Number(tab.dataset.loopStep)); wake(); }));
      nodes.forEach((nd) => nd.addEventListener("click", () => {
        seek(Number((nd.dataset.nodeStep || "0").split(" ")[0]));
        wake();
      }));

      // The caption changes by itself every few seconds: hold the height of the tallest of its
      // four texts at the current width, so the card (and the page below) never shifts while
      // the loop plays. Re-measured when the width changes or the web fonts arrive.
      if (captionBar && DATA.loopSteps && DATA.loopSteps.length) {
        let reservedW = 0;
        const reserveCaption = () => {
          const w = captionBar.clientWidth;
          if (!w) return;
          reservedW = w;
          const probe = document.createElement("div");
          probe.className = "diagram-caption-bar";
          probe.setAttribute("aria-hidden", "true");
          probe.style.cssText = `position:absolute;left:0;top:0;width:${w}px;margin:0;visibility:hidden;pointer-events:none;`;
          captionBar.parentNode.appendChild(probe);
          let tallest = 0;
          DATA.loopSteps.forEach((s) => {
            probe.innerHTML = `<p>${s.html.replace(/\s*—/g, "⁠—")}</p>`;
            tallest = Math.max(tallest, layoutHeight(probe));
          });
          probe.remove();
          captionBar.style.minHeight = `${Math.ceil(tallest)}px`;
        };
        reserveCaption();
        if ("ResizeObserver" in window) {
          new ResizeObserver(() => { if (captionBar.clientWidth !== reservedW) reserveCaption(); }).observe(captionBar);
        }
        // web fonts arrive in batches as sections scroll in; each batch can re-wrap the texts
        if (document.fonts && document.fonts.addEventListener) document.fonts.addEventListener("loadingdone", reserveCaption);
        window.addEventListener("ocula:fonts", reserveCaption);
      }

      attachSegThumb(document.getElementById("loop-step-tabs"), ".loop-pill");
      loadClip(0);
      T = prefersReduced ? actPose(0) : 0;
      render(T);
      wake();
      // The thumbnails themselves (≈30 KB each) are fetched ahead, once the page has loaded and is
      // idle, so they are in memory by the time the reader gets here; requested only on arrival,
      // they would queue behind the other sections' images and leave the cards blank for a beat.
      const prefetchFrames = () => whenIdle(() => { warmClip(clipIdx); warmClip(clipIdx + 1); });
      if (document.readyState === "complete") prefetchFrames();
      else window.addEventListener("load", prefetchFrames, { once: true });
      whenNear(document.getElementById("method"), () => {
        framesOn = true;
        cards.forEach((c) => c.img.setAttribute("href", c.src));
        render(T);
        warmClip(clipIdx + 1);
      });
    }

    attachSegThumb(document.querySelector(".method-tab-list"), ".method-tab");
    const mTabs = Array.from(document.querySelectorAll(".method-tab"));
    const mPanels = document.querySelectorAll(".method-panel");
    const mPanelWrap = document.querySelector(".method-tab-panels");
    function selectMethodTab(tab) {
      const key = tab.dataset.methodTab;
      mTabs.forEach((t) => {
        t.classList.toggle("active", t === tab);
        t.setAttribute("aria-selected", String(t === tab));
        t.tabIndex = t === tab ? 0 : -1;
      });
      // panels differ in height by up to a few lines: the card glides between them
      morphHeight(mPanelWrap, () => {
        mPanels.forEach((p) => p.classList.toggle("active", p.dataset.methodPanel === key));
      });
    }
    mTabs.forEach((tab, i) => {
      tab.addEventListener("click", () => selectMethodTab(tab));
      // WAI-ARIA tabs: arrows / Home / End move between tabs
      tab.addEventListener("keydown", (e) => {
        const n = mTabs.length;
        const to = { ArrowRight: (i + 1) % n, ArrowLeft: (i - 1 + n) % n, Home: 0, End: n - 1 }[e.key];
        if (to === undefined) return;
        e.preventDefault();
        selectMethodTab(mTabs[to]);
        mTabs[to].focus();
      });
    });
  })();

  /* ========================================================================
     4. SECTION 04: AUTONOMOUS GAZE DEMOS (Video-Ready + Twin-Square ROI)
     ======================================================================== */
  (function initTrajectoryConsole() {
    const srcCanvas = document.getElementById("traj-source-canvas");
    const encCanvas = document.getElementById("traj-encoder-canvas");
    if (!srcCanvas || !encCanvas) return;

    const srcCtx = srcCanvas.getContext("2d");
    const encCtx = encCanvas.getContext("2d");

    const seqPills = document.querySelectorAll("#traj-pills .console-pill");
    const videoStage = document.getElementById("traj-video-stage");
    const videoPlayer = document.getElementById("traj-video-player");
    const dualStage = document.getElementById("traj-dual-stage");
    const scrubberBar = document.getElementById("traj-scrubber-bar");
    const rangeInput = document.getElementById("traj-range");
    const tickBtns = document.querySelectorAll("#traj-ticks .tick-btn");
    const tagEl = document.getElementById("traj-behavior-tag");
    const descEl = document.getElementById("traj-description");
    const captionBox = document.getElementById("traj-caption-box");

    // The paper's 16,384-pixel sensor on 4:3 frames: a 148 × 111 encoder buffer (≈64 patches)
    const COLS = 9, ROWS = 7, ENC_W = 148, ENC_H = 111;
    // Crops stay tight on the gaze, where Ocula's density peaks (a square 30% of the frame height)
    const CROP_H = 0.3, CROP_W = CROP_H * 0.75;
    let seqKey = "picnic";
    let hasVideo = false;
    let isDragging = false;
    let playhead = 0;
    let frameImgs = [];
    let framePix = [];
    let lastKey = "";
    let loadToken = 0;

    let srcUnit = fitCanvas(srcCanvas);
    let encUnit = fitCanvas(encCanvas);
    if ("ResizeObserver" in window) {
      const ro = new ResizeObserver(() => {
        srcUnit = fitCanvas(srcCanvas);
        encUnit = fitCanvas(encCanvas);
        lastKey = "";
        renderTraj();
      });
      ro.observe(srcCanvas);
      ro.observe(encCanvas);
    }

    function setCaption(seq) {
      // a longer description eases the card open instead of pushing the page down at once
      morphHeight(captionBox, () => fillCaption(seq));
      pulseSwap(captionBox);
    }
    function fillCaption(seq) {
      if (tagEl) tagEl.textContent = `${seq.tag.replace(/[.\s]+$/, "")}.`;
      // word joiner keeps an em dash from starting a line
      if (descEl) descEl.textContent = seq.description.replace(/\s*—/g, "\u2060—");
    }

    // The pill answers at once; the clip itself (frames, gaze path and caption) switches whole
    // once its frames have loaded, cross-fading from the one on screen. Until then the current
    // clip keeps playing as it was, dimmed if the wait gets long enough to notice.
    async function loadSequence(key) {
      const token = ++loadToken;
      const seq = DATA.trajectories[key];
      seqPills.forEach((p) => p.classList.toggle("active", p.dataset.seq === key));

      // Drop-in MP4 support: set `video` on a clip in data.js to show the native player
      if (seq.video && videoStage && videoPlayer) {
        seqKey = key;
        setCaption(seq);
        hasVideo = true;
        videoStage.hidden = false;
        if (dualStage) dualStage.hidden = true;
        if (scrubberBar) scrubberBar.hidden = true;
        videoPlayer.src = seq.video;
        videoPlayer.play().catch(() => {});
        return;
      }

      const slow = setTimeout(() => { if (token === loadToken && dualStage) dualStage.classList.add("is-loading"); }, 160);
      const imgs = await Promise.all(seq.frames.map((f) => loadImage(f.img)));
      clearTimeout(slow);
      if (token !== loadToken) return; // a newer clip was chosen while loading

      const swap = frameImgs.length === 5 && !hasVideo;
      if (swap) {
        ghostCanvas(srcCanvas);
        ghostCanvas(encCanvas);
      }
      if (dualStage) dualStage.classList.remove("is-loading");
      seqKey = key;
      setCaption(seq);

      hasVideo = false;
      if (videoStage) videoStage.hidden = true;
      if (videoPlayer) videoPlayer.pause();
      if (dualStage) dualStage.hidden = false;
      if (scrubberBar) scrubberBar.hidden = false;

      playhead = 0;
      if (rangeInput) {
        rangeInput.value = "0";
        setRangeFill(rangeInput);
      }
      frameImgs = imgs;
      // pixel buffers are read back one frame at a time: the first one now, the rest when the page
      // is idle (all five at once cost a long frame whenever a clip finished loading mid-scroll)
      framePix = [];
      lastKey = "";
      renderTraj();
      if (dualStage) dualStage.classList.add("is-ready");
      whenIdle(() => { if (frameImgs === imgs) imgs.forEach((_, i) => pixAt(i)); });
    }

    function pixAt(i) {
      if (!framePix[i]) framePix[i] = MOSER.getSourcePixels(frameImgs[i], 440, 330);
      return framePix[i];
    }

    // Chip pair drawn on a crop (mirrors the DOM .roi-chip badges in section 02).
    // `text` may list fallbacks, longest first: the first that fits `maxW` is drawn.
    function drawCropChips(c, x, y, u, chips, maxW) {
      c.save();
      c.font = `500 ${12 * u}px ${SANS}`;
      c.textBaseline = "middle";
      let cx = x;
      const h = 24 * u;
      chips.forEach(([texts, bg, fg]) => {
        const opts = Array.isArray(texts) ? texts : [texts];
        const text = opts.find((t) => !maxW || c.measureText(t).width + 20 * u <= maxW) || opts[opts.length - 1];
        const w = c.measureText(text).width + 20 * u;
        c.fillStyle = bg;
        c.beginPath();
        c.roundRect(cx, y, w, h, h / 2);
        c.fill();
        c.fillStyle = fg;
        c.fillText(text, cx + 10 * u, y + h / 2 + 0.5 * u);
        cx += w + 6 * u;
      });
      c.restore();
    }

    function drawRoiCompare(grid, roiBox, idx, peak) {
      const W = encCanvas.width;
      const H = encCanvas.height;
      const u = encUnit;
      encCtx.clearRect(0, 0, W, H);

      const gap = 14 * u;
      const r = 14 * u;
      let box, x1, y1, x2, y2;
      if (H > W * 1.25) {
        // Column beside the frame: top crop flush with its top edge, bottom crop with its bottom edge
        box = Math.floor(Math.min(W, (H - gap) / 2));
        x1 = x2 = W - box;
        y1 = 0;
        y2 = H - box;
      } else {
        box = Math.floor(Math.min((W - gap) / 2, H));
        x1 = Math.round((W - (box * 2 + gap)) / 2);
        x2 = x1 + box + gap;
        y1 = y2 = Math.round((H - box) / 2);
      }

      const paint = (x, y, fn) => {
        encCtx.save();
        encCtx.beginPath();
        encCtx.roundRect(x, y, box, box, r);
        encCtx.clip();
        encCtx.translate(x, y);
        fn();
        encCtx.restore();
      };
      paint(x1, y1, () => MOSER.drawFoveatedResampledRegion(encCtx, pixAt(idx), box, box, grid, ENC_W, ENC_H, roiBox));
      paint(x2, y2, () => MOSER.drawUniformResampledRegion(encCtx, frameImgs[idx], box, box, ENC_W, ENC_H, roiBox));

      // Rims: Ocula carries the accent, Uniform a quiet hairline
      encCtx.save();
      encCtx.lineWidth = 2 * u;
      encCtx.strokeStyle = "rgba(44, 110, 226, 0.92)";
      encCtx.beginPath();
      encCtx.roundRect(x1 + u, y1 + u, box - 2 * u, box - 2 * u, r - u);
      encCtx.stroke();
      encCtx.lineWidth = u;
      encCtx.strokeStyle = "rgba(16, 25, 39, 0.1)";
      encCtx.beginPath();
      encCtx.roundRect(x2 + 0.5 * u, y2 + 0.5 * u, box - u, box - u, r);
      encCtx.stroke();
      encCtx.restore();

      const inset = 12 * u;
      const fit = box - 2 * inset; // phones: shorter labels instead of spilling past the crop
      const pk = `${peak.toFixed(2)}×`;
      drawCropChips(encCtx, x1 + inset, y1 + inset, u, [[[`Ocula · ${pk} linear density`, `Ocula · ${pk}`, pk], "rgba(0, 0, 0, 0.48)", "#ffffff"]], fit);
      drawCropChips(encCtx, x2 + inset, y2 + inset, u, [[["Uniform · 1.00× linear density", "Uniform · 1.00×", "1.00×"], "rgba(0, 0, 0, 0.48)", "#ffffff"]], fit);
    }

    function renderTraj() {
      const seq = DATA.trajectories[seqKey];
      if (!seq || hasVideo || frameImgs.length < 5) return;

      const idx = Math.min(4, Math.floor(playhead + 0.001));
      const frac = Math.min(1, Math.max(0, playhead - idx));
      const fr = seq.frames[idx];

      const settle = Math.min(1, frac / 0.28);
      const ease = 1 - Math.pow(1 - settle, 3);
      const gx = fr.prev ? fr.prev[0] + (fr.gaze[0] - fr.prev[0]) * ease : fr.gaze[0];
      const gy = fr.prev ? fr.prev[1] + (fr.gaze[1] - fr.prev[1]) * ease : fr.gaze[1];

      tickBtns.forEach((b, i) => {
        if (b.classList.contains("active") === (i === idx)) return;
        b.classList.toggle("active", i === idx);
        b.setAttribute("aria-pressed", String(i === idx));
      });

      // Only repaint when something visible changed (gaze settles within ~0.5 s per step)
      const key = `${seqKey}|${idx}|${gx.toFixed(4)}|${gy.toFixed(4)}|${srcCanvas.width}|${encCanvas.width}`;
      if (key === lastKey) return;
      lastKey = key;

      const w = srcCanvas.width;
      const h = srcCanvas.height;
      const u = srcUnit;
      const grid = MOSER.solveMoserGrid(gx, gy, 0.43, w / h, COLS, ROWS);
      const roiBox = MOSER.makeRoiBox(gx, gy, CROP_W, CROP_H);

      MOSER.drawSourceOverlay(srcCtx, frameImgs[idx], w, h, grid, gx, gy, {
        showGrid: true,
        roiBox,
        prevGaze: fr.prev,
        teacherTarget: fr.teacher,
        unit: u,
        foveaFill: 0.36
      });
      const tLabel = fr.t.replace(/^t\+([\d.]+)s$/, "t + $1 s");
      // the timeline below already marks the step, so narrow screens drop the time label first
      drawSmallOverlayBadge(srcCtx, `${tLabel} · ${fr.note}`, 12 * u, h - 36 * u, u, fr.note);

      drawRoiCompare(grid, roiBox, idx, grid.peakLinear);
    }

    seqPills.forEach((p) => {
      p.addEventListener("click", () => { if (!p.classList.contains("active")) loadSequence(p.dataset.seq); });
      // hovering or focusing a clip starts loading its frames ahead of the click
      const warm = () => DATA.trajectories[p.dataset.seq].frames.forEach((f) => loadImage(f.img));
      p.addEventListener("pointerenter", warm);
      p.addEventListener("focus", warm);
    });

    if (rangeInput) {
      rangeInput.addEventListener("pointerdown", () => { isDragging = true; });
      window.addEventListener("pointerup", () => { isDragging = false; });
      rangeInput.addEventListener("input", () => {
        playhead = parseFloat(rangeInput.value);
        setRangeFill(rangeInput);
        renderTraj();
      });
    }

    tickBtns.forEach((b) => {
      b.addEventListener("click", () => {
        playhead = Number(b.dataset.tidx) + 0.35;
        if (rangeInput) {
          rangeInput.value = String(Math.min(4, playhead));
          setRangeFill(rangeInput);
        }
        renderTraj();
      });
    });

    const trajShell = document.getElementById("traj-console-shell");
    let trajVisible = false;
    if (trajShell && "IntersectionObserver" in window) {
      const tIO = new IntersectionObserver((entries) => {
        trajVisible = entries[0].isIntersecting;
      }, { threshold: 0.12 });
      tIO.observe(trajShell);
    } else {
      trajVisible = true;
    }

    let lastTs = performance.now();
    function loopTraj(ts) {
      if (ts - lastTs < MIN_FRAME_MS) { requestAnimationFrame(loopTraj); return; }
      const dt = Math.min(0.05, (ts - lastTs) / 1000);
      lastTs = ts;
      if (!prefersReduced && !hasVideo && !isDragging && trajVisible && !document.hidden && frameImgs.length === 5) {
        playhead += dt * 0.56;
        if (playhead >= 4.99) playhead = 0;
        if (rangeInput) {
          rangeInput.value = String(Math.min(4, playhead));
          setRangeFill(rangeInput);
        }
        renderTraj();
      }
      requestAnimationFrame(loopTraj);
    }

    attachSegThumb(document.getElementById("traj-pills"), ".console-pill");
    whenNear(document.getElementById("trajectories"), () => loadSequence("picnic"));
    requestAnimationFrame(loopTraj);
  })();

  /* ========================================================================
     5. SECTION 05: VIEWPORT-TRIGGERED PROCEDURAL SVG CHARTS (No Replay Chrome)
     ======================================================================== */
  (function initCharts() {
    const benchTabsEl = document.getElementById("benchmark-tabs");
    const benchSvgWrap = document.getElementById("benchmark-svg-container");
    const benchSub = document.getElementById("bench-subtitle");
    const filterBtns = document.querySelectorAll("#bench-filter-seg .seg-btn");
    const effSvgWrap = document.getElementById("efficiency-svg-container");
    const budSvgWrap = document.getElementById("budget-svg-container");
    const budPills = document.querySelectorAll("#budget-setting-pills .b-pill");
    const budTakeaway = document.getElementById("budget-takeaway");

    if (!benchTabsEl || !benchSvgWrap) return;

    // One palette for every chart
    const C = {
      ours: "#2c6ee2",
      oursInk: "#2357b8",
      pruning: "#d1d1d6",     // every baseline bar
      grid: "#e3e3e8",
      ink: "#1d1d1f",
      ink2: "#424245",
      ink3: "#6e6e73",
      ink4: "#86868b",
      pos: "#2d765e",
      neg: "#a74a35"
    };
    const EASE = "cubic-bezier(0.22, 1, 0.36, 1)";

    let activeBench = "perception";
    let activeFilter = "qwen8b";
    const benchTakeaway = document.getElementById("bench-takeaway");
    const benchFoot = document.getElementById("bench-footnote");

    DATA.benchmarks.forEach((b) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "bench-tab" + (b.id === activeBench ? " active" : "");
      btn.textContent = b.name;
      btn.addEventListener("click", () => {
        if (activeBench === b.id) return;
        activeBench = b.id;
        benchTabsEl.querySelectorAll(".bench-tab").forEach((x) => x.classList.toggle("active", x === btn));
        renderBenchmarkChart("morph");
      });
      benchTabsEl.appendChild(btn);
    });

    filterBtns.forEach((b) => {
      b.addEventListener("click", () => {
        if (activeFilter === b.dataset.filter) return;
        activeFilter = b.dataset.filter;
        filterBtns.forEach((x) => x.classList.toggle("active", x === b));
        renderBenchmarkChart("morph");
      });
    });

    function growBars(wrap, sel, attrs) {
      const land = () => {
        wrap.querySelectorAll(sel).forEach((el) => {
          attrs.forEach((a) => el.setAttribute(a, el.dataset[a]));
        });
        // values that wait for their bars fade in on their own delays
        wrap.querySelectorAll(".ch-val-intro").forEach((el) => { el.style.opacity = "1"; });
      };
      // reduced motion: bars are drawn at their final size before the first paint
      if (prefersReduced) land();
      else requestAnimationFrame(() => requestAnimationFrame(land));
    }

    /* Switching a benchmark, model or budget setting morphs the chart from what is on screen:
       bars resize, rows slide to their new rank, values count along with the bar ends, and only
       the parts that cannot move (gridlines of a new axis, new rows) fade in. Scrolling a chart
       into view still replays its full grow-in. */
    const MORPH_MS = 640;
    // CSS cubic-bezier in JS, so a counting number keeps the exact pace of its bar
    function bezier(x1, y1, x2, y2) {
      const cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx;
      const cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by;
      return (x) => {
        let t = x;
        for (let i = 0; i < 8; i++) {
          const e = ((ax * t + bx) * t + cx) * t - x;
          const d = (3 * ax * t + 2 * bx) * t + cx;
          if (Math.abs(e) < 1e-5 || Math.abs(d) < 1e-6) break;
          t = Math.min(1, Math.max(0, t - e / d));
        }
        return ((ay * t + by) * t + cy) * t;
      };
    }
    const morphEase = bezier(0.22, 1, 0.36, 1);
    const fmtSigned = (d, dec) => (d > 0 ? `+${d.toFixed(dec)}` : d < 0 ? `−${Math.abs(d).toFixed(dec)}` : (0).toFixed(dec));
    // rough tabular width of a value label, enough to decide whether it fits inside its bar
    const valW = (s, size) => [...s].reduce((w, ch) => w + (ch === "." ? 0.3 : 0.62) * size, 0);

    // Counts every `[data-to]` text in `root` from `data-from` to `data-to` over one morph
    function countTexts(root, store) {
      cancelAnimationFrame(store.raf);
      const els = Array.from(root.querySelectorAll("[data-to]"));
      if (!els.length) return;
      const t0 = performance.now();
      const step = (now) => {
        const p = Math.min(1, (now - t0) / MORPH_MS);
        const k = morphEase(p);
        els.forEach((el) => {
          if (p >= 1) { el.textContent = el.dataset.final; return; }
          const a = +el.dataset.from, b = +el.dataset.to, dec = +(el.dataset.dec || 2);
          const v = a + (b - a) * k;
          el.textContent = (el.dataset.pre || "") + (el.dataset.signed ? fmtSigned(v, dec) : v.toFixed(dec));
        });
        if (p < 1) store.raf = requestAnimationFrame(step);
      };
      store.raf = requestAnimationFrame(step);
    }

    // Offset of a running CSS transform (an SVG element's px are its user units)
    function shiftOf(el, axis) {
      const tf = getComputedStyle(el).transform;
      if (!tf || tf === "none") return 0;
      const m = new DOMMatrixReadOnly(tf);
      return axis === "x" ? m.e : m.f;
    }
    // A geometry value as currently drawn, mid-transition included
    function drawnOf(el, prop) {
      const v = parseFloat(getComputedStyle(el)[prop]);
      return Number.isFinite(v) ? v : +el.getAttribute(prop) || 0;
    }

    const benchCard = document.getElementById("benchmark-chart-card");
    const benchCount = { raf: 0 };
    let benchHeightAnim = null;

    // What the accuracy chart shows right now, keyed by method
    function snapshotBench() {
      const svg = benchSvgWrap.querySelector("svg");
      if (!svg || prefersReduced) return null;
      const snap = { W: svg.viewBox.baseVal.width, grid: svg.dataset.grid, rows: {}, refX: null, dense: null };
      svg.querySelectorAll("[data-key]").forEach((g) => {
        const bar = g.querySelector(".ch-bar");
        const val = g.querySelector(".ch-val");
        if (!bar || !val) return;
        snap.rows[g.dataset.key] = {
          y: +g.dataset.y + shiftOf(g, "y"),
          bw: drawnOf(bar, "width"),
          vx: +val.dataset.x + shiftOf(val, "x"),
          labelIn: val.dataset.in === "1",
          val: parseFloat(val.textContent)
        };
      });
      const dense = svg.querySelector(".ch-dense");
      if (dense) snap.refX = +dense.dataset.x + shiftOf(dense, "x");
      const denseHead = svg.querySelector(".ch-dense-head text");
      if (denseHead) snap.dense = parseFloat(denseHead.textContent.replace(/[^\d.]/g, ""));
      return snap;
    }

    // Swap a text block, fading it in only when its words actually change
    function setTextSoft(el, build, soft) {
      if (!el) return;
      const before = el.textContent;
      build(el);
      if (soft && el.textContent !== before) pulseSwap(el);
    }

    // Grouped by how each family reaches the shared token budget, so the 256-patch pruning
    // methods never interleave with the 64-patch ones. A patch column shows what each one encodes.
    // Phones get a compact layout drawn at the card's own width instead of a sideways scroll.
    function renderBenchmarkChart(mode) {
      const prev = mode === "morph" ? snapshotBench() : null;
      const h0 = prev && benchCard ? benchCard.offsetHeight : 0;
      if (benchHeightAnim) { benchHeightAnim.cancel(); benchHeightAnim = null; }
      cancelAnimationFrame(benchCount.raf);

      const meta = DATA.benchmarks.find((x) => x.id === activeBench);
      const is4B = activeFilter === "qwen4b";
      const rows = (is4B ? DATA.results4B : DATA.results8B)[activeBench];
      const ours = rows.find((r) => r.group === "ours");
      const groups = DATA.benchGroups
        .map((g) => ({ ...g, rows: rows.filter((r) => r.group === g.id).sort((a, b) => b.val - a.val) }))
        .filter((g) => g.rows.length);

      setTextSoft(benchSub, (el) => { el.textContent = `${meta.name} · ${meta.cat} · ${meta.questions}${is4B ? " · Qwen3-VL-4B" : ""}`; }, !!prev);
      setTextSoft(benchTakeaway, (el) => {
        el.textContent = "";
        const lead = is4B ? meta.lead4B : meta.lead;
        const body = is4B ? meta.takeaway4B : meta.takeaway;
        if (lead) {
          const b = document.createElement("strong");
          b.textContent = lead;
          el.append(b, " ");
        }
        if (body) el.append(body);
      }, !!prev);
      setTextSoft(benchFoot, (el) => {
        el.textContent = is4B
          ? "Controlled comparison using a separately trained Qwen3-VL-4B model at 64 input patches and 16 LLM visual tokens per frame pair. Δ denotes Ocula minus each baseline in percentage points."
          : "All methods operate at a nominal budget of 16 LLM visual tokens per frame pair (or under Ocula’s per-video token cap). Δ denotes Ocula minus each baseline in percentage points; dashed line marks Dense Uniform (256 patches, 64 tokens).";
      }, !!prev);

      const wrapW = benchSvgWrap.clientWidth || 1040;
      const narrow = wrapW < 640;
      benchNarrowW = narrow ? Math.round(wrapW) : 0;

      const showDense = !is4B;
      const vals = rows.map((r) => r.val);
      if (showDense) vals.push(meta.dense);
      const minV = Math.max(0, Math.floor((Math.min(...vals) - (narrow ? 6 : 4)) / 5) * 5);
      // values sit inside the bars, so the axis needs only a little headroom past the longest one
      const maxV = Math.min(100, Math.ceil((Math.max(...vals) + (narrow ? 1 : 1.5)) / 5) * 5);

      const W = narrow ? Math.max(300, Math.round(wrapW)) : 1040;
      // a different drawing width (a phone turning) simply redraws
      const from = prev && prev.W === W ? prev : null;
      const PX = narrow ? 0 : 16;
      const nameX = PX + (narrow ? 8 : 12);
      const pNumR = narrow ? 120 : 260;       // right edge of the patch counts
      const x0 = narrow ? 132 : 346;
      const x1 = narrow ? W - 50 : W - 132;
      const dX = W - PX - (narrow ? 6 : 12);  // right edge of the Δ column
      const oursH = narrow ? 36 : 40, rowH = narrow ? 30 : 32, headH = narrow ? 56 : 46;
      const fs = narrow ? 12.5 : 13;
      const top = 30;
      const xs = (v) => x0 + ((v - minV) / Math.max(1, maxV - minV)) * (x1 - x0);
      const refX = showDense ? xs(meta.dense) : -1e9;
      const tickStep = maxV - minV > (narrow ? 20 : 40) ? 10 : 5;
      const P_MAX = 256, P_W = 54;

      let y = top;
      let svg = "";
      let gridSvg = "";
      let denseSvg = "";
      let barIdx = 0;

      // grid + dense reference are drawn per block, so they never cross a group heading
      function blockGrid(y0, y1) {
        for (let tv = minV; tv <= maxV + 1e-6; tv += tickStep) {
          gridSvg += `<line x1="${xs(tv)}" y1="${y0}" x2="${xs(tv)}" y2="${y1}" stroke="${C.grid}" stroke-width="1"/>`;
        }
        if (showDense) {
          denseSvg += `<line x1="${refX}" y1="${y0}" x2="${refX}" y2="${y1}" stroke="#aeaeb2" stroke-width="1.25" stroke-dasharray="3 4" stroke-linecap="round"/>`;
        }
      }

      function row(r, yy, h) {
        const isOurs = r.group === "ours";
        const p = from ? from.rows[r.method] : null;
        const mid = yy + h / 2;
        const bw = Math.max(4, xs(r.val) - x0);
        const barH = narrow ? (isOurs ? 22 : 18) : (isOurs ? 24 : 20);
        const delayMs = barIdx * 26;
        const delay = `${delayMs}ms`;
        let out = "";
        // a faint band follows the pointer so each row reads across from name to Δ
        if (!isOurs) out += `<rect class="ch-row-bg" x="${PX}" y="${yy + 1}" width="${W - 2 * PX}" height="${h - 2}" rx="9"/>`;
        out += `<text class="ch-t" x="${nameX}" y="${mid + 4.5}" font-size="${fs}" font-weight="${isOurs ? 600 : 500}" fill="${isOurs ? C.ink : C.ink2}">${isOurs && narrow ? "Ocula" : r.method}</text>`;
        out += `<text class="ch-n" x="${pNumR}" y="${mid + 4}" text-anchor="end" font-size="${narrow ? 11.5 : 12}" font-weight="${isOurs ? 600 : 500}" fill="${isOurs ? C.oursInk : C.ink3}">${r.patches}</text>`;
        if (!narrow) {
          // patch counts never change between states, so a morph leaves these alone
          const pw = Math.max(3, (r.patches / P_MAX) * P_W).toFixed(1);
          out += from
            ? `<rect x="${pNumR + 10}" y="${mid - 3}" width="${pw}" height="6" rx="3" fill="${isOurs ? C.ours : "#c7c7cc"}"/>`
            : `<rect class="anim-bar" x="${pNumR + 10}" y="${mid - 3}" width="0" data-width="${pw}" height="6" rx="3" fill="${isOurs ? C.ours : "#c7c7cc"}" style="transition: width 700ms ${EASE} ${delay}"/>`;
        }
        const barGeo = !from
          ? `width="0" data-width="${bw.toFixed(1)}" style="transition: width 760ms ${EASE} ${delay}"`
          : p
            ? `width="${p.bw.toFixed(1)}" data-width="${bw.toFixed(1)}" style="transition: width ${MORPH_MS}ms ${EASE}"`
            : `width="${bw.toFixed(1)}" data-width="${bw.toFixed(1)}"`;
        out += `<rect class="anim-bar ch-bar" x="${x0}" y="${mid - barH / 2}" ${barGeo} height="${barH}" rx="${barH / 2 - 3}" fill="${isOurs ? C.ours : C.pruning}"/>`;

        // The value rides inside the bar end, where no gridline or the dense line can run through it
        // (both are drawn underneath the bars). A bar too short to hold it, which only happens on the
        // narrowest phones, puts it just past the end on a halo instead. On a fresh draw values fade
        // in as their bars land; in a morph they ride the bar end and count to the new value.
        const txt = r.val.toFixed(2);
        const vfs = narrow ? (isOurs ? 11.5 : 11) : (isOurs ? 13 : 12);
        const pad = narrow ? 7 : 9;
        const vy = (mid + vfs * 0.36).toFixed(1);
        const labelIn = bw >= valW(txt, vfs) + 2 * pad;
        const vx = labelIn ? x0 + bw - pad : x0 + bw + 6;
        let vCls = labelIn ? "" : isOurs ? " ch-halo-ours" : " ch-halo";
        let vAttr = "";
        let vTxt = txt;
        if (!from) {
          if (!prefersReduced) {
            vCls += " ch-val-intro";
            vAttr = ` style="opacity:0;transition:opacity 300ms ease ${delayMs + 460}ms"`;
          }
        } else if (p && p.labelIn === labelIn && Number.isFinite(p.val)) {
          vCls += " ch-glide";
          vAttr = ` style="transform: translateX(${(p.vx - vx).toFixed(1)}px)" data-from="${p.val}" data-to="${r.val}" data-final="${txt}"`;
          vTxt = p.val.toFixed(2);
        } else {
          vCls += " ch-swap";
        }
        out += `<text class="ch-n ch-val${vCls}" data-x="${vx.toFixed(1)}" data-in="${labelIn ? 1 : 0}" x="${vx.toFixed(1)}" y="${vy}"${labelIn ? ' text-anchor="end"' : ""} font-size="${vfs}" font-weight="${isOurs ? 700 : 600}" fill="${labelIn ? (isOurs ? "#ffffff" : C.ink) : (isOurs ? C.oursInk : C.ink)}"${vAttr}>${vTxt}</text>`;

        if (isOurs) {
          out += `<text class="ch-n" x="${dX}" y="${mid + 4.5}" text-anchor="end" font-size="${fs}" font-weight="600" fill="${C.ink4}">—</text>`;
        } else {
          // the paper's own Δ where it gives one (see data.js), else from the rounded values
          const d = typeof r.d === "number" ? r.d : Math.round((ours.val - r.val) * 100) / 100;
          const col = d > 0 ? C.pos : d < 0 ? C.neg : C.ink3;
          out += `<text class="ch-n${from ? " ch-swap" : ""}" x="${dX}" y="${mid + 4.5}" text-anchor="end" font-size="${narrow ? 12 : 13}" font-weight="600" fill="${col}">${fmtSigned(d, 2)}</text>`;
        }
        barIdx++;
        // rows keep their method as a key, so the next state can find and move them
        const dy = p ? p.y - yy : 0;
        const rCls = (isOurs ? "ch-row-ours" : "ch-row") + (from && !p ? " ch-enter" : Math.abs(dy) > 0.5 ? " ch-glide" : "");
        const rStyle = Math.abs(dy) > 0.5 ? ` style="transform: translateY(${dy.toFixed(1)}px)"` : "";
        return `<g class="${rCls}" data-key="${r.method}" data-y="${yy}"${rStyle}>${out}</g>`;
      }

      // Column heads
      svg += `<text class="ch-t" x="${pNumR}" y="${top - 12}" text-anchor="end" font-size="11" font-weight="600" fill="${C.ink4}">Patches</text>`;
      svg += `<text class="ch-t" x="${x0}" y="${top - 12}" font-size="11" font-weight="600" fill="${C.ink4}">${narrow ? "Accuracy" : "Accuracy (%)"}</text>`;
      svg += `<text class="ch-t" x="${dX}" y="${top - 12}" text-anchor="end" font-size="11" font-weight="600" fill="${C.ink4}">${narrow ? "Δ" : "Ocula Δ"}</text>`;
      // the dense reference glides to its new value when it had one on screen, else fades in
      const denseDx = from && showDense && from.refX !== null ? from.refX - refX : null;
      const denseCls = !from ? "" : denseDx !== null ? " ch-glide" : " ch-enter";
      const denseStyle = denseDx !== null ? ` style="transform: translateX(${denseDx.toFixed(1)}px)"` : "";
      if (showDense && !narrow) {
        const dTxt = meta.dense.toFixed(2);
        const count = denseDx !== null && Number.isFinite(from.dense) ? ` data-from="${from.dense}" data-to="${meta.dense}" data-pre="Dense · " data-final="Dense · ${dTxt}"` : "";
        svg += `<g class="ch-dense-head${denseCls}"${denseStyle}><text class="ch-n" x="${refX}" y="${top - 12}" text-anchor="middle" font-size="11" font-weight="600" fill="${C.ink3}"${count}>Dense · ${count ? from.dense.toFixed(2) : dTxt}</text></g>`;
      }

      // Ocula
      svg += `<rect x="${PX}" y="${y}" width="${W - 2 * PX}" height="${oursH}" rx="11" fill="rgba(44,110,226,0.065)"/>`;
      blockGrid(y, y + oursH);
      svg += row(ours, y, oursH);
      y += oursH;

      groups.forEach((g) => {
        svg += `<line x1="${PX}" y1="${y + 14}" x2="${W - PX}" y2="${y + 14}" stroke="${C.grid}" stroke-width="1"/>`;
        if (narrow) {
          svg += `<text class="ch-t" x="${nameX}" y="${y + 33}" font-size="12.5" font-weight="600" fill="${C.ink}">${g.name}</text>`;
          svg += `<text class="ch-t" x="${nameX}" y="${y + 49}" font-size="11.5" fill="${C.ink4}">${g.noteShort || g.note}</text>`;
        } else {
          svg += `<text class="ch-t" x="${nameX}" y="${y + 37}" font-size="12.5"><tspan font-weight="600" fill="${C.ink}">${g.name}</tspan><tspan dx="10" font-weight="400" fill="${C.ink4}">${g.note}</tspan></text>`;
        }
        y += headH;
        const y0 = y;
        g.rows.forEach((r) => {
          svg += row(r, y, rowH);
          y += rowH;
        });
        blockGrid(y0 + 2, y - 2);
      });

      // Axis
      y += 6;
      let axisSvg = "";
      for (let tv = minV; tv <= maxV + 1e-6; tv += tickStep) {
        axisSvg += `<text class="ch-n" x="${xs(tv)}" y="${y + 14}" text-anchor="middle" font-size="11" fill="${C.ink4}">${tv.toFixed(0)}</text>`;
      }
      const H = y + 22;
      // a new axis cannot morph from the old one, so its gridlines and ticks fade in instead
      const gridKey = `${minV}|${maxV}|${tickStep}|${H}`;
      const gridCls = from && from.grid !== gridKey ? ' class="ch-enter"' : "";

      benchSvgWrap.innerHTML =
        `<svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="${meta.name} accuracy by method family" data-grid="${gridKey}">` +
        `<g${gridCls}>${gridSvg}</g>` +
        (denseSvg ? `<g class="ch-dense${denseCls}" data-x="${refX}"${denseStyle}>${denseSvg}</g>` : "") +
        `${svg}<g${gridCls}>${axisSvg}</g></svg>`;

      const land = () => {
        benchSvgWrap.querySelectorAll(".anim-bar").forEach((el) => el.setAttribute("width", el.dataset.width));
        benchSvgWrap.querySelectorAll(".ch-glide").forEach((el) => { el.style.transform = "none"; });
        benchSvgWrap.querySelectorAll(".ch-val-intro").forEach((el) => { el.style.opacity = "1"; });
        if (from) countTexts(benchSvgWrap, benchCount);
      };
      if (prefersReduced) land();
      else requestAnimationFrame(() => requestAnimationFrame(land));

      // The card eases to its new height (a model switch drops or adds whole groups)
      if (prev && benchCard) {
        const h1 = benchCard.offsetHeight;
        if (Math.abs(h1 - h0) > 1) {
          benchCard.style.overflow = "hidden";
          benchHeightAnim = benchCard.animate([{ height: `${h0}px` }, { height: `${h1}px` }], { duration: MORPH_MS, easing: EASE });
          const done = () => { benchCard.style.overflow = ""; };
          benchHeightAnim.onfinish = done;
          benchHeightAnim.oncancel = done;
        }
      }
    }

    // Phones: the compact layout is drawn at the card's width, so redraw when that width changes
    let benchNarrowW = 0;
    if ("ResizeObserver" in window) {
      let rzT = 0;
      new ResizeObserver(() => {
        clearTimeout(rzT);
        rzT = setTimeout(() => {
          const w = Math.round(benchSvgWrap.clientWidth);
          const narrowNow = w < 640;
          if (narrowNow ? w !== benchNarrowW : benchNarrowW !== 0) renderBenchmarkChart();
        }, 120);
      }).observe(benchSvgWrap);
    }

    // Same row grammar as the accuracy chart: Ocula pinned and tinted, names left, a patch column,
    // and each value inside the end of its bar. Drawn at the card's own width, so its type keeps
    // the size of the accuracy chart's instead of scaling with the card.
    let effDrawnW = 0;
    function renderEfficiencyChart(animate) {
      if (!effSvgWrap) return;
      const order = ["ours", "uniform", "pruning", "dense"];
      const names = { ours: "Ocula (Ours)", uniform: "Uniform", pruning: "Token pruning", dense: "Dense Uniform" };
      const rows = order.map((t) => DATA.efficiency.find((d) => d.type === t)).filter(Boolean);
      const W = Math.max(300, Math.round(effSvgWrap.clientWidth || 438));
      effDrawnW = W;
      const narrow = W < 420;
      const nameX = narrow ? 8 : 12;
      const pNumR = narrow ? 128 : 160;    // right edge of the patch counts
      const x0 = narrow ? 140 : 182;
      const x1 = W - nameX;                // the longest bar stops as far from the edge as the names
      const fs = narrow ? 12.5 : 13;
      const top = 26, rowH = 40;
      const maxG = Math.max(...rows.map((d) => d.gflops));
      const H = top + rows.length * rowH + 4;
      const fade = animate && !prefersReduced;

      let svg = `<svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="Visual GFLOPs per frame pair">`;
      svg += `<text class="ch-t" x="${pNumR}" y="${top - 12}" text-anchor="end" font-size="11" font-weight="600" fill="${C.ink4}">Patches</text>`;
      svg += `<text class="ch-t" x="${x0}" y="${top - 12}" font-size="11" font-weight="600" fill="${C.ink4}">GFLOPs per frame pair</text>`;
      rows.forEach((d, idx) => {
        const y = top + idx * rowH;
        const mid = y + rowH / 2;
        const isOurs = d.type === "ours";
        const bw = Math.max(4, (d.gflops / maxG) * (x1 - x0));
        const barH = narrow ? (isOurs ? 22 : 18) : (isOurs ? 24 : 20);
        const delay = idx * 70;
        if (isOurs) svg += `<rect x="0" y="${y}" width="${W}" height="${rowH}" rx="11" fill="rgba(44,110,226,0.065)"/>`;
        svg += `<text class="ch-t" x="${nameX}" y="${mid + 4.5}" font-size="${fs}" font-weight="${isOurs ? 600 : 500}" fill="${isOurs ? C.ink : C.ink2}">${names[d.type]}</text>`;
        svg += `<text class="ch-n" x="${pNumR}" y="${mid + 4}" text-anchor="end" font-size="${narrow ? 11.5 : 12}" font-weight="${isOurs ? 600 : 500}" fill="${isOurs ? C.oursInk : C.ink3}">${d.patches}</text>`;
        svg += `<rect class="eff-bar" x="${x0}" y="${mid - barH / 2}" width="${animate ? 0 : bw.toFixed(1)}" data-width="${bw.toFixed(1)}" height="${barH}" rx="${barH / 2 - 3}" fill="${isOurs ? C.ours : C.pruning}" style="transition: width 820ms ${EASE} ${delay}ms"/>`;
        // As in the accuracy chart the value sits inside the bar end: white on Ocula, ink on grey.
        // A bar too short to hold it (only on the narrowest phones) puts it just past the end.
        // On a grow-in, values fade in as their bars land.
        const txt = d.gflops.toFixed(1);
        const vfs = narrow ? (isOurs ? 11.5 : 11) : (isOurs ? 13 : 12);
        const pad = narrow ? 6 : 9;
        const labelIn = bw >= valW(txt, vfs) + 2 * pad;
        const vx = labelIn ? x0 + bw - pad : x0 + bw + 6;
        const vCls = (labelIn ? "" : isOurs ? " ch-halo-ours" : " ch-halo") + (fade ? " ch-val-intro" : "");
        const vStyle = fade ? ` style="opacity:0;transition:opacity 300ms ease ${delay + 480}ms"` : "";
        const vFill = labelIn ? (isOurs ? "#ffffff" : C.ink) : (isOurs ? C.oursInk : C.ink);
        svg += `<text class="ch-n${vCls}" x="${vx.toFixed(1)}" y="${(mid + vfs * 0.36).toFixed(1)}"${labelIn ? ' text-anchor="end"' : ""} font-size="${vfs}" font-weight="${isOurs ? 700 : 600}" fill="${vFill}"${vStyle}>${txt}</text>`;
      });
      svg += `</svg>`;
      effSvgWrap.innerHTML = svg;
      if (animate) growBars(effSvgWrap, ".eff-bar", ["width"]);
    }

    // A new card width (a window resize, a phone turning) redraws the chart at that width
    if (effSvgWrap && "ResizeObserver" in window) {
      let effRzT = 0;
      new ResizeObserver(() => {
        clearTimeout(effRzT);
        effRzT = setTimeout(() => {
          const w = Math.round(effSvgWrap.clientWidth);
          if (w && Math.max(300, w) !== effDrawnW) renderEfficiencyChart(false);
        }, 120);
      }).observe(effSvgWrap);
    }

    let activeBudgetIdx = 1;
    const budCount = { raf: 0 };
    // Bars and Δ labels of the budget chart as currently drawn, mid-morph included
    function snapshotBudget() {
      const svg = budSvgWrap && budSvgWrap.querySelector("svg");
      if (!svg || prefersReduced) return null;
      return {
        bars: Array.from(svg.querySelectorAll(".bud-bar")).map((el) => ({ y: drawnOf(el, "y"), h: drawnOf(el, "height") })),
        labels: Array.from(svg.querySelectorAll(".bud-delta")).map((el) => ({
          y: +el.dataset.y + shiftOf(el, "y"),
          v: parseFloat(el.textContent.replace("−", "-"))
        }))
      };
    }

    function renderBudgetChart(bIdx, mode) {
      if (!budSvgWrap) return;
      const from = mode === "morph" ? snapshotBudget() : null;
      cancelAnimationFrame(budCount.raf);
      activeBudgetIdx = bIdx;
      budPills.forEach((p) => p.classList.toggle("active", Number(p.dataset.bidx) === bIdx));
      const setting = DATA.budgetSettings[bIdx];
      // where this card stands alone (single column), its height follows the takeaway smoothly
      const fillTakeaway = () => setTextSoft(budTakeaway, (el) => {
        el.textContent = "";
        if (setting.lead) {
          const b = document.createElement("strong");
          b.textContent = setting.lead;
          el.append(b, " ");
        }
        el.append(setting.takeaway);
      }, !!from);
      if (from) morphHeight(budTakeaway, fillTakeaway, 560);
      else fillTakeaway();

      const W = 540, H = 232;
      const padL = 32, padR = 8, padT = 30, padB = 32;
      const plotW = W - padL - padR;
      const plotH = H - padT - padB;
      const n = 8;
      const groupW = plotW / n;
      const baseY = padT + plotH;
      const lo = 20, span = 72;

      let svg = `<svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="Ocula versus fixed Center across eight benchmarks">`;
      svg += `<rect x="${W - 176}" y="5" width="9" height="9" rx="2.5" fill="${C.ours}"/>`;
      svg += `<text class="ch-t" x="${W - 162}" y="13" font-size="12" font-weight="600" fill="${C.ink}">Ocula</text>`;
      svg += `<rect x="${W - 96}" y="5" width="9" height="9" rx="2.5" fill="${C.pruning}"/>`;
      svg += `<text class="ch-t" x="${W - 82}" y="13" font-size="12" font-weight="500" fill="${C.ink2}">Center</text>`;

      [30, 50, 70, 90].forEach((val) => {
        const y = padT + plotH * (1 - (val - lo) / span);
        svg += `<line x1="${padL}" y1="${y}" x2="${W - padR}" y2="${y}" stroke="${C.grid}" stroke-width="1"/>`;
        svg += `<text class="ch-n" x="${padL - 8}" y="${y + 3.5}" text-anchor="end" font-size="11" fill="${C.ink4}">${val}</text>`;
      });

      const barW = 16;
      for (let i = 0; i < n; i++) {
        const cx = padL + groupW * (i + 0.5);
        const oVal = setting.ocula[i];
        const cVal = setting.center[i];
        const oH = Math.max(4, plotH * ((oVal - lo) / span));
        const cH = Math.max(4, plotH * ((cVal - lo) / span));
        const oY = baseY - oH;
        const cY = baseY - cH;

        // a fresh draw grows each pair from the baseline; a new setting morphs from the drawn heights
        const geo = (pb, yT, hT, dur, delay) => pb
          ? `y="${pb.y.toFixed(1)}" height="${pb.h.toFixed(1)}" data-y="${yT.toFixed(1)}" data-height="${hT.toFixed(1)}" style="transition: y ${MORPH_MS}ms ${EASE} ${i * 18}ms, height ${MORPH_MS}ms ${EASE} ${i * 18}ms"`
          : `y="${baseY}" height="0" data-y="${yT.toFixed(1)}" data-height="${hT.toFixed(1)}" style="transition: y ${dur}ms ${EASE} ${delay}ms, height ${dur}ms ${EASE} ${delay}ms"`;
        svg += `<rect class="bud-bar" x="${cx - barW - 1.5}" ${geo(from && from.bars[2 * i], cY, cH, 700, i * 34)} width="${barW}" rx="4" fill="${C.pruning}"/>`;
        svg += `<rect class="bud-bar" x="${cx + 1.5}" ${geo(from && from.bars[2 * i + 1], oY, oH, 740, i * 34 + 40)} width="${barW}" rx="4" fill="${C.ours}"/>`;

        // round to 0.01 first so float noise (e.g. 0.7499…) never flips the last digit
        const diff = Math.round((oVal - cVal) * 100) / 100;
        const dStr = fmtSigned(diff, 1);
        const dCol = diff > 0 ? C.pos : diff < 0 ? C.neg : C.ink3;
        const ly = Math.min(oY, cY) - 6;
        const pl = from && from.labels[i];
        const ride = pl && Number.isFinite(pl.v)
          ? ` class="ch-n bud-delta ch-glide" style="transform: translateY(${(pl.y - ly).toFixed(1)}px)" data-from="${pl.v}" data-to="${diff}" data-dec="1" data-signed="1" data-final="${dStr}"`
          : ` class="ch-n bud-delta"`;
        svg += `<text${ride} data-y="${ly.toFixed(1)}" x="${cx}" y="${ly.toFixed(1)}" text-anchor="middle" font-size="11" font-weight="600" fill="${dCol}">${ride.includes("data-from") ? fmtSigned(pl.v, 1) : dStr}</text>`;
        svg += `<text class="ch-t" x="${cx}" y="${H - 11}" text-anchor="middle" font-size="11" font-weight="500" fill="${C.ink3}">${DATA.budgetBenchShort[i]}</text>`;
      }

      svg += `</svg>`;
      budSvgWrap.innerHTML = svg;
      growBars(budSvgWrap, ".bud-bar", ["y", "height"]);
      if (from) {
        requestAnimationFrame(() => requestAnimationFrame(() => {
          budSvgWrap.querySelectorAll(".ch-glide").forEach((el) => { el.style.transform = "none"; });
          countTexts(budSvgWrap, budCount);
        }));
      }
    }

    budPills.forEach((p) => p.addEventListener("click", () => {
      const idx = Number(p.dataset.bidx);
      if (idx !== activeBudgetIdx) renderBudgetChart(idx, "morph");
    }));

    attachSegThumb(benchTabsEl, ".bench-tab");
    attachSegThumb(document.getElementById("bench-filter-seg"), ".seg-btn");
    attachSegThumb(document.getElementById("budget-setting-pills"), ".b-pill");

    renderBenchmarkChart();
    renderEfficiencyChart(false);
    renderBudgetChart(1);

    if (!prefersReduced) {
      const chartTriggers = [
        { el: document.getElementById("benchmark-chart-card"), armed: true, run: () => renderBenchmarkChart() },
        { el: document.getElementById("efficiency-chart-card"), armed: true, run: () => renderEfficiencyChart(true) },
        { el: document.getElementById("budget-chart-card"), armed: true, run: () => renderBudgetChart(activeBudgetIdx) }
      ].filter((t) => t.el);

      function checkChartsHysteresis() {
        const vh = window.innerHeight || 900;
        chartTriggers.forEach((t) => {
          const r = t.el.getBoundingClientRect();
          if (t.armed && r.top < vh * 0.84 && r.bottom > vh * 0.14) {
            t.armed = false;
            t.run();
          } else if (!t.armed && (r.top > vh + 140 || r.bottom < -140)) {
            t.armed = true;
          }
        });
      }

      let chartsQueued = false;
      window.addEventListener("scroll", () => {
        if (chartsQueued) return;
        chartsQueued = true;
        requestAnimationFrame(() => { chartsQueued = false; checkChartsHysteresis(); });
      }, { passive: true });
      checkChartsHysteresis();
    }
  })();

  /* ========================================================================
     5B. FILM — Grows toward the viewport as it scrolls in and starts playing
     muted; "Video" links jump here and play from the top with sound.
     ======================================================================== */
  (function initFilm() {
    const stage = document.getElementById("film-stage");
    const shell = document.getElementById("film-shell");
    const video = document.getElementById("film-video");
    if (!stage || !shell || !video) return;
    const toggle = document.getElementById("film-toggle");
    const muteBtn = document.getElementById("film-mute");
    const fsBtn = document.getElementById("film-fs");
    const ring = document.getElementById("film-ring");
    const links = document.querySelectorAll("[data-film-link]");
    const teaser = document.getElementById("hero-teaser");
    const bar = document.getElementById("navbar");

    const POSTER_T = 2.65; // the poster is this exact frame, so autoplay hands off invisibly
    const RING_C = 141.372;
    const conn = navigator.connection || {};
    const canAutoplay = !prefersReduced && !conn.saveData;

    let started = false; // has playback ever been set up
    let userPaused = false; // an explicit pause beats scroll-driven autoplay
    let holdUntil = 0; // ignore scroll-pausing while a "Video" link is scrolling us in
    let inView = false;
    let idleTimer = 0;
    let ringRaf = 0;

    /* ---------- state ---------- */
    const setState = (st) => {
      shell.dataset.state = st;
      toggle.setAttribute("aria-label", st === "playing" ? "Pause" : st === "ended" ? "Replay" : "Play");
    };
    const syncMuted = () => {
      shell.classList.toggle("is-muted", video.muted);
      muteBtn.setAttribute("aria-label", video.muted ? "Turn sound on" : "Mute");
    };
    const paintRing = () => {
      const d = video.duration || 78;
      const p = Math.min(1, (video.currentTime || 0) / d);
      ring.style.strokeDashoffset = (RING_C * (1 - p)).toFixed(2);
    };
    const ringLoop = () => {
      paintRing();
      if (!video.paused) ringRaf = requestAnimationFrame(ringLoop);
    };

    // Controls stay up while the film is a muted preview; once someone is
    // watching with sound they get out of the way after a moment of stillness.
    const wake = () => {
      shell.classList.remove("is-idle");
      clearTimeout(idleTimer);
      if (!video.paused && !video.muted) {
        idleTimer = setTimeout(() => shell.classList.add("is-idle"), 2400);
      }
    };

    const seek = (t) => {
      if (video.readyState >= 1) {
        try { video.currentTime = t; } catch (_) {}
      } else {
        video.addEventListener("loadedmetadata", () => {
          try { video.currentTime = t; } catch (_) {}
        }, { once: true });
      }
    };

    const play = () => {
      const p = video.play();
      if (p && p.catch) {
        p.catch(() => {
          if (!video.muted) {
            // Sound was refused by the autoplay policy: keep going without it
            video.muted = true;
            syncMuted();
            video.play().catch(() => setState("paused"));
          } else {
            setState("paused"); // e.g. Low Power Mode: fall back to a play button
          }
        });
      }
    };

    const autoStart = () => {
      if (!started) {
        started = true;
        seek(POSTER_T);
      }
      play();
    };

    const playFromTop = (withSound) => {
      started = true;
      userPaused = false;
      seek(0);
      if (withSound) video.muted = false;
      syncMuted();
      play();
    };

    /* ---------- media events ---------- */
    video.addEventListener("play", () => {
      setState("playing");
      cancelAnimationFrame(ringRaf);
      ringLoop();
      wake();
    });
    video.addEventListener("playing", () => {
      shell.classList.add("is-live");
      setState("playing");
    });
    video.addEventListener("pause", () => {
      if (video.ended) return;
      setState("paused");
      shell.classList.remove("is-idle");
      clearTimeout(idleTimer);
      paintRing();
    });
    video.addEventListener("ended", () => {
      setState("ended");
      shell.classList.remove("is-idle");
      clearTimeout(idleTimer);
      paintRing();
      const fsEl = document.fullscreenElement || document.webkitFullscreenElement;
      if (fsEl === video) (document.exitFullscreen || document.webkitExitFullscreen).call(document);
    });
    video.addEventListener("seeked", paintRing);
    video.addEventListener("volumechange", () => { syncMuted(); wake(); });

    /* ---------- controls ---------- */
    toggle.addEventListener("click", (e) => {
      e.stopPropagation();
      const st = shell.dataset.state;
      if (st === "ended") playFromTop(false);
      else if (video.paused) { userPaused = false; started ? play() : autoStart(); }
      else { userPaused = true; video.pause(); }
    });
    muteBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      video.muted = !video.muted;
      syncMuted();
      if (!video.muted && video.paused && shell.dataset.state !== "ended") {
        userPaused = false;
        started ? play() : autoStart();
      }
    });
    fsBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      if (video.requestFullscreen) video.requestFullscreen().catch(() => {});
      else if (video.webkitRequestFullscreen) video.webkitRequestFullscreen();
      else if (video.webkitEnterFullscreen) video.webkitEnterFullscreen();
      if (video.paused && shell.dataset.state !== "ended") { userPaused = false; started ? play() : autoStart(); }
    });
    // Native controls only while the film owns the whole screen
    const onFs = () => {
      video.controls = (document.fullscreenElement || document.webkitFullscreenElement) === video;
      syncMuted();
    };
    document.addEventListener("fullscreenchange", onFs);
    document.addEventListener("webkitfullscreenchange", onFs);

    // Tapping the picture: first tap turns the sound on, after that it pauses/plays
    shell.addEventListener("click", (e) => {
      if (e.target.closest(".film-ctrl")) return;
      const st = shell.dataset.state;
      if (st === "ended") { playFromTop(!video.muted); return; }
      if (video.muted) {
        video.muted = false;
        syncMuted();
        if (video.paused) { userPaused = false; started ? play() : autoStart(); }
        wake();
        return;
      }
      if (video.paused) { userPaused = false; started ? play() : autoStart(); }
      else { userPaused = true; video.pause(); }
    });
    shell.addEventListener("pointermove", wake);
    shell.addEventListener("pointerleave", () => {
      if (video.paused || video.muted) return;
      clearTimeout(idleTimer);
      idleTimer = setTimeout(() => shell.classList.add("is-idle"), 600);
    });
    shell.addEventListener("keydown", (e) => {
      if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
        e.preventDefault();
        const d = video.duration || 78;
        video.currentTime = Math.max(0, Math.min(d, video.currentTime + (e.key === "ArrowRight" ? 5 : -5)));
        wake();
      }
    });

    /* ---------- "Video" links: jump here and play from the top with sound ---------- */
    const scrollToFilm = () => {
      const vh = window.innerHeight || 900;
      const barH = bar ? bar.offsetHeight : 0;
      const r = stage.getBoundingClientRect();
      const gap = Math.max(0, (vh - barH - r.height) / 2);
      const top = window.scrollY + r.top - barH - gap;
      window.scrollTo({ top: Math.max(0, top), behavior: prefersReduced ? "auto" : "smooth" });
    };
    links.forEach((a) =>
      a.addEventListener("click", (e) => {
        e.preventDefault();
        holdUntil = performance.now() + 1800;
        playFromTop(true); // inside the click, so browsers allow sound
        scrollToFilm();
        // If the scroll was interrupted before the film arrived, don't keep playing off-screen
        setTimeout(() => { if (!inView && !video.paused) video.pause(); }, 1900);
      })
    );

    /* ---------- scroll: autoplay in view, pause out of view ---------- */
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(
        (entries) => {
          entries.forEach((en) => {
            const r = en.intersectionRatio;
            const fs = document.fullscreenElement || document.webkitFullscreenElement;
            if (r >= 0.55) {
              inView = true;
              if (canAutoplay && video.paused && !userPaused && shell.dataset.state !== "ended") autoStart();
            } else if (r < 0.3) {
              inView = false;
              if (!video.paused && !fs && performance.now() > holdUntil) video.pause();
            }
          });
        },
        { threshold: [0, 0.3, 0.55, 0.8] }
      ).observe(stage);

      // Start buffering a little before it arrives, but never before the page itself
      // has finished loading (the film sits right under the hero and would otherwise
      // compete with the teaser images for bandwidth).
      const armPreload = () =>
        new IntersectionObserver(
          (entries, obs) => {
            if (entries.some((en) => en.isIntersecting)) {
              video.preload = "auto";
              obs.disconnect();
            }
          },
          { rootMargin: "0px 0px 50% 0px" }
        ).observe(stage);
      if (document.readyState === "complete") armPreload();
      else window.addEventListener("load", armPreload, { once: true });
    }

    /* ---------- scroll-linked growth ---------- */
    let sCur = null;
    let sRaf = 0;
    let sLastT = 0;
    const targetScale = () => {
      const vh = window.innerHeight || 900;
      const r = stage.getBoundingClientRect(); // stage itself is never transformed
      const ref = teaser ? teaser.getBoundingClientRect().width : r.width;
      const s0 = Math.max(0.72, Math.min(0.94, ref / r.width));
      const barH = bar ? bar.offsetHeight : 0;
      const settled = barH + Math.max(0, (vh - barH - r.height) / 2); // top when centred
      const p = Math.max(0, Math.min(1, (vh - r.top) / Math.max(1, vh - settled)));
      const e = p * p * (3 - 2 * p); // smoothstep
      return s0 + (1 - s0) * e;
    };
    const stepScale = (ts) => {
      sRaf = 0;
      const now = typeof ts === "number" ? ts : performance.now();
      const k = lerpFactor(0.2, sLastT ? now - sLastT : 1000 / 60);
      sLastT = now;
      const tgt = targetScale();
      sCur = sCur == null ? tgt : sCur + (tgt - sCur) * k;
      if (Math.abs(tgt - sCur) < 0.0005) sCur = tgt;
      shell.style.setProperty("--film-s", sCur.toFixed(4));
      const moving = sCur !== tgt;
      shell.classList.toggle("is-scrolling", moving);
      if (moving) sRaf = requestAnimationFrame(stepScale);
      else sLastT = 0;
    };
    const kickScale = () => { if (!sRaf) sRaf = requestAnimationFrame(stepScale); };
    if (!prefersReduced) {
      window.addEventListener("scroll", kickScale, { passive: true });
      window.addEventListener("resize", kickScale);
      stepScale();
    }

    if (!canAutoplay) setState("paused"); // show the play button up front
    syncMuted();
    paintRing();
  })();

  /* ========================================================================
     6. CITATION — One-Click Copy BibTeX
     ======================================================================== */
  (function initCite() {
    const copyBtn = document.getElementById("copy-bibtex-btn");
    const copyLbl = document.getElementById("copy-bibtex-label");
    const bib = document.getElementById("bibtex-block");
    if (copyBtn && bib) {
      copyBtn.addEventListener("click", async () => {
        try {
          await navigator.clipboard.writeText(bib.textContent);
        } catch (_) {
          // Older browsers / insecure contexts: copy from an off-screen field (no scroll jump)
          const ta = document.createElement("textarea");
          ta.value = bib.textContent;
          ta.setAttribute("readonly", "");
          ta.style.cssText = "position:fixed;top:0;left:0;width:1px;height:1px;opacity:0;pointer-events:none;";
          document.body.appendChild(ta);
          ta.select();
          try { document.execCommand("copy"); } catch (_) {}
          document.body.removeChild(ta);
        }
        swapLabel("Copied");
        copyBtn.classList.add("is-copied");
        if (!prefersReduced) {
          bib.classList.remove("is-flash");
          void bib.offsetWidth; // restart the wash on a repeat click
          bib.classList.add("is-flash");
        }
        clearTimeout(copyBtn._t);
        copyBtn._t = setTimeout(() => {
          swapLabel("Copy");
          copyBtn.classList.remove("is-copied");
        }, 1800);
      });
      bib.addEventListener("animationend", () => bib.classList.remove("is-flash"));
    }

    // The button glides to the new label's width (it sits at the row's right edge) as the word rises in
    let labelAnims = [];
    function swapLabel(text) {
      if (copyLbl.textContent === text) return;
      if (prefersReduced || !copyBtn.animate) {
        copyLbl.textContent = text;
        return;
      }
      const w0 = copyBtn.getBoundingClientRect().width;
      labelAnims.forEach((a) => a.cancel());
      copyLbl.textContent = text;
      const w1 = copyBtn.getBoundingClientRect().width;
      labelAnims = [
        copyBtn.animate([{ width: `${w0}px` }, { width: `${w1}px` }], { duration: 380, easing: "cubic-bezier(0.32, 0.72, 0, 1)" }),
        copyLbl.animate([{ opacity: 0, transform: "translateY(4px)" }, { opacity: 1, transform: "none" }], { duration: 300, easing: "cubic-bezier(0.22, 1, 0.36, 1)" })
      ];
    }
  })();
})();
