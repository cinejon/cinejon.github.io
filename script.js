/* ==========================================================
   Jon Aldrich Laredo — site script
   Shared by the homepage and the gallery page, so every
   feature checks that its elements exist before running.

   Performance notes
   - One rAF-throttled scroll handler does all scroll work.
   - Nothing writes styles to <html> on scroll (that forced
     a whole-page style recalculation every frame).
   - Layout values (page height, slider rects) are cached
     and refreshed only on resize.
   - Animations pause when off-screen or in a hidden tab.
========================================================== */

const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;


/* ---------- Cinematic intro ----------
   Hides as soon as the page is usable and the intro has
   played, instead of waiting for every image to download. */

(() => {

    const loader = document.getElementById("loader");

    if (!loader) return;

    const MIN_SHOW = reduceMotion ? 300 : 1400;   // intro animation length
    const MAX_SHOW = 3500;                         // never block longer than this

    document.documentElement.style.overflow = "hidden";

    let done = false;

    function hide() {

        if (done) return;

        done = true;

        loader.classList.add("hide");

        document.documentElement.style.overflow = "";

        // Remove it from the page once the fade has finished.
        setTimeout(() => loader.remove(), 1000);

    }

    function whenReady() {

        const wait = Math.max(0, MIN_SHOW - performance.now());

        setTimeout(hide, wait);

    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", whenReady, { once: true });
    } else {
        whenReady();
    }

    setTimeout(hide, MAX_SHOW);

})();


/* ---------- Scroll reveals ---------- */

(() => {

    const items = document.querySelectorAll(".hidden, .reveal");

    if (!items.length) return;

    const observer = new IntersectionObserver((entries) => {

        entries.forEach((entry) => {

            if (!entry.isIntersecting) return;

            const el = entry.target;

            el.classList.add("show");

            // One-time shimmer for the Featured Color Grades heading.
            if (el.classList.contains("shimmer-title") && !el.classList.contains("shine")) {
                setTimeout(() => el.classList.add("shine"), 200);
            }

            // Each element only reveals once, so stop watching it.
            observer.unobserve(el);

        });

    }, { rootMargin: "0px 0px -8% 0px" });

    items.forEach((el) => observer.observe(el));

})();


/* ---------- Before / after sliders ----------
   Pointer events cover mouse, touch and pen in one path.
   Pointer capture keeps the drag going even if the finger
   leaves the handle, and updates are batched per frame. */

document.querySelectorAll(".comparison").forEach((comparison) => {

    const after = comparison.querySelector(".after-img");
    const line = comparison.querySelector(".slider-line");
    const handle = comparison.querySelector(".slider-handle");

    if (!after || !line || !handle) return;

    let rect = null;
    let pendingX = null;
    let frame = 0;
    let activeId = null;

    function render() {

        frame = 0;

        if (pendingX === null || !rect) return;

        const position = Math.max(0, Math.min(pendingX - rect.left, rect.width));
        const percent = (position / rect.width) * 100;

        after.style.clipPath = `inset(0 ${100 - percent}% 0 0)`;
        line.style.left = percent + "%";
        handle.style.left = percent + "%";

    }

    function queue(x) {

        pendingX = x;

        if (!frame) frame = requestAnimationFrame(render);

    }

    function start(e) {

        if (e.pointerType === "mouse" && e.button !== 0) return;

        e.preventDefault();

        activeId = e.pointerId;

        rect = comparison.getBoundingClientRect();   // read layout once per drag

        e.currentTarget.setPointerCapture(e.pointerId);

        queue(e.clientX);

    }

    function move(e) {

        if (e.pointerId !== activeId) return;

        queue(e.clientX);

    }

    function end(e) {

        if (e.pointerId !== activeId) return;

        activeId = null;

    }

    [handle, line].forEach((el) => {

        el.addEventListener("pointerdown", start);
        el.addEventListener("pointermove", move);
        el.addEventListener("pointerup", end);
        el.addEventListener("pointercancel", end);

    });

});


/* ---------- Mobile navigation ---------- */

(() => {

    const hamburger = document.getElementById("hamburger");
    const navLinks = document.getElementById("nav-links");

    if (!hamburger || !navLinks) return;

    function setOpen(open) {

        navLinks.classList.toggle("active", open);
        hamburger.classList.toggle("active", open);
        hamburger.setAttribute("aria-expanded", String(open));

    }

    hamburger.addEventListener("click", () => {
        setOpen(!navLinks.classList.contains("active"));
    });

    navLinks.querySelectorAll("a").forEach((link) => {
        link.addEventListener("click", () => setOpen(false));
    });

    document.addEventListener("keydown", (e) => {
        if (e.key === "Escape") setOpen(false);
    });

})();


/* ---------- Social dock (tap to open on touch screens) ---------- */

(() => {

    const dock = document.querySelector(".social-dock");
    const toggle = dock ? dock.querySelector(".social-toggle") : null;

    if (!toggle) return;

    toggle.setAttribute("aria-expanded", "false");

    toggle.addEventListener("click", (e) => {

        e.stopPropagation();

        const open = dock.classList.toggle("open");

        toggle.setAttribute("aria-expanded", String(open));

    });

    document.addEventListener("click", (e) => {

        if (!dock.contains(e.target)) {
            dock.classList.remove("open");
            toggle.setAttribute("aria-expanded", "false");
        }

    });

})();


/* ---------- Portfolio slideshow ----------
   Only cycles while the card is on screen and the tab is visible. */

(() => {

    const slideshow = document.querySelector(".portfolio-slideshow");

    if (!slideshow) return;

    const slides = slideshow.querySelectorAll(".slide");

    if (slides.length < 2) return;

    let current = 0;
    let timer = 0;
    let visible = false;

    function next() {

        slides[current].classList.remove("active");

        current = (current + 1) % slides.length;

        slides[current].classList.add("active");

    }

    function update() {

        const shouldRun = visible && !document.hidden && !reduceMotion;

        if (shouldRun && !timer) timer = setInterval(next, 6000);

        if (!shouldRun && timer) {
            clearInterval(timer);
            timer = 0;
        }

    }

    new IntersectionObserver(([entry]) => {

        visible = entry.isIntersecting;

        update();

    }).observe(slideshow);

    document.addEventListener("visibilitychange", update);

})();


/* ---------- Portfolio card spotlight (mouse only) ---------- */

if (finePointer) {

    document.querySelectorAll(".portfolio-card").forEach((card) => {

        let rect = null;
        let frame = 0;
        let x = 0, y = 0;

        card.addEventListener("pointerenter", () => {
            rect = card.getBoundingClientRect();
        });

        card.addEventListener("pointermove", (e) => {

            if (!rect) rect = card.getBoundingClientRect();

            x = e.clientX - rect.left;
            y = e.clientY - rect.top;

            if (frame) return;

            frame = requestAnimationFrame(() => {

                frame = 0;

                card.style.setProperty("--x", `${x}px`);
                card.style.setProperty("--y", `${y}px`);

            });

        });

        card.addEventListener("pointerleave", () => { rect = null; });

    });

}


/* ---------- Unified scroll work ----------
   Nav state, hero parallax and the progress bar all run
   in a single animation frame per scroll. */

(() => {

    const nav = document.querySelector("nav");
    const hero = document.querySelector(".hero");
    const heroContent = hero ? hero.querySelector(".hero-content") : null;
    const progressBar = document.querySelector(".scroll-progress");

    let maxScroll = 1;
    let viewH = window.innerHeight;
    let ticking = false;
    let navScrolled = null;
    let heroWasActive = true;

    function measure() {

        viewH = window.innerHeight;
        maxScroll = Math.max(1, document.documentElement.scrollHeight - viewH);

    }

    function update() {

        ticking = false;

        const y = window.scrollY;

        // Nav background: only touch the DOM when the state flips.
        if (nav) {

            const scrolled = y > 50;

            if (scrolled !== navScrolled) {
                nav.classList.toggle("scrolled", scrolled);
                navScrolled = scrolled;
            }

        }

        // Hero parallax: only while the hero is on screen.
        if (hero && heroContent && !reduceMotion) {

            if (y <= viewH) {

                hero.style.setProperty("--hero-offset", `${(y * .22).toFixed(1)}px`);
                heroContent.style.transform = `translate3d(0, ${(y * .35).toFixed(1)}px, 0)`;
                heroContent.style.opacity = Math.max(0, 1 - y / 700).toFixed(3);

                heroWasActive = true;

            } else if (heroWasActive) {

                // Settle the final state once, then stop writing.
                heroContent.style.opacity = "0";
                heroWasActive = false;

            }

        }

        // Progress bar: a transform on its own layer, no page restyle.
        if (progressBar) {
            progressBar.style.transform = `scaleX(${Math.min(1, y / maxScroll).toFixed(4)})`;
        }

    }

    function onScroll() {

        if (ticking) return;

        ticking = true;

        requestAnimationFrame(update);

    }

    measure();
    update();

    window.addEventListener("scroll", onScroll, { passive: true });

    let resizeTimer = 0;

    window.addEventListener("resize", () => {

        clearTimeout(resizeTimer);

        resizeTimer = setTimeout(() => {
            measure();
            update();
        }, 150);

    }, { passive: true });

    // Page height changes as images load; re-measure when that happens.
    window.addEventListener("load", () => { measure(); update(); });

    if ("ResizeObserver" in window) {
        new ResizeObserver(() => measure()).observe(document.body);
    }

})();


/* ==========================================================
   HALFTONE MOTION BACKGROUND
   A grid of soft dots whose size follows a slowly flowing
   pattern, over drifting, shape-shifting grey blobs. Dots
   swell a little around the cursor, and the pattern rolls
   upward as you scroll.

   Drawn by the GPU with a WebGL shader, so the browser's
   main thread (scrolling, clicks, sliders) stays free.
   Falls back to a lighter 2D canvas if WebGL is missing.
   Runs at 30fps (24fps on phones / low-power devices), and
   stops while the hero covers the screen or the tab is hidden.
========================================================== */

(() => {

    const canvas = document.getElementById("flow-bg");

    if (!canvas) return;

    /* ----- Look settings ----- */

    const TONE = [118 / 255, 108 / 255, 98 / 255];   // warm grey
    const DOT_ALPHA = .34;          // raise for stronger dots (desktop)
    const DOT_ALPHA_MOBILE = .22;
    const SHAPE_ALPHA = .055;       // raise for stronger grey shapes

    // Soft grey shapes (in screen fractions).
    const shapes = [
        { x: .80, y: .10, r: .28, sp: .55, seed: 1 },
        { x: .32, y: .48, r: .20, sp: .75, seed: 2 },
        { x: .66, y: .80, r: .24, sp: .45, seed: 3 },
        { x: .08, y: .95, r: .18, sp: .65, seed: 4 }
    ];

    // Open areas where the dots fade out, like light washing over them.
    const clears = [
        { x: .50, y: .45, r: .16, sp: .40, seed: 5 },
        { x: .18, y: .22, r: .10, sp: .60, seed: 6 },
        { x: .86, y: .62, r: .12, sp: .50, seed: 7 }
    ];

    /* ----- Shared state ----- */

    const lowPower =
        (navigator.hardwareConcurrency || 8) <= 4 ||
        (navigator.deviceMemory || 8) <= 4;

    let w = 0, h = 0, dpr = 1, S = 1;
    let gap = 14, maxR = 2.8, dotAlpha = DOT_ALPHA;
    let frameInterval = 33;

    const pointer = { x: -9999, y: -9999, tx: -9999, ty: -9999 };

    function drift(b, t) {

        return [
            (b.x + Math.sin(t * b.sp + b.seed * 1.7) * .09) * w,
            (b.y + Math.cos(t * b.sp * .8 + b.seed) * .07) * h
        ];

    }

    function measure() {

        w = window.innerWidth;
        h = window.innerHeight;
        S = Math.max(w, h);

        const small = w < 768;

        gap = small ? 16 : 14;
        maxR = gap * (small ? .16 : .2);
        dotAlpha = small ? DOT_ALPHA_MOBILE : DOT_ALPHA;
        frameInterval = (small || lowPower) ? 42 : 33;

    }

    /* ----- GPU renderer ----- */

    function createGL() {

        const gl = canvas.getContext("webgl", {
            alpha: true,
            premultipliedAlpha: true,
            antialias: false,
            depth: false,
            stencil: false,
            powerPreference: "low-power"
        });

        if (!gl) return null;

        const vert = `
            attribute vec2 a;
            void main() { gl_Position = vec4(a, 0.0, 1.0); }
        `;

        const frag = `
            precision highp float;

            uniform vec2  uSize;      // CSS px
            uniform float uDpr;
            uniform float uT;
            uniform float uScroll;
            uniform vec2  uPointer;   // CSS px, far away when unused
            uniform float uGap;
            uniform float uMaxR;
            uniform float uDotA;
            uniform float uShapeA;
            uniform vec3  uTone;
            uniform vec3  uClear[3];  // x, y, r^2
            uniform vec4  uShape[4];  // x, y, R, seed

            void main() {

                vec2 p = vec2(gl_FragCoord.x, uSize.y * uDpr - gl_FragCoord.y) / uDpr;

                // Grey shapes: wobbly circles, overlapping like layered paper.
                float shapeA = 0.0;

                for (int i = 0; i < 4; i++) {

                    vec2 d = p - uShape[i].xy;
                    float a = atan(d.y, d.x);
                    float s = uShape[i].w;

                    float R = uShape[i].z * (1.0
                        + 0.16 * sin(a * 2.0 + uT * 0.9 + s)
                        + 0.09 * sin(a * 3.0 - uT * 0.7 + s * 2.0)
                        + 0.05 * sin(a * 5.0 + uT * 1.3 + s * 3.0));

                    float cov = clamp((R - length(d)) * uDpr + 0.5, 0.0, 1.0);

                    shapeA = shapeA + uShapeA * cov * (1.0 - shapeA);
                }

                // Nearest dot centre on a staggered grid.
                float row = floor((p.y - uGap * 0.5) / uGap + 0.5);
                float cy = uGap * 0.5 + row * uGap;
                float off = mod(row, 2.0) * uGap * 0.5;
                float cx = floor((p.x - off) / uGap + 0.5) * uGap + off;

                float fy = cy + uScroll;

                float v = 0.50
                    + 0.34 * sin(cx * 0.0042 + uT * 1.3) * cos(fy * 0.0048 - uT)
                    + 0.24 * sin((cx + fy) * 0.0026 - uT * 0.7);

                for (int i = 0; i < 3; i++) {
                    vec2 d = vec2(cx, cy) - uClear[i].xy;
                    v -= 1.15 * exp(-dot(d, d) / uClear[i].z);
                }

                vec2 dp = vec2(cx, cy) - uPointer;
                v += 0.55 * exp(-dot(dp, dp) / 22500.0);

                float r = min(v, 1.0) * uMaxR;
                float dotCov = v > 0.06
                    ? clamp((r - distance(p, vec2(cx, cy))) * uDpr + 0.5, 0.0, 1.0)
                    : 0.0;

                float dotA = uDotA * dotCov;

                float A = dotA + shapeA * (1.0 - dotA);

                gl_FragColor = vec4(uTone * A, A);   // premultiplied
            }
        `;

        function compile(type, src) {

            const sh = gl.createShader(type);

            gl.shaderSource(sh, src);
            gl.compileShader(sh);

            if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
                gl.deleteShader(sh);
                return null;
            }

            return sh;

        }

        const vs = compile(gl.VERTEX_SHADER, vert);
        const fs = compile(gl.FRAGMENT_SHADER, frag);

        if (!vs || !fs) return null;

        const prog = gl.createProgram();

        gl.attachShader(prog, vs);
        gl.attachShader(prog, fs);
        gl.linkProgram(prog);

        if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;

        gl.useProgram(prog);

        // One triangle that covers the whole screen.
        const buf = gl.createBuffer();

        gl.bindBuffer(gl.ARRAY_BUFFER, buf);
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);

        const loc = gl.getAttribLocation(prog, "a");

        gl.enableVertexAttribArray(loc);
        gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

        const U = {};

        ["uSize", "uDpr", "uT", "uScroll", "uPointer", "uGap", "uMaxR",
         "uDotA", "uShapeA", "uTone", "uClear", "uShape"].forEach((n) => {
            U[n] = gl.getUniformLocation(prog, n);
        });

        const clearBuf = new Float32Array(9);
        const shapeBuf = new Float32Array(16);

        return {

            resize() {

                dpr = Math.min(window.devicePixelRatio || 1, 1.5);

                canvas.width = Math.round(w * dpr);
                canvas.height = Math.round(h * dpr);

                gl.viewport(0, 0, canvas.width, canvas.height);

                gl.uniform2f(U.uSize, w, h);
                gl.uniform1f(U.uDpr, dpr);
                gl.uniform1f(U.uGap, gap);
                gl.uniform1f(U.uMaxR, maxR);
                gl.uniform1f(U.uDotA, dotAlpha);
                gl.uniform1f(U.uShapeA, SHAPE_ALPHA);
                gl.uniform3fv(U.uTone, TONE);

            },

            draw(t, scroll) {

                clears.forEach((c, i) => {
                    const [x, y] = drift(c, t * 1.2);
                    clearBuf[i * 3] = x;
                    clearBuf[i * 3 + 1] = y;
                    clearBuf[i * 3 + 2] = (c.r * S) ** 2;
                });

                shapes.forEach((s, i) => {
                    const [x, y] = drift(s, t);
                    shapeBuf[i * 4] = x;
                    shapeBuf[i * 4 + 1] = y;
                    shapeBuf[i * 4 + 2] = s.r * S;
                    shapeBuf[i * 4 + 3] = s.seed;
                });

                gl.uniform1f(U.uT, t);
                gl.uniform1f(U.uScroll, scroll);
                gl.uniform2f(U.uPointer, pointer.x, pointer.y);
                gl.uniform3fv(U.uClear, clearBuf);
                gl.uniform4fv(U.uShape, shapeBuf);

                gl.drawArrays(gl.TRIANGLES, 0, 3);

            }

        };

    }

    /* ----- 2D fallback (lighter: lower resolution, fewer frames) ----- */

    function create2D() {

        const ctx = canvas.getContext("2d");

        if (!ctx) return null;

        const tone = TONE.map((c) => Math.round(c * 255)).join(", ");

        return {

            resize() {

                dpr = 1;

                canvas.width = w;
                canvas.height = h;

                frameInterval = Math.max(frameInterval, 66);   // ~15fps

            },

            draw(t, scroll) {

                ctx.clearRect(0, 0, w, h);

                ctx.fillStyle = `rgba(${tone}, ${SHAPE_ALPHA})`;

                for (const s of shapes) {

                    const [cx, cy] = drift(s, t);
                    const R = s.r * S;

                    ctx.beginPath();

                    for (let i = 0; i <= 32; i++) {

                        const a = (i / 32) * Math.PI * 2;
                        const r = R * (1 + .16 * Math.sin(a * 2 + t * .9 + s.seed)
                                         + .09 * Math.sin(a * 3 - t * .7 + s.seed * 2)
                                         + .05 * Math.sin(a * 5 + t * 1.3 + s.seed * 3));

                        ctx.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);

                    }

                    ctx.fill();

                }

                const cl = clears.map((c) => {
                    const [x, y] = drift(c, t * 1.2);
                    return [x, y, (c.r * S) ** 2];
                });

                ctx.fillStyle = `rgba(${tone}, ${dotAlpha})`;
                ctx.beginPath();

                let row = 0;

                for (let y = gap / 2; y < h + gap; y += gap, row++) {

                    const fy = y + scroll;
                    const off = row % 2 ? gap / 2 : 0;

                    for (let x = off; x < w + gap; x += gap) {

                        let v = .5
                            + .34 * Math.sin(x * .0042 + t * 1.3) * Math.cos(fy * .0048 - t)
                            + .24 * Math.sin((x + fy) * .0026 - t * .7);

                        for (const [cx, cy, r2] of cl) {
                            const dx = x - cx, dy = y - cy;
                            v -= 1.15 * Math.exp(-(dx * dx + dy * dy) / r2);
                        }

                        if (v <= .06) continue;

                        const r = Math.min(v, 1) * maxR;

                        ctx.moveTo(x + r, y);
                        ctx.arc(x, y, r, 0, Math.PI * 2);

                    }

                }

                ctx.fill();

            }

        };

    }

    measure();

    const renderer = createGL() || create2D();

    if (!renderer) return;

    renderer.resize();

    function render(time) {

        pointer.x += (pointer.tx - pointer.x) * .12;
        pointer.y += (pointer.ty - pointer.y) * .12;

        renderer.draw(time * .00022, window.scrollY * .25);

    }

    /* ----- Loop ----- */

    let running = false;
    let last = 0;

    function loop(time) {

        if (!running) return;

        requestAnimationFrame(loop);

        if (time - last < frameInterval) return;

        last = time;

        // The hero photo covers the canvas at the very top.
        if (window.scrollY > 2) render(time);

    }

    function start() {

        if (running || reduceMotion) return;

        running = true;

        requestAnimationFrame(loop);

    }

    function stop() { running = false; }

    let resizeTimer = 0;

    window.addEventListener("resize", () => {

        clearTimeout(resizeTimer);

        resizeTimer = setTimeout(() => {

            measure();
            renderer.resize();

            if (reduceMotion) render(0);

        }, 150);

    }, { passive: true });

    // Cursor swell is a mouse-only nicety; skip it on touch.
    if (finePointer) {

        window.addEventListener("pointermove", (e) => {

            if (pointer.x < -5000) {
                pointer.x = e.clientX;
                pointer.y = e.clientY;
            }

            pointer.tx = e.clientX;
            pointer.ty = e.clientY;

        }, { passive: true });

        document.documentElement.addEventListener("pointerleave", () => {

            pointer.tx = pointer.x = -9999;
            pointer.ty = pointer.y = -9999;

        });

    }

    document.addEventListener("visibilitychange", () => {
        document.hidden ? stop() : start();
    });

    if (reduceMotion) {

        render(0);

        // The still version follows scroll, cheaply.
        let queued = false;

        window.addEventListener("scroll", () => {

            if (queued) return;

            queued = true;

            requestAnimationFrame(() => {
                queued = false;
                render(0);
            });

        }, { passive: true });

    } else {

        start();

    }

})();

const reducePageMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

document.querySelectorAll("a[href]").forEach((link) => {

    link.addEventListener("click", (e) => {

        const url = new URL(link.href, location.href);

        // Let the browser handle new tabs, downloads, other sites, etc.
        if (
            reducePageMotion ||
            e.defaultPrevented ||
            e.button !== 0 ||
            e.metaKey || e.ctrlKey || e.shiftKey || e.altKey ||
            link.target === "_blank" ||
            link.hasAttribute("download") ||
            url.origin !== location.origin
        ) return;

        // Same page (like "#about" or "#"): just scroll, no fade.
        if (url.pathname === location.pathname && url.search === location.search) return;

        e.preventDefault();

        document.body.classList.add("page-leaving");

        setTimeout(() => { location.href = url.href; }, 250);

    });

});

// Coming back with the Back button: the page can be restored mid-fade, so show it again.
window.addEventListener("pageshow", (e) => {

    if (e.persisted) document.body.classList.remove("page-leaving");

});