// Scroll Animation
const observer = new IntersectionObserver((entries) => {

    entries.forEach((entry) => {

        if (!entry.isIntersecting) return;

        entry.target.classList.add("show");

        // One-time shimmer for the Featured Color Grades heading
        if (
            entry.target.classList.contains("shimmer-title") &&
            !entry.target.classList.contains("shine")
        ) {

            setTimeout(() => {

                entry.target.classList.add("shine");

            }, 200);

        }

    });

});

document
    .querySelectorAll(".hidden, .reveal")
    .forEach((el) => observer.observe(el));


// Before / After Slider
document.querySelectorAll(".comparison").forEach((comparison) => {

    const after = comparison.querySelector(".after-img");
    const line = comparison.querySelector(".slider-line");
    const handle = comparison.querySelector(".slider-handle");

    let dragging = false;

    function updateSlider(x){

        const rect = comparison.getBoundingClientRect();

        let position = x - rect.left;

        position = Math.max(0, Math.min(position, rect.width));

        const percent = (position / rect.width) * 100;

        after.style.clipPath = `inset(0 ${100-percent}% 0 0)`;

        line.style.left = percent + "%";

        handle.style.left = percent + "%";

    }

    function startDrag(e){

        if(e.button !== 0) return;

        e.preventDefault();

        dragging = true;

        updateSlider(e.clientX);

    }

    function startTouch(e){

    e.preventDefault();

    dragging = true;

    updateSlider(e.touches[0].clientX);

}

    handle.addEventListener("mousedown", startDrag);
    line.addEventListener("mousedown", startDrag);

    handle.addEventListener("touchstart", startTouch, { passive: false });
line.addEventListener("touchstart", startTouch, { passive: false });

    window.addEventListener("mouseup", () => dragging = false);
    window.addEventListener("touchend", () => dragging = false);

    window.addEventListener("mousemove", (e) => {

        if(!dragging) return;

        updateSlider(e.clientX);

    });

    window.addEventListener("touchmove", (e) => {

        if(!dragging) return;

        updateSlider(e.touches[0].clientX);

    });

});

const nav = document.querySelector("nav");

window.addEventListener("scroll", () => {

    if(window.scrollY>50){

        nav.classList.add("scrolled");

    }else{

        nav.classList.remove("scrolled");

    }

    }, { passive: true });

// Mobile Navigation

const hamburger = document.getElementById("hamburger");
const navLinks = document.getElementById("nav-links");

hamburger.addEventListener("click", () => {

    navLinks.classList.toggle("active");

    hamburger.classList.toggle("active");

});

// Close menu after clicking a link

document.querySelectorAll("#nav-links a").forEach(link => {

    link.addEventListener("click", () => {

        navLinks.classList.remove("active");
hamburger.classList.remove("active");

    });

});

const slides = document.querySelectorAll(".portfolio-slideshow .slide");

let currentSlide = 0;

if (slides.length > 0) {

    setInterval(() => {

        slides[currentSlide].classList.remove("active");

        currentSlide = (currentSlide + 1) % slides.length;

        slides[currentSlide].classList.add("active");

    }, 6000);

}

const cards = document.querySelectorAll(".portfolio-card");

cards.forEach(card => {

    card.addEventListener("mousemove", e => {

        const rect = card.getBoundingClientRect();

        card.style.setProperty(
            "--x",
            `${e.clientX - rect.left}px`
        );

        card.style.setProperty(
            "--y",
            `${e.clientY - rect.top}px`
        );

    });

});

// Cinematic Intro

window.addEventListener("load", () => {

    const loader = document.getElementById("loader");

    if (!loader) return;

    document.body.style.overflow = "hidden";

    setTimeout(() => {

        loader.classList.add("hide");

        document.body.style.overflow = "";

    }, 1800);

});

// Cinematic Hero Parallax (Optimized)

const hero = document.querySelector(".hero");
const heroContent = document.querySelector(".hero-content");

let heroTicking = false;

window.addEventListener("scroll", () => {

    // The gallery page shares this script but has no .hero section.
    if (heroTicking || !hero || !heroContent) return;

    heroTicking = true;

    requestAnimationFrame(() => {

        const scroll = window.scrollY;

        if (scroll <= window.innerHeight) {

            hero.style.setProperty(
                "--hero-offset",
                `${scroll * 0.22}px`
            );

            heroContent.style.transform =
                `translateY(${scroll * 0.35}px)`;

            heroContent.style.opacity =
                Math.max(0, 1 - scroll / 700);

        }

        heroTicking = false;

    });

}, { passive: true });


/* ========================================
   HALFTONE MOTION BACKGROUND
   A grid of soft dots whose size follows a
   slowly flowing pattern, over drifting,
   shape-shifting grey blobs. Dots swell a
   little around the cursor, and the pattern
   rolls upward as you scroll.
======================================== */

(() => {

    const canvas = document.getElementById("flow-bg");

    if (!canvas) return;

    const ctx = canvas.getContext("2d");

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    // Warm grey that sits gently on the cream page.
    const TONE = "118, 108, 98";
    const DOT_ALPHA = .34;      // raise for stronger dots (desktop)
    const DOT_ALPHA_MOBILE = .22;
    const SHAPE_ALPHA = .055;   // raise for stronger grey shapes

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

    let w = 0, h = 0, dpr = 1, gap = 14, maxR = 2.8, S = 1, dotAlpha = DOT_ALPHA;

    const pointer = { x: -9999, y: -9999, tx: -9999, ty: -9999 };

    function resize() {

        dpr = Math.min(window.devicePixelRatio || 1, 1.5);

        w = window.innerWidth;
        h = window.innerHeight;
        S = Math.max(w, h);

        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);

        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

        const small = w < 768;

        gap = small ? 16 : 14;
        maxR = gap * (small ? .16 : .2);
        dotAlpha = small ? DOT_ALPHA_MOBILE : DOT_ALPHA;

    }

    function drift(b, t) {

        return {
            x: (b.x + Math.sin(t * b.sp + b.seed * 1.7) * .09) * w,
            y: (b.y + Math.cos(t * b.sp * .8 + b.seed) * .07) * h
        };

    }

    // An organic closed shape whose outline slowly morphs.
    function blobPath(cx, cy, R, t, seed) {

        const n = 56;

        ctx.beginPath();

        for (let i = 0; i <= n; i++) {

            const a = (i / n) * Math.PI * 2;

            const r = R * (
                1 +
                .16 * Math.sin(a * 2 + t * .9 + seed) +
                .09 * Math.sin(a * 3 - t * .7 + seed * 2) +
                .05 * Math.sin(a * 5 + t * 1.3 + seed * 3)
            );

            const x = cx + Math.cos(a) * r;
            const y = cy + Math.sin(a) * r;

            if (i === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);

        }

        ctx.closePath();

    }

    function draw(time) {

        const t = time * .00022;

        const scroll = window.scrollY * .25;

        pointer.x += (pointer.tx - pointer.x) * .08;
        pointer.y += (pointer.ty - pointer.y) * .08;

        ctx.clearRect(0, 0, w, h);

        // 1. Grey shapes.
        for (const s of shapes) {

            const p = drift(s, t);
            const R = s.r * S;

            // Flat, soft fill like a paper cut-out (no gradient banding).
            ctx.fillStyle = `rgba(${TONE}, ${SHAPE_ALPHA})`;

            blobPath(p.x, p.y, R, t, s.seed);

            ctx.fill();

        }

        // 2. Halftone dots.
        const cl = clears.map((c) => {

            const p = drift(c, t * 1.2);

            return { x: p.x, y: p.y, r2: (c.r * S) ** 2 };

        });

        const pr2 = 150 * 150;

        ctx.fillStyle = `rgba(${TONE}, ${dotAlpha})`;

        ctx.beginPath();

        let row = 0;

        for (let y = gap / 2; y < h + gap; y += gap, row++) {

            const fy = y + scroll;  // pattern rolls with scroll
            const offset = row % 2 ? gap / 2 : 0;

            for (let x = offset; x < w + gap; x += gap) {

                // Flowing base pattern.
                let v =
                    .50 +
                    .34 * Math.sin(x * .0042 + t * 1.3) * Math.cos(fy * .0048 - t) +
                    .24 * Math.sin((x + fy) * .0026 - t * .7);

                // Fade toward the open areas.
                for (let i = 0; i < cl.length; i++) {

                    const dx = x - cl[i].x;
                    const dy = y - cl[i].y;

                    v -= 1.15 * Math.exp(-(dx * dx + dy * dy) / cl[i].r2);

                }

                // Swell near the cursor.
                const px = x - pointer.x;
                const py = y - pointer.y;

                v += .55 * Math.exp(-(px * px + py * py) / pr2);

                if (v <= .06) continue;

                const r = Math.min(v, 1) * maxR;

                ctx.moveTo(x + r, y);
                ctx.arc(x, y, r, 0, Math.PI * 2);

            }

        }

        ctx.fill();

    }

    let running = false;
    let last = 0;

    function loop(time) {

        if (!running) return;

        requestAnimationFrame(loop);

        // ~30fps is plenty for a slow background and saves battery.
        if (time - last < 33) return;

        last = time;

        // The hero photo covers the canvas at the very top.
        if (window.scrollY > 2) draw(time);

    }

    function start() {

        if (running || reduceMotion) return;

        running = true;

        requestAnimationFrame(loop);

    }

    function stop() { running = false; }

    function updateProgress() {

        const max = document.documentElement.scrollHeight - window.innerHeight;

        const progress = max > 0 ? window.scrollY / max : 0;

        document.documentElement.style.setProperty("--scroll-progress", progress.toFixed(4));

        if (reduceMotion) draw(0);

    }

    window.addEventListener("resize", () => {

        resize();

        if (reduceMotion) draw(0);

    });

    window.addEventListener("scroll", updateProgress, { passive: true });

    window.addEventListener("pointermove", (e) => {

        pointer.tx = e.clientX;
        pointer.ty = e.clientY;

    }, { passive: true });

    document.documentElement.addEventListener("pointerleave", () => {

        pointer.tx = -9999;
        pointer.ty = -9999;

    });

    document.addEventListener("visibilitychange", () => {

        document.hidden ? stop() : start();

    });

    resize();
    updateProgress();

    if (reduceMotion) draw(0);
    else start();

})();
