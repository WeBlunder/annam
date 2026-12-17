(() => {
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Header shadow on scroll
  const header = document.getElementById("header");
  const onScroll = () => header.classList.toggle("is-scrolled", window.scrollY > 10);
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  // Reveal on scroll (staggered within a row)
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      const siblings = [...e.target.parentElement.children].filter((c) => c.classList.contains("reveal"));
      const idx = Math.max(0, siblings.indexOf(e.target));
      e.target.style.transitionDelay = `${Math.min(idx, 5) * 90}ms`;
      e.target.classList.add("in");
      io.unobserve(e.target);
    });
  }, { threshold: 0.15, rootMargin: "0px 0px -40px 0px" });
  document.querySelectorAll(".reveal").forEach((el) => io.observe(el));

  // Count-up numbers
  const countIO = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      const el = e.target;
      const end = +el.dataset.count;
      const start = end > 1000 ? 1900 : 0;
      const dur = 1600;
      const t0 = performance.now();
      const tick = (now) => {
        const k = Math.min(1, (now - t0) / dur);
        const eased = 1 - Math.pow(1 - k, 4);
        el.textContent = Math.round(start + (end - start) * eased);
        if (k < 1) requestAnimationFrame(tick);
      };
      if (!reduceMotion) requestAnimationFrame(tick);
      countIO.unobserve(el);
    });
  }, { threshold: 0.6 });
  document.querySelectorAll("[data-count]").forEach((el) => countIO.observe(el));

  // Product filter tabs
  const tabs = document.querySelectorAll(".tab");
  const products = document.querySelectorAll(".product");
  tabs.forEach((tab) => tab.addEventListener("click", () => {
    tabs.forEach((t) => t.classList.toggle("is-active", t === tab));
    const f = tab.dataset.filter;
    products.forEach((p) => {
      const show = f === "all" || p.dataset.cat === f || p.dataset.cat === "all";
      p.classList.toggle("is-hidden", !show);
    });
  }));

  // Add to cart + toast
  const cartCount = document.getElementById("cartCount");
  const toast = document.getElementById("toast");
  let count = 0, toastTimer;
  document.querySelectorAll(".add").forEach((btn) => btn.addEventListener("click", () => {
    const card = btn.closest(".product");
    const name = card.querySelector("h3").textContent;
    const img = card.querySelector("img").getAttribute("src");
    count++;
    cartCount.textContent = count;
    cartCount.classList.remove("bump"); void cartCount.offsetWidth; cartCount.classList.add("bump");
    btn.classList.add("added");
    btn.querySelector("span").textContent = "Added";
    setTimeout(() => { btn.classList.remove("added"); btn.querySelector("span").textContent = "Add"; }, 1600);
    toast.innerHTML = `<img src="${img}" alt="" /> ${name} added to cart`;
    toast.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove("show"), 2400);
  }));

  // 3D tilt on product cards
  if (!reduceMotion && matchMedia("(hover: hover)").matches) {
    products.forEach((card) => {
      card.addEventListener("pointermove", (e) => {
        const r = card.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - 0.5;
        const y = (e.clientY - r.top) / r.height - 0.5;
        card.style.transform = `perspective(900px) rotateX(${-y * 6}deg) rotateY(${x * 8}deg) translateY(-6px)`;
      });
      card.addEventListener("pointerleave", () => (card.style.transform = ""));
    });
  }

  // ---------- Sortex optical sorter animation ----------
  const cv = document.getElementById("sorter");
  if (!cv) return;
  const ctx = cv.getContext("2d");
  const scanEl = document.getElementById("scanCount");
  const rejectEl = document.getElementById("rejectCount");
  let w, h, dpr, scanned = 1284500, rejected = 3120;
  const parts = [];
  const bursts = [];
  const pile = [];
  const GOOD = ["#9aa860", "#8c9a52", "#a6b26a", "#7f8f48"];
  const BAD = ["#5b5048", "#3b3631", "#77706a", "#4a3a2c"];

  function size() {
    dpr = Math.min(window.devicePixelRatio, 2);
    w = cv.clientWidth; h = cv.clientHeight;
    cv.width = w * dpr; cv.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  size();
  window.addEventListener("resize", size);

  const fmt = (n) => n.toLocaleString("en-IN");

  function spawn() {
    const bad = Math.random() < 0.09;
    parts.push({
      x: w * 0.42 + (Math.random() - 0.5) * 30,
      y: h * 0.08,
      vx: (Math.random() - 0.5) * 0.25,
      vy: 0.8 + Math.random() * 0.8,
      rot: Math.random() * Math.PI,
      vr: (Math.random() - 0.5) * 0.08,
      bad,
      color: bad ? BAD[(Math.random() * BAD.length) | 0] : GOOD[(Math.random() * GOOD.length) | 0],
      scanned: false,
      shape: bad ? Math.random() : 0,
    });
  }

  let visible = false;
  new IntersectionObserver(([e]) => (visible = e.isIntersecting)).observe(cv);

  function drawSeed(p) {
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.rot);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    if (p.bad) {
      // irregular stone / husk
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const r = 3.6 + Math.sin(a * 3 + p.shape * 10) * 1.3;
        i ? ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r) : ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      ctx.closePath();
    } else {
      ctx.ellipse(0, 0, 6.5, 2.4, 0, 0, Math.PI * 2);
    }
    ctx.fill();
    if (!p.bad) {
      ctx.strokeStyle = "rgba(255,255,255,.18)";
      ctx.lineWidth = 0.8;
      ctx.beginPath(); ctx.moveTo(-5, 0); ctx.lineTo(5, 0); ctx.stroke();
    }
    ctx.restore();
  }

  let t = 0, spawnAcc = 0;
  function loop() {
    requestAnimationFrame(loop);
    if (!visible) return;
    t += 1;
    const scanY = h * 0.42;
    const binY = h - 118;
    const hopX = w * 0.42;

    ctx.clearRect(0, 0, w, h);

    // grid backdrop
    ctx.strokeStyle = "rgba(255,255,255,.04)";
    ctx.lineWidth = 1;
    for (let x = 0; x < w; x += 28) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke(); }
    for (let y = 0; y < h; y += 28) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }

    // hopper
    ctx.fillStyle = "rgba(255,255,255,.06)";
    ctx.strokeStyle = "rgba(255,255,255,.22)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(hopX - 90, h * 0.0); ctx.lineTo(hopX + 90, h * 0.0);
    ctx.lineTo(hopX + 22, h * 0.09); ctx.lineTo(hopX - 22, h * 0.09); ctx.closePath();
    ctx.fill(); ctx.stroke();

    // camera / ejector housings
    const camW = 34;
    [[12, "CAM"], [w - camW - 12, "CAM"]].forEach(([x, lbl]) => {
      ctx.fillStyle = "rgba(255,255,255,.08)";
      ctx.strokeStyle = "rgba(255,255,255,.2)";
      ctx.beginPath(); ctx.roundRect(x, scanY - 22, camW, 44, 8); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "rgba(255,255,255,.5)";
      ctx.font = "600 9px Manrope, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(lbl, x + camW / 2, scanY + 3);
    });

    // scan beam
    const flicker = 0.75 + Math.sin(t * 0.3) * 0.1 + Math.random() * 0.1;
    const grd = ctx.createLinearGradient(0, scanY - 18, 0, scanY + 18);
    grd.addColorStop(0, "rgba(78,224,200,0)");
    grd.addColorStop(0.5, `rgba(78,224,200,${0.28 * flicker})`);
    grd.addColorStop(1, "rgba(78,224,200,0)");
    ctx.fillStyle = grd;
    ctx.fillRect(46, scanY - 18, w - 92, 36);
    ctx.strokeStyle = `rgba(140,255,230,${0.9 * flicker})`;
    ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(46, scanY); ctx.lineTo(w - 46, scanY); ctx.stroke();

    // bins
    const acceptX = hopX, rejectX = w * 0.82;
    ctx.strokeStyle = "rgba(255,255,255,.22)";
    ctx.lineWidth = 1.5;
    [[acceptX, 120, "ACCEPTED"], [rejectX, 70, "REJECTED"]].forEach(([x, bw, lbl], i) => {
      ctx.beginPath();
      ctx.moveTo(x - bw / 2, binY - 40); ctx.lineTo(x - bw / 2, binY); ctx.lineTo(x + bw / 2, binY); ctx.lineTo(x + bw / 2, binY - 40);
      ctx.stroke();
      ctx.fillStyle = i ? "rgba(255,120,110,.8)" : "rgba(233,212,148,.9)";
      ctx.font = "700 10px Manrope, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(lbl, x, binY - 48);
    });

    // spawn
    spawnAcc += reduceMotion ? 0.3 : 1.6;
    while (spawnAcc >= 1) { spawn(); spawnAcc -= 1; }

    // update particles
    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i];
      p.vy += 0.06;
      p.x += p.vx; p.y += p.vy; p.rot += p.vr;
      if (!p.scanned && p.y > scanY) {
        p.scanned = true;
        scanned += 7;
        if (p.bad) {
          rejected += 1;
          p.vx = 3.4 + Math.random() * 1.4;
          p.vy *= 0.4;
          p.vr = 0.3;
          bursts.push({ x: p.x, y: p.y, r: 2, a: 1 });
        }
      }
      // steer accepted seeds into their bin
      if (p.scanned && !p.bad) p.vx += (acceptX - p.x) * 0.002;
      if (p.bad && p.scanned) p.vx *= 0.985;
      if (p.y > binY - 4) {
        if (!p.bad) {
          pile.push({ x: p.x + (Math.random() - 0.5) * 40, y: 0, rot: Math.random() * Math.PI, color: p.color });
          if (pile.length > 160) pile.shift();
        }
        parts.splice(i, 1);
        continue;
      }
      drawSeed(p);
    }

    // accepted pile
    pile.forEach((s, i) => {
      ctx.save();
      ctx.translate(Math.max(acceptX - 55, Math.min(acceptX + 55, s.x)), binY - 4 - (i % 5) * 2.2);
      ctx.rotate(s.rot);
      ctx.fillStyle = s.color;
      ctx.beginPath(); ctx.ellipse(0, 0, 6, 2.2, 0, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    });

    // air-jet bursts
    for (let i = bursts.length - 1; i >= 0; i--) {
      const b = bursts[i];
      b.r += 1.6; b.a -= 0.05;
      if (b.a <= 0) { bursts.splice(i, 1); continue; }
      ctx.strokeStyle = `rgba(255,120,110,${b.a})`;
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2); ctx.stroke();
    }

    if (t % 6 === 0) {
      scanEl.textContent = fmt(scanned);
      rejectEl.textContent = fmt(rejected);
    }
  }
  loop();
})();
