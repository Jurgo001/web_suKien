'use strict';

/* ==========================================================================
   EVENTORA V3 — HIGH-DRAMA LUXURY INTERACTIVE ENGINE (VANILLA JS + THREE.JS)
   1. Custom Magnetic Cursor (Lerp Spring + Action Labels) & Stardust Trail
   2. 3D Perspective Tilt (±14deg) + Inverse Foil Glare Reflection
   3. Three.js Liquid Silk Wave + 500-Particle Champagne Vortex (Click Surge)
   4. Dual Kinetic Marquee (Scroll Velocity Skew) & 3D Split-Text Flip
   5. Luxury Stage Curtain Wipe (450ms) & Click Particle Burst
   ========================================================================== */

(() => {
  const prefersReduced = () =>
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const isCoarsePointer = () =>
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(pointer: coarse)').matches;

  let activeParticleCleanups = [];
  let splitObserver = null;
  let globalEventsBound = false;
  let marqueeRafId = 0;
  let stardustCount = 0;
  let lastTrailX = 0;
  let lastTrailY = 0;
  let mouseX = -100;
  let mouseY = -100;

  /* ------------------------------------------------------------------------
     1. CHAMPAGNE STARDUST TRAIL & CLICK PARTICLE BURST
     ------------------------------------------------------------------------ */
  function spawnStardust(x, y) {
    if (
      prefersReduced() ||
      isCoarsePointer() ||
      stardustCount >= 26 ||
      !document.body
    ) {
      return;
    }
    stardustCount += 1;
    const fleck = document.createElement('span');
    fleck.className = 'ev-stardust';
    fleck.setAttribute?.('aria-hidden', 'true');
    const size = 3 + Math.random() * 4;
    fleck.style.width = `${size.toFixed(1)}px`;
    fleck.style.height = `${size.toFixed(1)}px`;
    fleck.style.setProperty('--sx', `${x.toFixed(1)}px`);
    fleck.style.setProperty('--sy', `${y.toFixed(1)}px`);
    fleck.style.setProperty('--dx', `${((Math.random() - 0.5) * 26).toFixed(1)}px`);
    fleck.style.setProperty('--dy', `${(8 + Math.random() * 24).toFixed(1)}px`);
    document.body.appendChild(fleck);
    setTimeout(() => {
      fleck.remove?.();
      stardustCount = Math.max(0, stardustCount - 1);
    }, 660);
  }

  function spawnClickBurst(x, y) {
    if (prefersReduced() || !document.body) return;
    const count = 16;
    for (let i = 0; i < count; i++) {
      const spark = document.createElement('span');
      spark.className = 'ev-burst-spark';
      spark.setAttribute?.('aria-hidden', 'true');
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.3;
      const dist = 34 + Math.random() * 54;
      const size = 4 + Math.random() * 5;
      spark.style.width = `${size.toFixed(1)}px`;
      spark.style.height = `${size.toFixed(1)}px`;
      spark.style.setProperty('--bx', `${x.toFixed(1)}px`);
      spark.style.setProperty('--by', `${y.toFixed(1)}px`);
      spark.style.setProperty('--tx', `${(Math.cos(angle) * dist).toFixed(1)}px`);
      spark.style.setProperty('--ty', `${(Math.sin(angle) * dist).toFixed(1)}px`);
      document.body.appendChild(spark);
      setTimeout(() => spark.remove?.(), 740);
    }
  }

  /* ------------------------------------------------------------------------
     2. THREE.JS SOFT GLOWING CHAMPAGNE BOKEH & SILK LIGHT ORBS
     ------------------------------------------------------------------------ */
  function createSoftBokehTexture(coreColor, midColor) {
    if (
      typeof document.createElement !== 'function' ||
      typeof window.THREE === 'undefined'
    ) {
      return null;
    }
    const size = 128;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext?.('2d');
    if (!ctx) return null;

    const grad = ctx.createRadialGradient(
      size / 2,
      size / 2,
      2,
      size / 2,
      size / 2,
      size / 2
    );
    grad.addColorStop(0, coreColor);
    grad.addColorStop(0.28, midColor);
    grad.addColorStop(0.65, 'rgba(201, 162, 93, 0.14)');
    grad.addColorStop(1, 'rgba(201, 162, 93, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);

    const tex = new THREE.CanvasTexture(canvas);
    tex.needsUpdate = true;
    return tex;
  }

  function cleanupParticles() {
    while (activeParticleCleanups.length) {
      const fn = activeParticleCleanups.pop();
      try {
        fn();
      } catch {
        // Bỏ qua lỗi dọn dẹp
      }
    }
  }

  function mountChampagneBokehOrbs(host, dustCount = 240, keepLeftClear = false) {
    if (
      !host ||
      prefersReduced() ||
      typeof window.THREE === 'undefined' ||
      typeof document.createElement !== 'function'
    ) {
      return;
    }

    host.classList.add('ev-pro-particle-host');
    const oldCanvas = host.querySelector?.('.ev-pro-particles-canvas');
    if (oldCanvas) oldCanvas.remove();

    const canvas = document.createElement('canvas');
    canvas.className = 'ev-pro-particles-canvas';
    canvas.setAttribute?.('aria-hidden', 'true');
    if (typeof host.insertBefore === 'function') {
      host.insertBefore(canvas, host.firstChild);
    } else {
      host.appendChild?.(canvas);
    }

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas,
        alpha: true,
        antialias: false,
        powerPreference: 'high-performance',
      });
    } catch {
      canvas.remove();
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setClearColor(0x000000, 0);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(46, 1, 0.1, 80);
    camera.position.set(0, 0, 14);
    camera.lookAt(0, 0, 0);

    // Lớp 1: Soft Glowing Champagne Bokeh Orbs (không dùng lưới wireframe)
    const orbCount = 38;
    const orbPos = new Float32Array(orbCount * 3);
    const orbBase = new Float32Array(orbCount * 3);
    const orbPhase = new Float32Array(orbCount);

    for (let i = 0; i < orbCount; i++) {
      // Giữ vùng bên trái Hero thoáng sạch cho chữ tiêu đề sắc nét 100%
      const x = keepLeftClear
        ? -0.8 + Math.random() * 12.5
        : (Math.random() - 0.5) * 20;
      const y = (Math.random() - 0.5) * 9.5;
      const z = -4.5 + Math.random() * 6.5;

      orbPos[i * 3] = x;
      orbPos[i * 3 + 1] = y;
      orbPos[i * 3 + 2] = z;
      orbBase[i * 3] = x;
      orbBase[i * 3 + 1] = y;
      orbBase[i * 3 + 2] = z;
      orbPhase[i] = Math.random() * Math.PI * 2;
    }

    const orbGeo = new THREE.BufferGeometry();
    orbGeo.setAttribute('position', new THREE.BufferAttribute(orbPos, 3));

    const bokehTex = createSoftBokehTexture(
      'rgba(255, 246, 224, 0.85)',
      'rgba(233, 206, 150, 0.42)'
    );
    const orbMat = new THREE.PointsMaterial({
      color: 0xe9ce96,
      size: 2.35,
      map: bokehTex,
      transparent: true,
      opacity: 0.42,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      sizeAttenuation: true,
    });
    const bokehOrbs = new THREE.Points(orbGeo, orbMat);
    scene.add(bokehOrbs);

    // Lớp 2: Bụi vàng champagne siêu mịn (Fine Silk Champagne Dust)
    const dustPos = new Float32Array(dustCount * 3);
    const dustSpeeds = new Float32Array(dustCount);
    const dustPhases = new Float32Array(dustCount);

    for (let i = 0; i < dustCount; i++) {
      const x = keepLeftClear
        ? -2.5 + Math.random() * 15.5
        : (Math.random() - 0.5) * 22;
      const y = (Math.random() - 0.5) * 10.5;
      const z = -3.5 + Math.random() * 7.5;

      dustPos[i * 3] = x;
      dustPos[i * 3 + 1] = y;
      dustPos[i * 3 + 2] = z;
      dustSpeeds[i] = 0.004 + Math.random() * 0.009;
      dustPhases[i] = Math.random() * Math.PI * 2;
    }

    const dustGeo = new THREE.BufferGeometry();
    dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));

    const dustTex = createSoftBokehTexture(
      'rgba(255, 250, 236, 1)',
      'rgba(217, 187, 134, 0.72)'
    );
    const dustMat = new THREE.PointsMaterial({
      color: 0xd9bb86,
      size: 0.34,
      map: dustTex,
      transparent: true,
      opacity: 0.58,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      sizeAttenuation: true,
    });
    const dustPoints = new THREE.Points(dustGeo, dustMat);
    scene.add(dustPoints);

    let disposed = false;
    let visible = true;
    let rafId = 0;
    let targetX = 0;
    let targetY = 0;
    let smoothX = 0;
    let smoothY = 0;
    let pulseEnergy = 0;

    function resize() {
      if (disposed) return;
      const w = Math.max(1, host.clientWidth || 800);
      const h = Math.max(1, host.clientHeight || 480);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    }
    resize();

    const ro =
      typeof ResizeObserver === 'function' ? new ResizeObserver(resize) : null;
    ro?.observe(host);

    const onPointerMove = (e) => {
      const rect = host.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const ny = -(((e.clientY - rect.top) / rect.height) * 2 - 1);
      targetX = Math.max(-1, Math.min(1, nx));
      targetY = Math.max(-1, Math.min(1, ny));
    };

    const onPointerDown = () => {
      pulseEnergy = Math.min(1, pulseEnergy + 0.65);
    };

    const onPointerLeave = () => {
      targetX = 0;
      targetY = 0;
    };

    host.addEventListener('pointermove', onPointerMove, { passive: true });
    host.addEventListener('pointerdown', onPointerDown, { passive: true });
    host.addEventListener('pointerleave', onPointerLeave, { passive: true });

    let io = null;
    if (typeof IntersectionObserver === 'function') {
      io = new IntersectionObserver(
        (entries) => {
          visible = Boolean(entries[0]?.isIntersecting);
          if (visible && !rafId && !disposed) {
            animate();
          }
        },
        { threshold: 0.02 }
      );
      io.observe(host);
    }

    const startTime = performance.now();

    function animate() {
      if (disposed || !visible) {
        rafId = 0;
        return;
      }
      rafId = requestAnimationFrame(animate);

      const t = (performance.now() - startTime) * 0.001;
      smoothX += (targetX - smoothX) * 0.05;
      smoothY += (targetY - smoothY) * 0.05;
      pulseEnergy *= 0.94;

      // Trôi nổi êm dịu các đốm sáng Bokeh
      const oArr = orbGeo.attributes.position.array;
      for (let i = 0; i < orbCount; i++) {
        const ph = orbPhase[i];
        oArr[i * 3] =
          orbBase[i * 3] + Math.sin(t * 0.42 + ph) * 0.7 + smoothX * 0.65;
        oArr[i * 3 + 1] =
          orbBase[i * 3 + 1] + Math.cos(t * 0.36 + ph) * 0.55 + smoothY * 0.45;
      }
      orbGeo.attributes.position.needsUpdate = true;

      // Bụi vàng champagne bay lên nhẹ nhàng
      const dArr = dustGeo.attributes.position.array;
      for (let i = 0; i < dustCount; i++) {
        dArr[i * 3 + 1] += dustSpeeds[i] * (1 + pulseEnergy * 1.8);
        dArr[i * 3] += Math.sin(t * 0.7 + dustPhases[i]) * 0.004;
        if (dArr[i * 3 + 1] > 5.4) {
          dArr[i * 3 + 1] = -5.4;
        }
      }
      dustGeo.attributes.position.needsUpdate = true;

      orbMat.opacity = Math.min(0.62, 0.38 + pulseEnergy * 0.16);
      dustMat.opacity = Math.min(0.65, 0.52 + pulseEnergy * 0.12);

      camera.position.x = smoothX * 0.85;
      camera.position.y = smoothY * 0.55;
      camera.lookAt(0, 0, 0);

      renderer.render(scene, camera);
    }
    animate();

    activeParticleCleanups.push(() => {
      disposed = true;
      cancelAnimationFrame(rafId);
      io?.disconnect();
      ro?.disconnect();
      host.removeEventListener('pointermove', onPointerMove);
      host.removeEventListener('pointerdown', onPointerDown);
      host.removeEventListener('pointerleave', onPointerLeave);
      orbGeo.dispose();
      orbMat.dispose();
      dustGeo.dispose();
      dustMat.dispose();
      bokehTex?.dispose?.();
      dustTex?.dispose?.();
      renderer.dispose();
      canvas.remove();
    });
  }

  /* ------------------------------------------------------------------------
     3. FLUID AURORA & FOIL GLARE CARDS
     ------------------------------------------------------------------------ */
  function attachAuroraAndCardFoil() {
    if (prefersReduced()) return;

    document
      .querySelectorAll?.('.ev-hero, .ev-studio-showcase, .ev-footer')
      ?.forEach?.((host) => {
        host.classList.add('ev-aurora-host');
        if (!host.querySelector?.('.ev-aurora-layer')) {
          const aurora = document.createElement('div');
          aurora.className = 'ev-aurora-layer';
          aurora.setAttribute?.('aria-hidden', 'true');
          if (typeof host.insertBefore === 'function') {
            host.insertBefore(aurora, host.firstChild);
          } else {
            host.appendChild?.(aurora);
          }
        }
        if (!host.querySelector?.('.ev-spotlight-layer')) {
          const spot = document.createElement('div');
          spot.className = 'ev-spotlight-layer';
          spot.setAttribute?.('aria-hidden', 'true');
          if (typeof host.insertBefore === 'function') {
            host.insertBefore(spot, host.firstChild);
          } else {
            host.appendChild?.(spot);
          }
        }
      });

    document
      .querySelectorAll?.('.ev-card, .ev-package-card, .ev-event-tile')
      ?.forEach?.((card) => {
        if (card.closest?.('.coverflow-stage')) return;
        card.classList.add('ev-tilt-card');
        if (!card.querySelector?.('.ev-foil-glare')) {
          const glare = document.createElement('div');
          glare.className = 'ev-foil-glare';
          glare.setAttribute?.('aria-hidden', 'true');
          card.appendChild?.(glare);
        }
      });
  }

  /* ------------------------------------------------------------------------
     4. DUAL KINETIC MARQUEE (SCROLL VELOCITY SKEW) & 3D SPLIT-TEXT FLIP
     ------------------------------------------------------------------------ */
  let marqueeOffsetA = 0;
  let marqueeOffsetB = 0;
  let lastScrollY = 0;
  let scrollVelocity = 0;

  function mountDualKineticMarquee() {
    const statsWrap = document.querySelector?.('.ev-stats-wrap');
    if (!statsWrap || !statsWrap.parentNode) return;
    if (document.querySelector?.('.ev-kinetic-marquee')) return;

    const section = document.createElement('section');
    section.className = 'ev-kinetic-marquee';
    section.setAttribute?.('aria-hidden', 'true');

    const line1 =
      'EVENTORA ATELIER <span class="ev-marquee-sep">✦</span> STUDIO 3D WEBGL <span class="ev-marquee-sep">✦</span> KHÔNG GIAN ĐỘC BẢN <span class="ev-marquee-sep">✦</span> ÁNH SÁNG &amp; KIẾN TRÚC <span class="ev-marquee-sep">✦</span>';
    const line2 =
      'CHAMPAGNE LUXURY <span class="ev-marquee-sep">✦</span> ETERNAL LOVE <span class="ev-marquee-sep">✦</span> WINTER WONDERLAND <span class="ev-marquee-sep">✦</span> XUÂN SUM VẦY <span class="ev-marquee-sep">✦</span>';

    section.innerHTML = `
      <div class="ev-marquee-row" data-marquee-row="a">
        <div class="ev-marquee-track">${line1}</div>
        <div class="ev-marquee-track">${line1}</div>
      </div>
      <div class="ev-marquee-row is-reverse mt-1" data-marquee-row="b">
        <div class="ev-marquee-track">${line2}</div>
        <div class="ev-marquee-track">${line2}</div>
      </div>
    `;

    if (typeof statsWrap.parentNode.insertBefore === 'function') {
      statsWrap.parentNode.insertBefore(section, statsWrap.nextSibling);
    } else {
      statsWrap.parentNode.appendChild?.(section);
    }

    if (marqueeRafId) cancelAnimationFrame(marqueeRafId);
    if (prefersReduced()) return;

    const rowA = section.querySelector('[data-marquee-row="a"]');
    const rowB = section.querySelector('[data-marquee-row="b"]');
    const trackA = rowA?.querySelector('.ev-marquee-track');
    const trackB = rowB?.querySelector('.ev-marquee-track');

    function tickMarquee() {
      if (!section.isConnected) {
        marqueeRafId = 0;
        return;
      }
      marqueeRafId = requestAnimationFrame(tickMarquee);

      const currY = window.scrollY || 0;
      const delta = currY - lastScrollY;
      lastScrollY = currY;
      scrollVelocity += (delta - scrollVelocity) * 0.14;

      const speedBoost = 1 + Math.min(5, Math.abs(scrollVelocity) * 0.12);
      const skew = Math.max(-7, Math.min(7, scrollVelocity * 0.18));

      const wA = trackA?.offsetWidth || 1200;
      const wB = trackB?.offsetWidth || 1200;

      marqueeOffsetA = (marqueeOffsetA + 0.65 * speedBoost) % wA;
      marqueeOffsetB = (marqueeOffsetB + 0.55 * speedBoost) % wB;

      if (rowA) {
        rowA.style.setProperty('--ev-marquee-skew', `${skew.toFixed(2)}deg`);
        rowA.style.transform = `translate3d(${(-marqueeOffsetA).toFixed(1)}px, 0, 0) skewX(${skew.toFixed(2)}deg)`;
      }
      if (rowB) {
        rowB.style.setProperty('--ev-marquee-skew', `${(-skew).toFixed(2)}deg`);
        rowB.style.transform = `translate3d(${(marqueeOffsetB - wB).toFixed(1)}px, 0, 0) skewX(${(-skew).toFixed(2)}deg)`;
      }
    }
    tickMarquee();
  }

  function splitNodeWords(node, counter) {
    if (node.nodeType === 3) {
      const text = node.nodeValue || '';
      if (!text.trim()) return document.createTextNode(text);

      const frag = document.createDocumentFragment();
      const tokens = text.split(/(\s+)/);
      for (const token of tokens) {
        if (!token) continue;
        if (/^\s+$/.test(token)) {
          frag.appendChild(document.createTextNode(token));
        } else {
          const mask = document.createElement('span');
          mask.className = 'ev-word-mask';
          const inner = document.createElement('span');
          inner.className = 'ev-word-inner';
          inner.style.setProperty('--ev-word-delay', `${counter.idx * 45}ms`);
          inner.textContent = token;
          counter.idx += 1;
          mask.appendChild(inner);
          frag.appendChild(mask);
        }
      }
      return frag;
    }

    if (node.nodeType === 1) {
      const tag = node.tagName.toUpperCase();
      if (tag === 'BR') return node.cloneNode(false);
      const clone = node.cloneNode(false);
      [...node.childNodes].forEach((child) => {
        clone.appendChild(splitNodeWords(child, counter));
      });
      return clone;
    }

    return node.cloneNode(true);
  }

  function initSplitTextHeadings() {
    const headings = document.querySelectorAll?.(
      '.ev-hero h1, .ev-section-head h2'
    );
    if (!headings || !headings.length) return;

    const toObserve = [];
    headings.forEach((h) => {
      if (
        h.dataset.evSplit === '1' ||
        typeof document.createDocumentFragment !== 'function'
      ) {
        return;
      }
      h.dataset.evSplit = '1';
      h.classList.add('ev-split-heading');

      if (prefersReduced()) {
        h.classList.add('is-split-revealed');
        return;
      }

      const counter = { idx: 0 };
      const frag = document.createDocumentFragment();
      [...h.childNodes].forEach((child) => {
        frag.appendChild(splitNodeWords(child, counter));
      });
      h.innerHTML = '';
      h.appendChild(frag);
      toObserve.push(h);
    });

    if (!toObserve.length) return;

    if (typeof IntersectionObserver !== 'function') {
      toObserve.forEach((el) => el.classList.add('is-split-revealed'));
      return;
    }

    if (splitObserver) splitObserver.disconnect();

    splitObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-split-revealed');
            splitObserver?.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: '0px 0px -20px 0px' }
    );

    const vh = window.innerHeight || 800;
    toObserve.forEach((el) => {
      const rect = el.getBoundingClientRect?.();
      if (rect && rect.top < vh * 0.92) {
        requestAnimationFrame(() => el.classList.add('is-split-revealed'));
      } else {
        splitObserver.observe(el);
      }
    });
  }

  /* ------------------------------------------------------------------------
     5. LUXURY CURTAIN WIPE (450MS) & MAGNETIC / BURST DELEGATION
     ------------------------------------------------------------------------ */
  let curtainEl = null;

  function ensureCurtainWipe() {
    if (
      curtainEl ||
      typeof document.createElement !== 'function' ||
      !document.body
    ) {
      return curtainEl;
    }
    curtainEl = document.createElement('div');
    curtainEl.id = 'ev-curtain-wipe';
    curtainEl.className = 'ev-curtain-wipe';
    curtainEl.setAttribute?.('aria-hidden', 'true');
    curtainEl.innerHTML =
      '<div class="ev-curtain-wipe-brand">EVENTORA <span>✦</span></div>';
    document.body.appendChild?.(curtainEl);
    return curtainEl;
  }

  function triggerCurtainWipe(onMidpoint, opts = {}) {
    if (opts?.skipCurtain || opts?.sameRoute || prefersReduced() || !document.body) {
      onMidpoint?.();
      return;
    }
    const curtain = ensureCurtainWipe();
    if (!curtain) {
      onMidpoint?.();
      return;
    }

    curtain.classList.remove('is-entering', 'is-exiting');
    void curtain.offsetWidth;
    curtain.classList.add('is-entering');

    setTimeout(() => {
      onMidpoint?.();
      curtain.classList.remove('is-entering');
      curtain.classList.add('is-exiting');
      setTimeout(() => {
        curtain.classList.remove('is-exiting');
      }, 230);
    }, 225);
  }

  function markMagneticButtons() {
    const btns = document.querySelectorAll?.(
      '.ev-hero .ev-btn, .ev-studio-showcase .ev-btn, .ev-btn-gold, .ev-btn-champagne, button[form="checkout-form"]'
    );
    btns?.forEach?.((btn) => {
      btn.classList.add('ev-pro-btn');
    });
  }

  function resetTilt(card) {
    if (!card) return;
    card.classList.remove('is-tilting');
    card.style.setProperty('--ev-rx', '0deg');
    card.style.setProperty('--ev-ry', '0deg');
    card.style.setProperty('--ev-tz', '0px');
    card.style.setProperty('--ev-scale', '1');
    card.style.setProperty('--ev-card-glow', '0');
    card.style.setProperty('--ev-glare-opacity', '0');
  }

  function bindGlobalPointerEffects() {
    if (
      globalEventsBound ||
      typeof document.addEventListener !== 'function'
    ) {
      return;
    }
    globalEventsBound = true;

    let activeMagnetic = null;
    let activeCard = null;
    let activeAurora = null;

    document.addEventListener(
      'pointermove',
      (e) => {
        if (prefersReduced() || isCoarsePointer()) return;

        mouseX = e.clientX;
        mouseY = e.clientY;

        // Champagne Stardust Trail khi chuột di chuyển nhanh
        const speed = Math.hypot(mouseX - lastTrailX, mouseY - lastTrailY);
        if (speed > 14) {
          spawnStardust(mouseX, mouseY);
          lastTrailX = mouseX;
          lastTrailY = mouseY;
        }

        // Aurora spotlight on dark surfaces
        const auroraHost = e.target.closest?.('.ev-aurora-host');
        if (activeAurora && activeAurora !== auroraHost) {
          activeAurora.style.setProperty('--ev-spot-opacity', '0');
          activeAurora = null;
        }
        if (auroraHost) {
          const rect = auroraHost.getBoundingClientRect();
          auroraHost.style.setProperty('--ev-mx', `${e.clientX - rect.left}px`);
          auroraHost.style.setProperty('--ev-my', `${e.clientY - rect.top}px`);
          auroraHost.style.setProperty('--ev-spot-opacity', '1');
          activeAurora = auroraHost;
        }

        // 3D Perspective Tilt (±14deg) + Inverse Foil Glare + Border Spotlight Glow
        const card = e.target.closest?.('.ev-tilt-card');
        if (activeCard && activeCard !== card) {
          resetTilt(activeCard);
          activeCard = null;
        }
        if (card && !card.classList.contains('is-flipped')) {
          const rect = card.getBoundingClientRect();
          if (rect.width && rect.height) {
            const px = (e.clientX - rect.left) / rect.width;
            const py = (e.clientY - rect.top) / rect.height;
            const rotY = ((px - 0.5) * 14).toFixed(2);
            const rotX = ((0.5 - py) * 14).toFixed(2);

            card.classList.add('is-tilting');
            card.style.setProperty('--ev-rx', `${rotX}deg`);
            card.style.setProperty('--ev-ry', `${rotY}deg`);
            card.style.setProperty('--ev-tz', '-10px');
            card.style.setProperty('--ev-scale', '1.055');
            card.style.setProperty('--ev-cmx', `${(e.clientX - rect.left).toFixed(1)}px`);
            card.style.setProperty('--ev-cmy', `${(e.clientY - rect.top).toFixed(1)}px`);
            card.style.setProperty('--ev-card-glow', '1');
            card.style.setProperty('--ev-gx', `${((1 - px) * 100).toFixed(1)}%`);
            card.style.setProperty('--ev-gy', `${((1 - py) * 100).toFixed(1)}%`);
            card.style.setProperty('--ev-glare-opacity', '1');
            activeCard = card;
          }
        }

        // Magnetic pull (±6px max)
        const magBtn = e.target.closest?.('.ev-pro-btn');
        if (activeMagnetic && activeMagnetic !== magBtn) {
          activeMagnetic.style.setProperty('--ev-mag-x', '0px');
          activeMagnetic.style.setProperty('--ev-mag-y', '0px');
          activeMagnetic = null;
        }
        if (magBtn && !magBtn.disabled) {
          const rect = magBtn.getBoundingClientRect();
          const dx = ((e.clientX - (rect.left + rect.width / 2)) / (rect.width / 2)) * 6;
          const dy = ((e.clientY - (rect.top + rect.height / 2)) / (rect.height / 2)) * 6;
          magBtn.style.setProperty('--ev-mag-x', `${Math.max(-6, Math.min(6, dx)).toFixed(2)}px`);
          magBtn.style.setProperty('--ev-mag-y', `${Math.max(-6, Math.min(6, dy)).toFixed(2)}px`);
          activeMagnetic = magBtn;
        }
      },
      { passive: true }
    );

    // Click Particle Burst trên các nút CTA chính
    document.addEventListener(
      'click',
      (e) => {
        if (prefersReduced()) return;
        const cta = e.target.closest?.(
          '.ev-btn-gold, .ev-btn-champagne, #gift-fab, [data-act^="add:"], [data-act^="flip-card:"], [data-act^="apply-voucher:"], button[type="submit"], button[form="checkout-form"]'
        );
        if (cta && !cta.disabled) {
          spawnClickBurst(e.clientX || mouseX, e.clientY || mouseY);
        }
      },
      { passive: true }
    );

    document.addEventListener(
      'pointerleave',
      () => {
        if (activeMagnetic) {
          activeMagnetic.style.setProperty('--ev-mag-x', '0px');
          activeMagnetic.style.setProperty('--ev-mag-y', '0px');
          activeMagnetic = null;
        }
        if (activeCard) {
          resetTilt(activeCard);
          activeCard = null;
        }
        if (activeAurora) {
          activeAurora.style.setProperty('--ev-spot-opacity', '0');
          activeAurora = null;
        }
      },
      { passive: true }
    );
  }

  /* ------------------------------------------------------------------------
     7. AMBIENT WARM RADIAL GLOW (CHUYỂN SẮC THEO SECTION KHI CUỘN)
     ------------------------------------------------------------------------ */
  let ambientLayerMounted = false;
  let ambientScrollTarget = 0;
  let ambientScrollSmooth = 0;
  let ambientRafId = 0;
  let ambientGlowEl = null;

  function initAmbientEventProps() {
    if (
      ambientLayerMounted ||
      prefersReduced() ||
      !document.body ||
      typeof document.createElement !== 'function'
    ) {
      return;
    }
    ambientLayerMounted = true;

    const layer = document.createElement('div');
    layer.className = 'ambient-decor-layer';
    layer.setAttribute?.('aria-hidden', 'true');

    ambientGlowEl = document.createElement('div');
    ambientGlowEl.className = 'ambient-warm-glow';
    layer.appendChild?.(ambientGlowEl);

    if (typeof document.body.insertBefore === 'function') {
      document.body.insertBefore(layer, document.body.firstChild);
    } else {
      document.body.appendChild?.(layer);
    }

    function applyAmbientFrame(y) {
      if (!ambientGlowEl) return;
      const docEl = document.documentElement;
      const maxScroll = Math.max(
        1,
        (docEl ? docEl.scrollHeight : 1600) - (window.innerHeight || 800)
      );
      const p = Math.max(0, Math.min(1, y / maxScroll));
      const x1 = (16 + Math.sin(p * Math.PI * 2) * 28).toFixed(1);
      const y1 = (20 + p * 45).toFixed(1);
      const x2 = (84 - Math.sin(p * Math.PI * 2) * 26).toFixed(1);
      const y2 = (78 - p * 42).toFixed(1);
      ambientGlowEl.style.setProperty?.('--amb-x1', `${x1}%`);
      ambientGlowEl.style.setProperty?.('--amb-y1', `${y1}%`);
      ambientGlowEl.style.setProperty?.('--amb-x2', `${x2}%`);
      ambientGlowEl.style.setProperty?.('--amb-y2', `${y2}%`);
    }

    function ambientLoop() {
      const diff = ambientScrollTarget - ambientScrollSmooth;
      if (Math.abs(diff) < 0.25) {
        ambientScrollSmooth = ambientScrollTarget;
        applyAmbientFrame(ambientScrollSmooth);
        ambientRafId = 0;
        return;
      }
      ambientScrollSmooth += diff * 0.1;
      applyAmbientFrame(ambientScrollSmooth);
      ambientRafId = requestAnimationFrame(ambientLoop);
    }

    const onAmbientScroll = () => {
      ambientScrollTarget = window.scrollY || window.pageYOffset || 0;
      if (typeof requestAnimationFrame !== 'function') {
        applyAmbientFrame(ambientScrollTarget);
        return;
      }
      if (!ambientRafId) {
        ambientRafId = requestAnimationFrame(ambientLoop);
      }
    };

    ambientScrollTarget = window.scrollY || window.pageYOffset || 0;
    ambientScrollSmooth = ambientScrollTarget;
    applyAmbientFrame(ambientScrollSmooth);

    if (typeof window.addEventListener === 'function') {
      window.addEventListener('scroll', onAmbientScroll, { passive: true });
      window.addEventListener('resize', onAmbientScroll, { passive: true });
    }
  }

  /* ------------------------------------------------------------------------
     8. 3D CENTER-FOCUS INFINITE COVERFLOW CAROUSEL (REAL-TIME DRAG + INERTIA)
     ------------------------------------------------------------------------ */
  function mountCoverflow(wrap) {
    if (!wrap || wrap.dataset?.cfBound === '1') return;
    if (typeof wrap._cfCleanup === 'function') {
      wrap._cfCleanup();
      wrap._cfCleanup = null;
    }

    const stage = wrap.querySelector?.('.coverflow-stage');
    const slides = [...(wrap.querySelectorAll?.('.ev-cf-slide') || [])];
    const dots = [...(wrap.querySelectorAll?.('.ev-cf-dot') || [])];
    const prevBtn = wrap.querySelector?.('.ev-cf-prev');
    const nextBtn = wrap.querySelector?.('.ev-cf-next');
    const total = slides.length;
    if (!stage || !total) return;

    if (wrap.dataset) wrap.dataset.cfBound = '1';

    // Chặn kéo ảnh mặc định trên tất cả hình trong băng chuyền
    stage.querySelectorAll?.('img')?.forEach?.((img) => {
      img.setAttribute?.('draggable', 'false');
    });

    const mod = (n, m) => ((n % m) + m) % m;
    const lerp = (a, b, t) => a + (b - a) * t;

    let activeIndex = 0;
    let virtualIndex = 0;
    let hoveredIndex = -1;
    let isHovered = false;
    let isPointerDown = false;
    let isDragging = false;
    let suppressNextClick = false;
    let startX = 0;
    let startIndex = 0;
    let lastX = 0;
    let lastTime = 0;
    let velocityX = 0;
    let activePointerId = null;
    let lastWheelAt = 0;
    let autoTimer = 0;

    function getSteps() {
      const vw = window.innerWidth || 1200;
      const stageW = stage.clientWidth || vw;
      const isThemes = stage.classList?.contains?.('coverflow-stage--themes');
      if (vw <= 768) {
        const mobileStep = Math.max(220, Math.round(stageW * 0.88));
        return isThemes
          ? { s1: mobileStep, s2: Math.round(mobileStep * 1.65) }
          : { s1: Math.max(195, Math.round(stageW * 0.78)), s2: Math.round(stageW * 1.35) };
      }
      if (isThemes) {
        return { s1: 350, s2: 590 };
      }
      return { s1: 290, s2: 520 };
    }

    function applyLayout(vIndex) {
      const { s1, s2 } = getSteps();
      const half = total / 2;

      for (let i = 0; i < total; i++) {
        const slide = slides[i];
        let d = i - vIndex;
        while (d > half) d -= total;
        while (d < -half) d += total;

        const absD = Math.abs(d);
        const sign = d < 0 ? -1 : 1;
        const roundedOffset = Math.round(d);
        const isEdge = absD >= 1.5;

        if (slide.dataset) {
          slide.dataset.offset = String(roundedOffset);
        }

        if (absD > 2.6) {
          slide.style.transform = 'translate(-50%, -50%) scale(0.6)';
          slide.style.opacity = '0';
          slide.style.filter = 'blur(4px)';
          slide.style.zIndex = '1';
          slide.style.pointerEvents = 'none';
          slide.classList.remove('is-center', 'is-hovered', 'is-active-trio');
          slide.classList.add('is-edge-card');
          continue;
        }

        let tx, scale, opacity, blur, zIndex;
        const isMobileVp = (window.innerWidth || 1200) <= 768;
        const centerScale = isMobileVp ? 1.0 : 1.08;
        if (absD <= 1) {
          tx = sign * lerp(0, s1, absD);
          scale = lerp(centerScale, isMobileVp ? 0.84 : 0.88, absD);
          opacity = lerp(1, isMobileVp ? 0.55 : 0.82, absD);
          blur = lerp(0, 1.5, absD);
          zIndex = absD < 0.45 ? 10 : 6;
        } else if (absD <= 2) {
          const t = absD - 1;
          tx = sign * lerp(s1, s2, t);
          scale = lerp(isMobileVp ? 0.84 : 0.88, 0.74, t);
          opacity = lerp(isMobileVp ? 0.55 : 0.82, isMobileVp ? 0 : 0.48, t);
          blur = lerp(1.5, 3.5, t);
          zIndex = absD < 1.5 ? 6 : 3;
        } else {
          const t = Math.min(1, (absD - 2) / 0.6);
          tx = sign * lerp(s2, s2 + 50, t);
          scale = lerp(0.74, 0.6, t);
          opacity = lerp(0.48, 0, t);
          blur = lerp(3.5, 5, t);
          zIndex = 1;
        }

        const isSlideHovered = !isDragging && !isEdge && i === hoveredIndex;
        let ty = 0;
        if (isSlideHovered) {
          scale = absD < 0.35 ? 1.14 : 1.04;
          ty = -10;
          zIndex = 25;
          blur = 0;
          opacity = 1;
        }

        slide.style.transform = `translate(calc(-50% + ${tx.toFixed(1)}px), calc(-50% + ${ty}px)) scale(${scale.toFixed(4)})`;
        slide.style.opacity = opacity.toFixed(3);
        slide.style.filter = blur > 0.05 ? `blur(${blur.toFixed(2)}px)` : 'blur(0px)';
        slide.style.zIndex = String(zIndex);
        slide.style.pointerEvents = isEdge ? 'none' : 'auto';
        slide.classList.toggle('is-center', absD < 0.35);
        slide.classList.toggle('is-active-trio', !isEdge);
        slide.classList.toggle('is-edge-card', isEdge);
        slide.classList.toggle('is-hovered', isSlideHovered);
      }
    }

    function syncDots() {
      const idx = mod(Math.round(activeIndex), total);
      dots.forEach((dot, i) => {
        dot.classList.toggle('is-active', i === idx);
        dot.setAttribute?.('aria-selected', String(i === idx));
      });
    }

    function goTo(targetIndex, useSnapTransition = false) {
      activeIndex = mod(targetIndex, total);
      virtualIndex = activeIndex;
      hideHoverPopoverFn?.(true);
      stage.classList.remove('is-dragging');
      stage.classList.toggle('is-snapping', useSnapTransition);
      applyLayout(activeIndex);
      syncDots();
    }

    const onDragStart = (e) => {
      e.preventDefault();
    };

    const onPointerDown = (e) => {
      if (e.button && e.button !== 0) return;
      // Không nuốt thao tác chạm vào các nút hành động (So sánh, Chọn ngày thuê, Yêu thích, Link)
      if (e.target && e.target.closest?.('button, a, [data-act], input, select')) {
        return;
      }
      isPointerDown = true;
      isDragging = false;
      startX = e.clientX;
      lastX = e.clientX;
      lastTime = performance.now();
      velocityX = 0;
      startIndex = activeIndex;
      activePointerId = e.pointerId;
    };

    const onPointerMove = (e) => {
      if (!isPointerDown || e.pointerId !== activePointerId) return;
      const deltaX = e.clientX - startX;

      if (!isDragging && Math.abs(deltaX) > 6) {
        isDragging = true;
        hoveredIndex = -1;
        stage.classList.remove('is-snapping');
        stage.classList.add('is-dragging');
        try {
          stage.setPointerCapture?.(e.pointerId);
        } catch {
          // Bỏ qua nếu trình duyệt không hỗ trợ pointer capture
        }
      }

      if (!isDragging) return;

      const now = performance.now();
      const dt = Math.max(8, now - lastTime);
      const instantV = (e.clientX - lastX) / dt;
      velocityX = velocityX * 0.55 + instantV * 0.45;
      lastX = e.clientX;
      lastTime = now;

      const { s1 } = getSteps();
      virtualIndex = startIndex - deltaX / s1;
      applyLayout(virtualIndex);
    };

    const finishDrag = (e) => {
      if (!isPointerDown || (e && e.pointerId !== activePointerId)) return;
      isPointerDown = false;
      const pid = activePointerId;
      activePointerId = null;

      if (!isDragging) return;
      isDragging = false;

      try {
        stage.releasePointerCapture?.(pid);
      } catch {
        // Bỏ qua nếu đã giải phóng
      }

      suppressNextClick = true;
      setTimeout(() => {
        suppressNextClick = false;
      }, 90);

      // Tính quán tính khi vuốt nhanh (tối đa ±2 bước thẻ)
      let momentumSteps = 0;
      if (Math.abs(velocityX) > 0.32) {
        momentumSteps = Math.max(-2, Math.min(2, Math.round(-velocityX * 1.45)));
      }
      const snapped = Math.round(virtualIndex + momentumSteps);
      goTo(snapped, true);
    };

    const onStageClickCapture = (e) => {
      if (suppressNextClick) {
        e.preventDefault();
        e.stopPropagation();
      }
    };

    const onStageClick = (e) => {
      if (suppressNextClick) return;
      const slide = e.target.closest?.('.ev-cf-slide');
      if (!slide) return;
      const idx = Number(slide.dataset.cfIndex);
      if (Number.isFinite(idx) && idx !== activeIndex) {
        e.preventDefault();
        goTo(idx, false);
      }
    };

    const onWheel = (e) => {
      const horiz = Math.abs(e.deltaX) > Math.abs(e.deltaY);
      if (!horiz && !e.shiftKey) return;
      const delta = horiz ? e.deltaX : e.deltaY;
      if (Math.abs(delta) < 12) return;
      e.preventDefault();
      const now = performance.now();
      if (now - lastWheelAt < 220) return;
      lastWheelAt = now;
      goTo(activeIndex + (delta > 0 ? 1 : -1), true);
    };

    const onPrev = () => goTo(activeIndex - 1, false);
    const onNext = () => goTo(activeIndex + 1, false);
    const onMouseEnter = () => {
      isHovered = true;
    };
    const onMouseLeave = () => {
      isHovered = false;
      if (hoveredIndex !== -1) {
        hoveredIndex = -1;
        applyLayout(isDragging ? virtualIndex : activeIndex);
      }
    };
    const onResize = () => {
      if (!wrap.isConnected) return;
      applyLayout(isDragging ? virtualIndex : activeIndex);
    };

    const slideHoverHandlers = slides.map((slide, i) => {
      const onEnter = () => {
        if (isDragging || slide.classList.contains('is-edge-card')) return;
        hoveredIndex = i;
        applyLayout(activeIndex);
      };
      const onLeave = () => {
        if (hoveredIndex === i) {
          hoveredIndex = -1;
          applyLayout(isDragging ? virtualIndex : activeIndex);
        }
      };
      slide.addEventListener?.('mouseenter', onEnter);
      slide.addEventListener?.('mouseleave', onLeave);
      return [slide, onEnter, onLeave];
    });

    const dotHandlers = dots.map((dot, i) => {
      const fn = () => goTo(i, false);
      dot.addEventListener?.('click', fn);
      return [dot, fn];
    });

    stage.addEventListener?.('dragstart', onDragStart);
    stage.addEventListener?.('pointerdown', onPointerDown);
    stage.addEventListener?.('pointermove', onPointerMove);
    stage.addEventListener?.('pointerup', finishDrag);
    stage.addEventListener?.('pointercancel', finishDrag);
    stage.addEventListener?.('click', onStageClickCapture, true);
    stage.addEventListener?.('click', onStageClick);
    stage.addEventListener?.('wheel', onWheel, { passive: false });
    prevBtn?.addEventListener?.('click', onPrev);
    nextBtn?.addEventListener?.('click', onNext);
    wrap.addEventListener?.('pointerenter', onMouseEnter);
    wrap.addEventListener?.('pointerleave', onMouseLeave);
    window.addEventListener?.('resize', onResize, { passive: true });

    applyLayout(0);
    syncDots();

    if (!prefersReduced() && typeof setInterval === 'function') {
      autoTimer = setInterval(() => {
        if (!wrap.isConnected) {
          clearInterval(autoTimer);
          return;
        }
        if (!isHovered && !isDragging && !isPointerDown && !document.hidden) {
          goTo(activeIndex + 1, false);
        }
      }, 3500);
    }

    wrap._cfCleanup = () => {
      clearInterval(autoTimer);
      stage.removeEventListener?.('dragstart', onDragStart);
      stage.removeEventListener?.('pointerdown', onPointerDown);
      stage.removeEventListener?.('pointermove', onPointerMove);
      stage.removeEventListener?.('pointerup', finishDrag);
      stage.removeEventListener?.('pointercancel', finishDrag);
      stage.removeEventListener?.('click', onStageClickCapture, true);
      stage.removeEventListener?.('click', onStageClick);
      stage.removeEventListener?.('wheel', onWheel);
      prevBtn?.removeEventListener?.('click', onPrev);
      nextBtn?.removeEventListener?.('click', onNext);
      wrap.removeEventListener?.('pointerenter', onMouseEnter);
      wrap.removeEventListener?.('pointerleave', onMouseLeave);
      window.removeEventListener?.('resize', onResize);
      slideHoverHandlers.forEach(([s, en, lv]) => {
        s.removeEventListener?.('mouseenter', en);
        s.removeEventListener?.('mouseleave', lv);
      });
      dotHandlers.forEach(([d, fn]) => d.removeEventListener?.('click', fn));
      if (wrap.dataset) delete wrap.dataset.cfBound;
    };
  }

  function initCoverflowCarousels() {
    document.querySelectorAll?.('[data-coverflow]')?.forEach?.((wrap) => {
      mountCoverflow(wrap);
    });
  }

  /* ------------------------------------------------------------------------
     9. HOVER QUICK-PREVIEW POPOVER (TỰ ĐỘNG MỞ KHI RÊ CHUỘT VÀO ẢNH SẢN PHẨM)
     ------------------------------------------------------------------------ */
  let previewBound = false;
  let popoverEl = null;
  let hideHoverPopoverFn = null;

  function ensureHoverPopover() {
    if (popoverEl || typeof document.createElement !== 'function' || !document.body) {
      return popoverEl;
    }
    popoverEl = document.createElement('aside');
    popoverEl.id = 'ev-hover-popover';
    popoverEl.className = 'ev-hover-popover';
    popoverEl.setAttribute?.('role', 'tooltip');
    popoverEl.setAttribute?.('aria-hidden', 'true');
    document.body.appendChild?.(popoverEl);
    return popoverEl;
  }

  function initHoverQuickPreview() {
    if (previewBound || typeof document.addEventListener !== 'function') return;
    previewBound = true;

    let openTimer = 0;
    let closeTimer = 0;
    let activeTarget = null;

    const hidePopover = (immediate = false) => {
      clearTimeout(openTimer);
      clearTimeout(closeTimer);
      const pop = ensureHoverPopover();
      if (!pop) return;
      if (immediate) {
        pop.classList.remove('is-open');
        pop.setAttribute?.('aria-hidden', 'true');
        activeTarget = null;
      } else {
        closeTimer = setTimeout(() => {
          pop.classList.remove('is-open');
          pop.setAttribute?.('aria-hidden', 'true');
          activeTarget = null;
        }, 120);
      }
    };

    hideHoverPopoverFn = hidePopover;

    const showPopoverFor = (mediaEl) => {
      if (!mediaEl || !mediaEl.isConnected || activeTarget !== mediaEl) return;
      if (mediaEl.closest?.('.coverflow-stage.is-dragging')) return;
      if (mediaEl.closest?.('.ev-cf-slide.is-edge-card')) return;

      // Luôn lấy đúng data-product-id gắn trực tiếp trên thẻ card / slide đang hover
      const directCard = mediaEl.closest?.('article[data-product-id]');
      const directSlide = mediaEl.closest?.('.ev-cf-slide[data-product-id]');
      const pid =
        directCard?.dataset?.productId ||
        directSlide?.dataset?.productId ||
        mediaEl.dataset?.previewProduct;
      if (!pid || typeof window.getEventoraProductPreview !== 'function') return;
      const info = window.getEventoraProductPreview(pid);
      if (!info) return;

      const pop = ensureHoverPopover();
      if (!pop) return;

      const unit = info.mode === 'rent' ? ' / ngày' : '';
      pop.innerHTML = `
        <div class="ev-pop-eyebrow">
          <span>${info.category}</span>
          <span>★ ${info.rating} (${info.reviewCount || 12} đánh giá)</span>
        </div>
        <h4 class="ev-pop-title">${info.name}</h4>
        <p class="ev-pop-desc">${info.description}</p>
        <div class="ev-pop-specs">
          <div class="ev-pop-spec-row">
            <span class="ev-pop-spec-label">Kích thước</span>
            <span class="ev-pop-spec-val">${info.size}</span>
          </div>
          <div class="ev-pop-spec-row">
            <span class="ev-pop-spec-label">Chất liệu / Tông màu</span>
            <span class="ev-pop-spec-val">${info.material}</span>
          </div>
          <div class="ev-pop-spec-row">
            <span class="ev-pop-spec-label">Số lượng sẵn có</span>
            <span class="ev-pop-spec-val">${info.stock} bộ</span>
          </div>
        </div>
        <div class="ev-pop-footer">
          <span class="ev-pop-price">${info.priceFormatted}<small style="font-size:0.8rem;font-weight:500;opacity:0.75">${unit}</small></span>
          <span class="ev-pop-theme-tag">✦ ${info.themeLabel}</span>
        </div>
      `;

      // Định vị thông minh chống tràn viền trái / phải / dưới màn hình
      const rect = mediaEl.getBoundingClientRect();
      const vw = window.innerWidth || 1200;
      const vh = window.innerHeight || 800;
      const popW = Math.min(352, vw - 24);
      const popH = pop.offsetHeight || 268;

      let left = rect.right + 14;
      if (left + popW > vw - 12) {
        left = rect.left - popW - 14;
      }
      if (left < 12) {
        left = Math.max(12, Math.min(vw - popW - 12, rect.left + (rect.width - popW) / 2));
      }

      let top = rect.top + (rect.height - popH) / 2;
      if (top < 78) top = 78;
      if (top + popH > vh - 14) top = Math.max(78, vh - popH - 14);

      pop.style.left = `${Math.round(left)}px`;
      pop.style.top = `${Math.round(top)}px`;
      pop.setAttribute?.('aria-hidden', 'false');
      pop.classList.add('is-open');
    };

    const supportsFineHover = () =>
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(hover: hover) and (pointer: fine)').matches &&
      (window.innerWidth || 1200) > 768;

    document.addEventListener(
      'pointerover',
      (e) => {
        if (!supportsFineHover() || (e.pointerType && e.pointerType !== 'mouse')) return;
        const pop = ensureHoverPopover();
        if (pop && e.target.closest?.('#ev-hover-popover')) {
          clearTimeout(closeTimer);
          return;
        }
        const mediaEl = e.target.closest?.('[data-preview-product]');
        if (!mediaEl) return;
        if (activeTarget === mediaEl) {
          clearTimeout(closeTimer);
          return;
        }
        clearTimeout(openTimer);
        clearTimeout(closeTimer);
        activeTarget = mediaEl;
        openTimer = setTimeout(() => {
          if (!supportsFineHover()) return;
          showPopoverFor(mediaEl);
        }, 180);
      },
      { passive: true }
    );

    document.addEventListener(
      'pointerout',
      (e) => {
        const mediaEl = e.target.closest?.('[data-preview-product]');
        const inPop = e.target.closest?.('#ev-hover-popover');
        if (!mediaEl && !inPop) return;
        const related = e.relatedTarget;
        if (
          related &&
          (related.closest?.('#ev-hover-popover') ||
            (activeTarget && activeTarget.contains?.(related)))
        ) {
          return;
        }
        hidePopover(false);
      },
      { passive: true }
    );

    document.addEventListener('pointerdown', () => hidePopover(true), { passive: true });
    document.addEventListener('touchstart', () => hidePopover(true), { passive: true });
    window.addEventListener?.('scroll', () => hidePopover(true), { passive: true });
  }

  /* ------------------------------------------------------------------------
     10. RICH AMBIENT THEME BACKDROP SHIFT (ĐỔI MÀU NỀN TOÀN TRANG ĐẬM RÕ RỆT)
     ------------------------------------------------------------------------ */
  const AMBIENT_THEME_PALETTES = {
    tet: {
      label: 'Xuân Sum Vầy',
      bg: '#5C1616',
      grad: 'radial-gradient(circle at 28% 18%, #6E1B1B 0%, #5C1616 48%, #3D0E0E 100%)',
      dot: '#F4C96B',
    },
    christmas: {
      label: 'Winter Wonderland',
      bg: '#16324A',
      grad: 'radial-gradient(circle at 28% 18%, #1E4668 0%, #16324A 50%, #0E2133 100%)',
      dot: '#CFE7FA',
    },
    wedding: {
      label: 'Eternal Love',
      bg: '#5A2636',
      grad: 'radial-gradient(circle at 28% 18%, #703146 0%, #5A2636 50%, #3D1924 100%)',
      dot: '#F2CBB8',
    },
    halloween: {
      label: 'Đêm Huyền Bí',
      bg: '#2B183D',
      grad: 'radial-gradient(circle at 28% 18%, #3F225A 0%, #2B183D 50%, #190D24 100%)',
      dot: '#F59E42',
    },
    birthday: {
      label: 'Sinh Nhật Rực Rỡ',
      bg: '#5E2F26',
      grad: 'radial-gradient(circle at 28% 18%, #753B30 0%, #5E2F26 50%, #3F1E18 100%)',
      dot: '#F5C493',
    },
    valentine: {
      label: 'Lãng Mạn Valentine',
      bg: '#611D34',
      grad: 'radial-gradient(circle at 28% 18%, #7A2643 0%, #611D34 50%, #401222 100%)',
      dot: '#F6B8C8',
    },
    garden: {
      label: 'Tiệc Sân Vườn',
      bg: '#1C3A29',
      grad: 'radial-gradient(circle at 28% 18%, #264F38 0%, #1C3A29 50%, #11261A 100%)',
      dot: '#BCE0B8',
    },
    music: {
      label: 'Đêm Nhạc Đỉnh Cao',
      bg: '#192352',
      grad: 'radial-gradient(circle at 28% 18%, #243373 0%, #192352 50%, #0E1433 100%)',
      dot: '#9BB4FF',
    },
    graduation: {
      label: 'Lễ Tốt Nghiệp',
      bg: '#1B2D47',
      grad: 'radial-gradient(circle at 28% 18%, #253E61 0%, #1B2D47 50%, #101C2E 100%)',
      dot: '#E5C687',
    },
    moon: {
      label: 'Đêm Hội Trăng Rằm',
      bg: '#1D2448',
      grad: 'radial-gradient(circle at 28% 18%, #293366 0%, #1D2448 50%, #11152E 100%)',
      dot: '#F4C167',
    },
    corporate: {
      label: 'Hội Nghị Doanh Nghiệp',
      bg: '#1D2F42',
      grad: 'radial-gradient(circle at 28% 18%, #274059 0%, #1D2F42 50%, #121E2B 100%)',
      dot: '#D9C298',
    },
    vintage: {
      label: 'Cổ Điển Vintage',
      bg: '#4A3422',
      grad: 'radial-gradient(circle at 28% 18%, #61452E 0%, #4A3422 50%, #302115 100%)',
      dot: '#E8C58E',
    },
    sakura: {
      label: 'Sắc Hoa Anh Đào',
      bg: '#5B283C',
      grad: 'radial-gradient(circle at 28% 18%, #73344D 0%, #5B283C 50%, #3D1927 100%)',
      dot: '#F7C6D6',
    },
    boho: {
      label: 'Bohemian Tự Do',
      bg: '#4F3321',
      grad: 'radial-gradient(circle at 28% 18%, #66422C 0%, #4F3321 50%, #332014 100%)',
      dot: '#E8BC89',
    },
    cyber: {
      label: 'Cyber Neon Future',
      bg: '#201545',
      grad: 'radial-gradient(circle at 28% 18%, #2E1F63 0%, #201545 50%, #120B2B 100%)',
      dot: '#7CE8FF',
    },
    gala: {
      label: 'Gala Hoàng Gia',
      bg: '#162620',
      grad: 'radial-gradient(circle at 28% 18%, #1F382F 0%, #162620 50%, #0D1814 100%)',
      dot: '#E2C38B',
    },
  };

  let ambientSyncBound = false;
  let backdropVeilEl = null;
  let resetAmbientThemeFn = null;

  function ensureBackdropVeil() {
    if (
      backdropVeilEl ||
      typeof document.createElement !== 'function' ||
      !document.body
    ) {
      return backdropVeilEl;
    }
    backdropVeilEl = document.createElement('div');
    backdropVeilEl.className = 'ev-theme-backdrop-veil';
    backdropVeilEl.setAttribute?.('aria-hidden', 'true');
    if (typeof document.body.insertBefore === 'function') {
      document.body.insertBefore(backdropVeilEl, document.body.firstChild);
    } else {
      document.body.appendChild?.(backdropVeilEl);
    }
    return backdropVeilEl;
  }

  function initAmbientThemeSync() {
    if (ambientSyncBound || typeof document.addEventListener !== 'function') return;
    ambientSyncBound = true;

    let activeSection = null;
    let activeCardEl = null;

    const getBadge = (section) => {
      if (!section) return null;
      let badge = section.querySelector?.(':scope > .ev-ambient-theme-badge');
      if (!badge && typeof document.createElement === 'function') {
        badge = document.createElement('div');
        badge.className = 'ev-ambient-theme-badge';
        badge.setAttribute?.('aria-hidden', 'true');
        section.appendChild?.(badge);
      }
      return badge;
    };

    const clearAmbientTheme = () => {
      if (activeSection) {
        const badge = activeSection.querySelector?.(':scope > .ev-ambient-theme-badge');
        badge?.classList?.remove('is-visible');
      }
      if (document.body) {
        document.body.classList?.remove('theme-hover-active');
        document.body.style.backgroundColor = '';
      }
      const veil = ensureBackdropVeil();
      veil?.classList?.remove('is-active');
      activeSection = null;
      activeCardEl = null;
    };

    resetAmbientThemeFn = clearAmbientTheme;

    document.addEventListener(
      'pointerover',
      (e) => {
        if (isCoarsePointer()) return;
        const card = e.target.closest?.('[data-ambient-theme]');
        if (!card || card === activeCardEl) return;

        const section = card.closest?.('.ev-section');
        if (!section) return;

        if (activeSection && activeSection !== section) {
          const prevBadge = activeSection.querySelector?.(':scope > .ev-ambient-theme-badge');
          prevBadge?.classList?.remove('is-visible');
        }

        const key = card.dataset?.ambientTheme || 'gala';
        const palette = AMBIENT_THEME_PALETTES[key] || AMBIENT_THEME_PALETTES.gala;
        const label = card.dataset?.ambientLabel || palette.label;

        if (document.body) {
          document.body.style.backgroundColor = palette.bg;
          document.body.classList?.add('theme-hover-active');
        }
        const veil = ensureBackdropVeil();
        if (veil) {
          veil.style.background = palette.grad;
          veil.classList.add('is-active');
        }

        const badge = getBadge(section);
        if (badge) {
          badge.style.setProperty('--ev-amb-dot', palette.dot);
          badge.innerHTML = `<span class="ev-ambient-theme-dot"></span><span>Không gian chủ đề: ${label}</span>`;
          badge.classList.add('is-visible');
        }

        activeSection = section;
        activeCardEl = card;
      },
      { passive: true }
    );

    document.addEventListener(
      'pointerout',
      (e) => {
        if (!activeCardEl) return;
        const card = e.target.closest?.('[data-ambient-theme]');
        if (card !== activeCardEl) return;
        const related = e.relatedTarget;
        if (related && activeCardEl.contains?.(related)) return;
        if (related && related.closest?.('[data-ambient-theme]')) return;

        clearAmbientTheme();
      },
      { passive: true }
    );
  }

  /* ------------------------------------------------------------------------
     11. THREE.JS 3D MYSTERY CARD STAGE (RAYCASTER HOVER, GLINT & GOLD BURST)
     ------------------------------------------------------------------------ */
  function drawWrappedText(ctx, text, x, y, maxWidth, lineHeight) {
    const words = String(text || '').split(/\s+/);
    let line = '';
    let curY = y;
    for (let i = 0; i < words.length; i++) {
      const test = line ? line + ' ' + words[i] : words[i];
      if (ctx.measureText(test).width > maxWidth && line) {
        ctx.fillText(line, x, curY);
        line = words[i];
        curY += lineHeight;
      } else {
        line = test;
      }
    }
    if (line) ctx.fillText(line, x, curY);
    return curY;
  }

  function createPaperGrainBump() {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 4200; i++) {
      const x = (i * 53) % 256;
      const y = (i * 97) % 256;
      const v = 112 + (i % 34);
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.fillRect(x, y, 2, 1);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(2, 3);
    return tex;
  }

  function createMysteryFrontTexture(idx, title, subtitle) {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 730;
    const ctx = c.getContext('2d');

    // Nền giấy mỹ thuật xanh rêu hoàng gia #162620
    const bg = ctx.createRadialGradient(256, 220, 30, 256, 365, 480);
    bg.addColorStop(0, '#243F35');
    bg.addColorStop(0.55, '#162620');
    bg.addColorStop(1, '#0A1410');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 512, 730);

    // Khung ép kim vàng champagne đôi
    ctx.strokeStyle = '#C9A25D';
    ctx.lineWidth = 4;
    ctx.strokeRect(22, 22, 468, 686);
    ctx.strokeStyle = 'rgba(233, 206, 150, 0.48)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(36, 36, 440, 658);

    // Họa tiết góc nghệ thuật
    for (const [cx, cy] of [[36, 36], [476, 36], [36, 694], [476, 694]]) {
      ctx.fillStyle = '#E9CE96';
      ctx.beginPath();
      ctx.arc(cx, cy, 5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Nhãn phụ trên cùng
    ctx.fillStyle = '#E9CE96';
    ctx.font = '600 18px "Be Vietnam Pro", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(subtitle.toUpperCase(), 256, 98);

    // Biểu tượng ép kim riêng cho từng lá bài
    ctx.save();
    ctx.translate(256, 318);
    ctx.strokeStyle = '#E9CE96';
    ctx.fillStyle = 'rgba(201, 162, 93, 0.14)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, 96, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = 'rgba(233, 206, 150, 0.55)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(0, 0, 82, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = '#FED392';
    ctx.fillStyle = '#FED392';
    ctx.lineWidth = 3;
    if (idx === 0) {
      // Thiệp I · Dạ Tiệc: Ngôi sao 8 cánh hoàng gia
      ctx.beginPath();
      for (let k = 0; k < 16; k++) {
        const ang = (k * Math.PI) / 8 - Math.PI / 2;
        const r = k % 2 === 0 ? 54 : 18;
        const px = Math.cos(ang) * r;
        const py = Math.sin(ang) * r;
        if (k === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.stroke();
    } else if (idx === 1) {
      // Thiệp II · Ánh Nến: Cổng vòm & ánh nến pha lê
      ctx.beginPath();
      ctx.arc(0, -10, 42, Math.PI, 0);
      ctx.lineTo(42, 42);
      ctx.lineTo(-42, 42);
      ctx.closePath();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, -34);
      ctx.quadraticCurveTo(14, -12, 0, 8);
      ctx.quadraticCurveTo(-14, -12, 0, -34);
      ctx.fill();
      ctx.fillRect(-4, 12, 8, 28);
    } else {
      // Thiệp III · Độc Bản: Vương miện kim cương & vòng nguyệt quế
      ctx.beginPath();
      ctx.moveTo(0, -52);
      ctx.lineTo(38, 0);
      ctx.lineTo(0, 52);
      ctx.lineTo(-38, 0);
      ctx.closePath();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, -28);
      ctx.lineTo(20, 0);
      ctx.lineTo(0, 28);
      ctx.lineTo(-20, 0);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // Đường kẻ chia mảnh
    ctx.strokeStyle = 'rgba(201, 162, 93, 0.5)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(120, 468);
    ctx.lineTo(392, 468);
    ctx.stroke();

    // Tên thiệp Serif
    ctx.fillStyle = '#FAF7F2';
    ctx.font = '600 34px "Crimson Pro", Georgia, serif';
    ctx.fillText(title, 256, 535);

    ctx.fillStyle = 'rgba(221, 247, 232, 0.85)';
    ctx.font = '400 20px "Be Vietnam Pro", sans-serif';
    ctx.fillText('Nhấn để mở ưu đãi 3D', 256, 586);

    ctx.fillStyle = '#C9A25D';
    ctx.font = '600 16px "Crimson Pro", Georgia, serif';
    ctx.fillText('EVENTORA ATELIER ✦', 256, 656);

    const tex = new THREE.CanvasTexture(c);
    if (THREE.sRGBEncoding) tex.encoding = THREE.sRGBEncoding;
    tex.needsUpdate = true;
    return tex;
  }

  function createMysteryBackTexture(voucher) {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 730;
    const ctx = c.getContext('2d');

    const bg = ctx.createLinearGradient(0, 0, 512, 730);
    bg.addColorStop(0, '#FFFDF9');
    bg.addColorStop(1, '#EFE5D3');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 512, 730);

    ctx.strokeStyle = '#C9A25D';
    ctx.lineWidth = 6;
    ctx.strokeRect(20, 20, 472, 690);
    ctx.strokeStyle = 'rgba(22, 38, 32, 0.2)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(36, 36, 440, 658);

    ctx.textAlign = 'center';
    ctx.fillStyle = '#9E7B42';
    ctx.font = '600 18px "Be Vietnam Pro", sans-serif';
    ctx.fillText('CHÚC MỪNG BẠN NHẬN ĐƯỢC', 256, 118);

    ctx.fillStyle = '#162620';
    ctx.font = '700 38px "Crimson Pro", Georgia, serif';
    drawWrappedText(ctx, voucher?.title || 'Ưu đãi EVENTORA', 256, 205, 400, 46);

    ctx.fillStyle = '#4A5751';
    ctx.font = '400 22px "Be Vietnam Pro", sans-serif';
    drawWrappedText(ctx, voucher?.desc || '', 256, 310, 390, 32);

    // Khung mã Voucher nét đứt vàng champagne
    ctx.fillStyle = 'rgba(201, 162, 93, 0.16)';
    ctx.fillRect(68, 428, 376, 98);
    ctx.save();
    ctx.setLineDash([10, 6]);
    ctx.strokeStyle = '#C9A25D';
    ctx.lineWidth = 3;
    ctx.strokeRect(68, 428, 376, 98);
    ctx.restore();

    ctx.fillStyle = '#785923';
    ctx.font = '700 36px Consolas, monospace';
    ctx.fillText(voucher?.code || 'EVENTORA10', 256, 490);

    ctx.fillStyle = '#5B6761';
    ctx.font = '500 19px "Be Vietnam Pro", sans-serif';
    ctx.fillText('HSD: ' + (voucher?.expires || '2028-12-31'), 256, 608);

    ctx.fillStyle = '#9E7B42';
    ctx.font = '600 16px "Crimson Pro", Georgia, serif';
    ctx.fillText('EVENTORA ATELIER ✦ MYSTERY CARD', 256, 658);

    const tex = new THREE.CanvasTexture(c);
    if (THREE.sRGBEncoding) tex.encoding = THREE.sRGBEncoding;
    tex.needsUpdate = true;
    return tex;
  }

  function mountVoucherGame3D(hostEl, options = {}) {
    if (
      !hostEl ||
      typeof window.THREE === 'undefined' ||
      typeof document.createElement !== 'function'
    ) {
      return () => {};
    }

    hostEl.innerHTML = `<canvas class="ev-vg-canvas" aria-label="Sân khấu 3D 3 tấm thiệp mời EVENTORA"></canvas>`;
    const canvas = hostEl.querySelector('canvas');

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas,
        alpha: true,
        antialias: true,
        powerPreference: 'high-performance',
      });
    } catch {
      return () => {};
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setClearColor(0x000000, 0);
    if (THREE.ACESFilmicToneMapping) {
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.18;
    }

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 60);
    camera.position.set(0, 0.12, 10.4);
    camera.lookAt(0, 0, 0);

    const hemi = new THREE.HemisphereLight(0xfff8ea, 0x0f1f19, 0.95);
    const keyLight = new THREE.DirectionalLight(0xfff1d6, 1.35);
    keyLight.position.set(-4, 6, 8);
    const rimLight = new THREE.PointLight(0xc9a25d, 1.25, 18);
    rimLight.position.set(4.5, -2.5, 5);
    // Đèn phản chiếu ánh kim vàng quét theo con trỏ chuột
    const glintLight = new THREE.PointLight(0xffe19c, 2.8, 9);
    glintLight.position.set(0, 1.5, 4);
    scene.add(hemi, keyLight, rimLight, glintLight);

    const paperBump = createPaperGrainBump();
    const edgeMat = new THREE.MeshStandardMaterial({
      color: 0xd4ae6a,
      metalness: 0.9,
      roughness: 0.2,
    });

    const cardDefs = [
      { title: 'Thiệp I · Dạ Tiệc', subtitle: 'Gilded Emerald', baseX: -2.95 },
      { title: 'Thiệp II · Ánh Nến', subtitle: 'Champagne Reserve', baseX: 0 },
      { title: 'Thiệp III · Độc Bản', subtitle: 'Atelier Privé', baseX: 2.95 },
    ];

    const cardGeo = new THREE.BoxGeometry(2.32, 3.32, 0.085);
    const disposables = [cardGeo, paperBump, edgeMat];
    const cards = [];

    cardDefs.forEach((def, idx) => {
      const frontTex = createMysteryFrontTexture(idx, def.title, def.subtitle);
      const backTex = createMysteryBackTexture(options.initialVoucher || null);
      const frontMat = new THREE.MeshStandardMaterial({
        map: frontTex,
        bumpMap: paperBump,
        bumpScale: 0.015,
        metalness: 0.32,
        roughness: 0.34,
      });
      const backMat = new THREE.MeshStandardMaterial({
        map: backTex,
        bumpMap: paperBump,
        bumpScale: 0.01,
        metalness: 0.14,
        roughness: 0.38,
      });
      disposables.push(frontTex, backTex, frontMat, backMat);

      const mesh = new THREE.Mesh(cardGeo, [
        edgeMat,
        edgeMat,
        edgeMat,
        edgeMat,
        frontMat,
        backMat,
      ]);
      mesh.position.set(def.baseX, 0, 0);
      mesh.userData.cardIndex = idx;
      scene.add(mesh);

      cards.push({
        idx,
        mesh,
        backMat,
        baseX: def.baseX,
        curX: def.baseX,
        curY: 0,
        curZ: 0,
        curRx: 0,
        curRy: 0,
        curScale: 1,
      });
    });

    // Hệ thống hạt bụi ánh sáng vàng champagne bao quanh lá bài đang hover
    const bokehTex = createSoftBokehTexture(
      'rgba(255, 250, 232, 1)',
      'rgba(233, 206, 150, 0.78)'
    );
    if (bokehTex) disposables.push(bokehTex);

    const haloCount = 84;
    const haloPos = new Float32Array(haloCount * 3);
    const haloAngles = new Float32Array(haloCount);
    const haloRadii = new Float32Array(haloCount);
    const haloSpeeds = new Float32Array(haloCount);
    for (let i = 0; i < haloCount; i++) {
      haloAngles[i] = Math.random() * Math.PI * 2;
      haloRadii[i] = 1.25 + Math.random() * 0.95;
      haloSpeeds[i] = 0.6 + Math.random() * 1.1;
      haloPos[i * 3 + 1] = (Math.random() - 0.5) * 3.4;
    }
    const haloGeo = new THREE.BufferGeometry();
    haloGeo.setAttribute('position', new THREE.BufferAttribute(haloPos, 3));
    const haloMat = new THREE.PointsMaterial({
      color: 0xfed392,
      size: 0.24,
      map: bokehTex,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const haloPoints = new THREE.Points(haloGeo, haloMat);
    scene.add(haloPoints);
    disposables.push(haloGeo, haloMat);

    // Hệ thống pháo bụi vàng champagne khi lật bài trúng thưởng
    const burstCount = 150;
    const burstPos = new Float32Array(burstCount * 3);
    const burstVel = new Float32Array(burstCount * 3);
    const burstGeo = new THREE.BufferGeometry();
    burstGeo.setAttribute('position', new THREE.BufferAttribute(burstPos, 3));
    const burstMat = new THREE.PointsMaterial({
      color: 0xffe49e,
      size: 0.3,
      map: bokehTex,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const burstPoints = new THREE.Points(burstGeo, burstMat);
    scene.add(burstPoints);
    disposables.push(burstGeo, burstMat);

    let burstLife = 0;
    function triggerGoldBurst(originX, originY, originZ) {
      const arr = burstGeo.attributes.position.array;
      for (let i = 0; i < burstCount; i++) {
        arr[i * 3] = originX;
        arr[i * 3 + 1] = originY;
        arr[i * 3 + 2] = originZ;
        const theta = Math.random() * Math.PI * 2;
        const phi = (Math.random() - 0.35) * Math.PI;
        const spd = 0.045 + Math.random() * 0.11;
        burstVel[i * 3] = Math.cos(theta) * Math.cos(phi) * spd;
        burstVel[i * 3 + 1] = Math.sin(phi) * spd + 0.025;
        burstVel[i * 3 + 2] = Math.sin(theta) * Math.cos(phi) * spd;
      }
      burstGeo.attributes.position.needsUpdate = true;
      burstLife = 1.0;
    }

    const raycaster = new THREE.Raycaster();
    const pointerNDC = new THREE.Vector2(-9, -9);
    let hoveredIdx = -1;
    let hoverLocalX = 0;
    let hoverLocalY = 0;
    let flippedIdx =
      typeof options.initialFlippedIdx === 'number' ? options.initialFlippedIdx : -1;
    let isBusy = false;
    let disposed = false;
    let rafId = 0;

    function updateCardLayoutForWidth(w) {
      const spread = w < 640 ? 2.15 : 2.95;
      cards[0].baseX = -spread;
      cards[1].baseX = 0;
      cards[2].baseX = spread;
    }

    function resize() {
      if (disposed) return;
      const w = Math.max(1, Math.round(hostEl.clientWidth || 720));
      const h = Math.max(1, Math.round(hostEl.clientHeight || 380));
      updateCardLayoutForWidth(w);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      camera.aspect = w / h;
      camera.fov = w < 640 ? 44 : 36;
      // Tự co giãn khoảng cách camera theo chiều cao thực của khung 100dvh để 3 lá bài không bao giờ bị cắt trên/dưới
      const targetZ = h < 340 ? 11.4 : h < 420 ? 10.4 : 9.4;
      camera.position.set(0, 0.08, targetZ);
      camera.lookAt(0, 0, 0);
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    }
    resize();

    const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(resize) : null;
    ro?.observe(hostEl);
    window.addEventListener('resize', resize, { passive: true });

    const onPointerMove = (e) => {
      if (disposed || flippedIdx >= 0) return;
      const rect = canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      pointerNDC.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointerNDC.y = -(((e.clientY - rect.top) / rect.height) * 2 - 1);

      raycaster.setFromCamera(pointerNDC, camera);
      const hits = raycaster.intersectObjects(cards.map((c) => c.mesh), false);
      if (hits.length) {
        const hit = hits[0];
        hoveredIdx = hit.object.userData.cardIndex;
        const localPt = hit.object.worldToLocal(hit.point.clone());
        hoverLocalX = Math.max(-1, Math.min(1, localPt.x / 1.16));
        hoverLocalY = Math.max(-1, Math.min(1, localPt.y / 1.66));
        glintLight.position.set(hit.point.x + 0.3, hit.point.y + 0.35, hit.point.z + 1.45);
        canvas.style.cursor = 'pointer';
      } else {
        hoveredIdx = -1;
        canvas.style.cursor = 'default';
      }
    };

    const onPointerLeave = () => {
      hoveredIdx = -1;
    };

    async function pickCardByIndex(idx) {
      if (disposed || isBusy || flippedIdx >= 0) return;
      if (idx < 0 || idx >= cards.length) return;
      if (typeof options.onPickCard !== 'function') return;

      isBusy = true;
      try {
        const res = await options.onPickCard(idx);
        if (disposed) return;
        if (res && res.ok && res.voucher) {
          const nextBackTex = createMysteryBackTexture(res.voucher);
          disposables.push(nextBackTex);
          cards[idx].backMat.map = nextBackTex;
          cards[idx].backMat.needsUpdate = true;
          flippedIdx = idx;
          hoveredIdx = -1;
          triggerGoldBurst(0, 0.1, 1.8);
          setTimeout(() => {
            if (!disposed && typeof options.onRevealComplete === 'function') {
              options.onRevealComplete(res);
            }
          }, 560);
        }
      } finally {
        isBusy = false;
      }
    }

    window.__flipVoucherCard3D = pickCardByIndex;

    const onClick = async (e) => {
      if (disposed || isBusy || flippedIdx >= 0) return;
      const rect = canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      pointerNDC.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointerNDC.y = -(((e.clientY - rect.top) / rect.height) * 2 - 1);
      raycaster.setFromCamera(pointerNDC, camera);
      const hits = raycaster.intersectObjects(cards.map((c) => c.mesh), false);
      if (!hits.length) return;
      await pickCardByIndex(hits[0].object.userData.cardIndex);
    };

    canvas.addEventListener('pointermove', onPointerMove, { passive: true });
    canvas.addEventListener('pointerleave', onPointerLeave, { passive: true });
    canvas.addEventListener('click', onClick);

    const startTime = performance.now();

    function animate() {
      if (disposed) {
        rafId = 0;
        return;
      }
      rafId = requestAnimationFrame(animate);
      const t = (performance.now() - startTime) * 0.001;

      for (let i = 0; i < cards.length; i++) {
        const c = cards[i];
        const idleFloat = Math.sin(t * 1.55 + i * 1.35) * 0.09;
        let tx = c.baseX;
        let ty = idleFloat;
        let tz = 0;
        let rx = 0;
        let ry = Math.sin(t * 0.7 + i) * 0.04;
        let sc = 1;

        if (flippedIdx >= 0) {
          if (i === flippedIdx) {
            tx = 0;
            ty = 0.05 + idleFloat * 0.45;
            tz = 1.95;
            ry = Math.PI;
            rx = Math.sin(t * 1.1) * 0.03;
            sc = 1.14;
          } else {
            tx = c.baseX * 1.12;
            ty = -0.15 + idleFloat * 0.3;
            tz = -1.35;
            ry = i < flippedIdx ? 0.24 : -0.24;
            sc = 0.84;
          }
        } else if (hoveredIdx >= 0) {
          if (i === hoveredIdx) {
            ty = 0.24 + idleFloat * 0.35;
            tz = 1.25;
            ry = hoverLocalX * 0.42;
            rx = -hoverLocalY * 0.3;
            sc = 1.08;
          } else {
            tz = -0.5;
            sc = 0.94;
          }
        }

        c.curX += (tx - c.curX) * 0.11;
        c.curY += (ty - c.curY) * 0.11;
        c.curZ += (tz - c.curZ) * 0.11;
        c.curRx += (rx - c.curRx) * 0.13;
        c.curRy += (ry - c.curRy) * 0.11;
        c.curScale += (sc - c.curScale) * 0.11;

        c.mesh.position.set(c.curX, c.curY, c.curZ);
        c.mesh.rotation.set(c.curRx, c.curRy, 0);
        c.mesh.scale.setScalar(c.curScale);
      }

      // Quầng bụi vàng champagne bao quanh riêng lá bài đang hover
      const focusIdx = flippedIdx >= 0 ? flippedIdx : hoveredIdx;
      const targetHaloOpacity = focusIdx >= 0 ? 0.88 : 0.0;
      haloMat.opacity += (targetHaloOpacity - haloMat.opacity) * 0.1;
      if (focusIdx >= 0 && haloMat.opacity > 0.02) {
        const fc = cards[focusIdx];
        const hArr = haloGeo.attributes.position.array;
        for (let i = 0; i < haloCount; i++) {
          const ang = haloAngles[i] + t * haloSpeeds[i];
          const r = haloRadii[i];
          hArr[i * 3] = fc.curX + Math.cos(ang) * r;
          hArr[i * 3 + 1] = fc.curY + (((hArr[i * 3 + 1] + 0.012 + 1.8) % 3.6) - 1.8);
          hArr[i * 3 + 2] = fc.curZ + Math.sin(ang) * 0.55 + 0.25;
        }
        haloGeo.attributes.position.needsUpdate = true;
      }

      // Pháo bụi vàng champagne khi lật bài
      if (burstLife > 0.01) {
        const bArr = burstGeo.attributes.position.array;
        for (let i = 0; i < burstCount; i++) {
          bArr[i * 3] += burstVel[i * 3];
          bArr[i * 3 + 1] += burstVel[i * 3 + 1];
          bArr[i * 3 + 2] += burstVel[i * 3 + 2];
          burstVel[i * 3 + 1] -= 0.0014;
        }
        burstGeo.attributes.position.needsUpdate = true;
        burstLife *= 0.965;
        burstMat.opacity = Math.min(1, burstLife * 1.25);
      } else {
        burstMat.opacity = 0;
      }

      // Nếu không hover, ánh kim nhẹ quét tự động qua sân khấu
      if (hoveredIdx < 0) {
        glintLight.position.set(Math.sin(t * 0.9) * 3.5, 1.4, 4.4);
      }

      renderer.render(scene, camera);
    }
    animate();

    return () => {
      disposed = true;
      if (window.__flipVoucherCard3D === pickCardByIndex) {
        delete window.__flipVoucherCard3D;
      }
      cancelAnimationFrame(rafId);
      ro?.disconnect();
      window.removeEventListener('resize', resize);
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerleave', onPointerLeave);
      canvas.removeEventListener('click', onClick);
      disposables.forEach((d) => {
        try {
          d.dispose?.();
        } catch {
          // Bỏ qua lỗi giải phóng
        }
      });
      renderer.dispose();
    };
  }

  /* ------------------------------------------------------------------------
     12. HOMEPAGE 3D SCROLLYTELLING (READ-ONLY SCROLL) + EDITORIAL PARALLAX
     ------------------------------------------------------------------------ */
  function initHomeEditorialParallax() {
    if (typeof window === 'undefined' || typeof document === 'undefined') return () => {};
    if (
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return () => {};
    }

    let rafPending = false;
    const update = () => {
      rafPending = false;
      const vh = window.innerHeight || 800;
      document.querySelectorAll?.('.ev-parallax-media')?.forEach?.((el) => {
        if (typeof el.getBoundingClientRect !== 'function') return;
        const rect = el.getBoundingClientRect();
        if (rect.bottom < -80 || rect.top > vh + 80) return;
        const centerProgress = (rect.top + rect.height * 0.5 - vh * 0.5) / vh;
        const offset = Math.max(-28, Math.min(28, centerProgress * -36));
        el.style.transform = `translate3d(0, ${offset.toFixed(1)}px, 0) scale(1.06)`;
      });
    };

    const onScroll = () => {
      if (rafPending) return;
      rafPending = true;
      requestAnimationFrame(update);
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    update();

    return () => {
      window.removeEventListener?.('scroll', onScroll);
    };
  }

  function mountHomeScrollytelling3D(sectionEl) {
    if (!sectionEl) return () => {};

    const canvas = sectionEl.querySelector?.('#home-scrolly-canvas');
    const acts = Array.from(sectionEl.querySelectorAll?.('.ev-scrolly-act') || []);
    const dots = Array.from(sectionEl.querySelectorAll?.('.ev-scrolly-dot') || []);
    const fillEl = sectionEl.querySelector?.('.ev-scrolly-fill');
    const counterEl = sectionEl.querySelector?.('.ev-scrolly-counter');

    let targetProgress = 0;
    let curProgress = 0;
    let lastActIdx = -1;

    const computeScrollProgress = () => {
      if (typeof sectionEl.getBoundingClientRect !== 'function') return;
      const rect = sectionEl.getBoundingClientRect();
      const scrollable = Math.max(1, sectionEl.offsetHeight - (window.innerHeight || 800));
      const p = Math.max(0, Math.min(1, -rect.top / scrollable));
      targetProgress = p;

      const actIdx = p < 0.25 ? 0 : p < 0.5 ? 1 : p < 0.75 ? 2 : 3;
      if (actIdx !== lastActIdx) {
        lastActIdx = actIdx;
        acts.forEach((el, i) => el.classList.toggle('is-active', i === actIdx));
        dots.forEach((d, i) => d.classList.toggle('is-active', i === actIdx));
        if (counterEl) {
          counterEl.textContent = `0${actIdx + 1} / 04`;
        }
      }
      if (fillEl) {
        fillEl.style.height = `${(p * 100).toFixed(1)}%`;
      }
    };

    const dotScrollRatios = [0.02, 0.34, 0.66, 0.96];
    const dotClickHandlers = dots.map((dot, idx) => {
      const fn = () => {
        const scrollable = Math.max(1, sectionEl.offsetHeight - (window.innerHeight || 800));
        const sectionTop = sectionEl.getBoundingClientRect().top + (window.scrollY || 0);
        const ratio = dotScrollRatios[idx] ?? idx * 0.32;
        const dest = sectionTop + scrollable * ratio;
        window.scrollTo({ top: dest, behavior: 'smooth' });
      };
      dot.addEventListener?.('click', fn);
      return [dot, fn];
    });

    window.addEventListener('scroll', computeScrollProgress, { passive: true });
    computeScrollProgress();

    // Nếu không có Three.js (ví dụ chạy trong môi trường test Node) thì vẫn giữ UI 4 chặng hoạt động đầy đủ
    if (!canvas || typeof window.THREE === 'undefined') {
      return () => {
        window.removeEventListener?.('scroll', computeScrollProgress);
        dotClickHandlers.forEach(([d, fn]) => d.removeEventListener?.('click', fn));
      };
    }

    const THREE = window.THREE;
    let scrollyRenderer;
    try {
      scrollyRenderer = new THREE.WebGLRenderer({
        canvas,
        antialias: true,
        alpha: false,
        powerPreference: 'high-performance',
      });
    } catch {
      return () => {
        window.removeEventListener?.('scroll', computeScrollProgress);
        dotClickHandlers.forEach(([d, fn]) => d.removeEventListener?.('click', fn));
      };
    }

    const scrollyScene = new THREE.Scene();
    scrollyScene.background = new THREE.Color(0x0a130f);
    scrollyScene.fog = new THREE.FogExp2(0x0a130f, 0.0045);

    const stickyHost = canvas.parentElement || sectionEl;
    const w0 = Math.max(320, stickyHost.clientWidth || window.innerWidth || 1200);
    const h0 = Math.max(320, stickyHost.clientHeight || window.innerHeight || 800);
    const scrollyCamera = new THREE.PerspectiveCamera(40, w0 / h0, 0.1, 180);

    scrollyRenderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    scrollyRenderer.setSize(w0, h0, false);
    if ('shadowMap' in scrollyRenderer) {
      scrollyRenderer.shadowMap.enabled = true;
      scrollyRenderer.shadowMap.type = THREE.PCFSoftShadowMap;
    }
    if ('SRGBColorSpace' in THREE && 'outputColorSpace' in scrollyRenderer) {
      scrollyRenderer.outputColorSpace = THREE.SRGBColorSpace;
    } else if ('sRGBEncoding' in THREE) {
      scrollyRenderer.outputEncoding = THREE.sRGBEncoding;
    }
    if ('ACESFilmicToneMapping' in THREE) {
      scrollyRenderer.toneMapping = THREE.ACESFilmicToneMapping;
      scrollyRenderer.toneMappingExposure = 0.96;
    }

    const disposables = [];
    const fallbackDisposables = [];
    const glbDisposables = [];
    const track = (x) => {
      disposables.push(x);
      return x;
    };
    const trackFallback = (x) => {
      fallbackDisposables.push(x);
      return x;
    };
    const disposeList = (list) => {
      while (list.length) {
        const item = list.pop();
        try {
          item?.dispose?.();
        } catch {}
      }
    };

    // Tạo môi trường phản chiếu buổi tối sang trọng bằng PMREMGenerator (chỉ tạo ánh kim lên vàng & gương, không làm lóa tường trắng)
    try {
      if (typeof THREE.PMREMGenerator === 'function') {
        const pmrem = new THREE.PMREMGenerator(scrollyRenderer);
        const envScene = new THREE.Scene();
        envScene.background = new THREE.Color(0x060c09);
        const envBoxGeo = new THREE.BoxGeometry(1, 1, 1);
        const envRoomMat = new THREE.MeshBasicMaterial({ color: 0x0b1511, side: THREE.BackSide });
        const envRoom = new THREE.Mesh(envBoxGeo, envRoomMat);
        envRoom.scale.set(26, 16, 26);
        envRoom.position.set(0, 7, 0);
        envScene.add(envRoom);

        const panelGeo = new THREE.PlaneGeometry(1, 1);
        const panelMats = [];
        const addEnvPanel = (hex, intensity, pos, scale, rot) => {
          const mat = new THREE.MeshBasicMaterial({
            color: new THREE.Color(hex).multiplyScalar(intensity),
            side: THREE.DoubleSide,
          });
          panelMats.push(mat);
          const panel = new THREE.Mesh(panelGeo, mat);
          panel.position.set(pos[0], pos[1], pos[2]);
          panel.scale.set(scale[0], scale[1], 1);
          panel.rotation.set(rot[0], rot[1], rot[2]);
          envScene.add(panel);
        };
        addEnvPanel(0xffecd0, 0.9, [0, 14, 0], [8, 8], [Math.PI / 2, 0, 0]);
        addEnvPanel(0xffcf7a, 1.35, [12, 7.5, 6], [6, 3.8], [0, -Math.PI / 2, 0]);
        addEnvPanel(0x7ca2bf, 0.48, [-12, 6, 4], [6, 4], [0, Math.PI / 2, 0]);
        addEnvPanel(0xc9a25d, 1.15, [0, 8, 12], [8, 2.4], [0, Math.PI, 0]);
        addEnvPanel(0xffd78c, 0.65, [0, 5, -12], [7, 2.4], [0, 0, 0]);

        const envRT = pmrem.fromScene(envScene, 0.04);
        scrollyScene.environment = envRT.texture;
        track(envRT);
        pmrem.dispose();
        envBoxGeo.dispose();
        envRoomMat.dispose();
        panelGeo.dispose();
        panelMats.forEach((m) => m.dispose());
      }
    } catch {}

    // Hệ thống ánh sáng PBR tiệc tối cân bằng: có khối sáng-tối rõ nét, không chói lóa bề mặt trắng
    scrollyScene.add(new THREE.AmbientLight(0xffe9cc, 0.34));
    scrollyScene.add(new THREE.HemisphereLight(0xffebd0, 0x0b1812, 0.26));

    const keyLight = new THREE.DirectionalLight(0xffe6bf, 1.05);
    keyLight.position.set(11, 17, 12);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 2;
    keyLight.shadow.camera.far = 48;
    keyLight.shadow.camera.left = -12;
    keyLight.shadow.camera.right = 12;
    keyLight.shadow.camera.top = 12;
    keyLight.shadow.camera.bottom = -12;
    keyLight.shadow.bias = -0.0006;
    scrollyScene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0x9fb8c9, 0.34);
    fillLight.position.set(-12, 8, 6);
    scrollyScene.add(fillLight);

    const champagneStageLight = new THREE.PointLight(0xc9a25d, 1.55, 22, 1.6);
    champagneStageLight.position.set(0, 4.2, -2.6);
    scrollyScene.add(champagneStageLight);

    const champagneAisleLight = new THREE.PointLight(0xd6a656, 1.15, 16, 1.7);
    champagneAisleLight.position.set(0, 1.85, 3.1);
    scrollyScene.add(champagneAisleLight);

    const chandelierLight = new THREE.PointLight(0xffcf7c, 1.1, 20, 1.6);
    chandelierLight.position.set(0, 5.4, -1.2);
    scrollyScene.add(chandelierLight);

    // Nhóm sân khấu mặc định (fallback khi thiếu file .glb — ẩn tạm khi đang nạp GLB để không chớp cảnh cũ)
    const fallbackStageGroup = new THREE.Group();
    fallbackStageGroup.name = 'EventoraFallbackWeddingStage';
    scrollyScene.add(fallbackStageGroup);

    // Vật liệu Fallback (Lụa kem, Vàng champagne, Hoa hồng phấn, Pha lê, Lá xanh)
    const floorMat = trackFallback(
      new THREE.MeshStandardMaterial({
        color: 0x182b23,
        metalness: 0.28,
        roughness: 0.26,
      })
    );
    const aisleMat = trackFallback(
      new THREE.MeshStandardMaterial({
        color: 0xf7f1e6,
        metalness: 0.14,
        roughness: 0.18,
      })
    );
    const goldMat = trackFallback(
      new THREE.MeshStandardMaterial({
        color: 0xd9b05f,
        metalness: 0.62,
        roughness: 0.22,
        emissive: 0x5c3f0e,
        emissiveIntensity: 0.34,
      })
    );
    const silkIvoryMat = trackFallback(
      new THREE.MeshStandardMaterial({
        color: 0xfbf7f0,
        metalness: 0.04,
        roughness: 0.52,
        emissive: 0x241d15,
        emissiveIntensity: 0.12,
      })
    );
    const drapeMat = trackFallback(
      new THREE.MeshStandardMaterial({
        color: 0xf5ece0,
        metalness: 0.02,
        roughness: 0.68,
        transparent: true,
        opacity: 0.86,
        side: THREE.DoubleSide,
      })
    );
    const roseWhiteMat = trackFallback(
      new THREE.MeshStandardMaterial({
        color: 0xfffaf4,
        roughness: 0.62,
        emissive: 0x2b2219,
        emissiveIntensity: 0.14,
      })
    );
    const roseBlushMat = trackFallback(
      new THREE.MeshStandardMaterial({
        color: 0xf2c2bc,
        roughness: 0.6,
        emissive: 0x3b1f1c,
        emissiveIntensity: 0.18,
      })
    );
    const rosePeachMat = trackFallback(
      new THREE.MeshStandardMaterial({
        color: 0xe6a69c,
        roughness: 0.62,
        emissive: 0x381b16,
        emissiveIntensity: 0.16,
      })
    );
    const foliageMat = trackFallback(
      new THREE.MeshStandardMaterial({
        color: 0x365b45,
        roughness: 0.72,
      })
    );
    const crystalMat = trackFallback(
      new THREE.MeshStandardMaterial({
        color: 0xfff8e7,
        emissive: 0xffd78c,
        emissiveIntensity: 0.85,
        metalness: 0.3,
        roughness: 0.08,
      })
    );
    const flameMat = trackFallback(
      new THREE.MeshBasicMaterial({
        color: 0xffe49e,
      })
    );

    // 1. Sàn Đại Sảnh Cẩm Thạch & Lối Đi Lễ Đường (Fallback)
    const floor = new THREE.Mesh(trackFallback(new THREE.CircleGeometry(28, 64)), floorMat);
    floor.rotation.x = -Math.PI / 2;
    fallbackStageGroup.add(floor);

    const aisleRunner = new THREE.Mesh(trackFallback(new THREE.BoxGeometry(2.6, 0.03, 15.5)), aisleMat);
    aisleRunner.position.set(0, 0.015, 1.8);
    fallbackStageGroup.add(aisleRunner);

    [-1.34, 1.34].forEach((xEdge) => {
      const trim = new THREE.Mesh(trackFallback(new THREE.BoxGeometry(0.06, 0.035, 15.5)), goldMat);
      trim.position.set(xEdge, 0.018, 1.8);
      fallbackStageGroup.add(trim);
    });

    // Helper tạo cụm hoa hồng đa tầng tự nhiên (Fallback)
    const petalSphereGeo = trackFallback(new THREE.SphereGeometry(0.16, 10, 8));
    const leafGeo = trackFallback(new THREE.SphereGeometry(0.18, 8, 6));
    const roseMats = [roseWhiteMat, roseBlushMat, rosePeachMat];
    const addFloralCluster = (parent, cx, cy, cz, count = 7, spread = 0.28, scaleBase = 1) => {
      for (let k = 0; k < Math.max(2, Math.floor(count * 0.45)); k++) {
        const leaf = new THREE.Mesh(leafGeo, foliageMat);
        leaf.position.set(
          cx + (Math.random() - 0.5) * spread * 1.4,
          cy + (Math.random() - 0.5) * spread * 1.1,
          cz + (Math.random() - 0.5) * spread * 1.1
        );
        leaf.scale.set(scaleBase * 1.25, scaleBase * 0.45, scaleBase * 0.9);
        leaf.rotation.set(Math.random() * 2, Math.random() * 2, Math.random() * 2);
        parent.add(leaf);
      }
      for (let k = 0; k < count; k++) {
        const rose = new THREE.Mesh(petalSphereGeo, roseMats[k % roseMats.length]);
        rose.position.set(
          cx + (Math.random() - 0.5) * spread,
          cy + (Math.random() - 0.5) * spread * 0.85,
          cz + (Math.random() - 0.5) * spread
        );
        const s = scaleBase * (0.65 + Math.random() * 0.55);
        rose.scale.set(s, s * 0.82, s);
        parent.add(rose);
      }
    };

    // 2. Lễ Đài Cưới 3 Bậc + Cổng Vòm Hoa + Bánh Cưới (Fallback)
    const altarGroup = new THREE.Group();
    altarGroup.position.set(0, 0, -6.2);
    fallbackStageGroup.add(altarGroup);

    [
      { r: 4.3, h: 0.22, y: 0.11 },
      { r: 3.65, h: 0.22, y: 0.33 },
      { r: 3.05, h: 0.22, y: 0.55 },
    ].forEach((step) => {
      const m = new THREE.Mesh(trackFallback(new THREE.CylinderGeometry(step.r, step.r + 0.08, step.h, 56)), silkIvoryMat);
      m.position.y = step.y;
      altarGroup.add(m);

      const rim = new THREE.Mesh(trackFallback(new THREE.TorusGeometry(step.r + 0.01, 0.025, 12, 64)), goldMat);
      rim.rotation.x = Math.PI / 2;
      rim.position.y = step.y + step.h * 0.48;
      altarGroup.add(rim);
    });

    const mainArch = new THREE.Mesh(trackFallback(new THREE.TorusGeometry(2.65, 0.065, 18, 72, Math.PI)), goldMat);
    mainArch.position.set(0, 1.9, -0.4);
    altarGroup.add(mainArch);

    const innerArch = new THREE.Mesh(trackFallback(new THREE.TorusGeometry(2.35, 0.035, 14, 64, Math.PI)), goldMat);
    innerArch.position.set(0, 1.9, -0.4);
    altarGroup.add(innerArch);

    [-2.65, 2.65].forEach((ax) => {
      const post = new THREE.Mesh(trackFallback(new THREE.CylinderGeometry(0.06, 0.075, 1.35, 16)), goldMat);
      post.position.set(ax, 1.25, -0.4);
      altarGroup.add(post);

      const drape = new THREE.Mesh(trackFallback(new THREE.CylinderGeometry(0.28, 0.52, 3.6, 16, 1, true)), drapeMat);
      drape.position.set(ax * 0.94, 2.4, -0.48);
      altarGroup.add(drape);
    });

    for (let i = 0; i <= 18; i++) {
      const theta = (0.04 + (i / 18) * 0.92) * Math.PI;
      const fx = Math.cos(theta) * 2.55;
      const fy = 1.9 + Math.sin(theta) * 2.55;
      addFloralCluster(altarGroup, fx, fy, -0.32, 6, 0.42, 0.95);
    }
    addFloralCluster(altarGroup, -2.55, 0.95, -0.1, 10, 0.6, 1.15);
    addFloralCluster(altarGroup, 2.55, 0.95, -0.1, 10, 0.6, 1.15);

    const cakeTable = new THREE.Mesh(trackFallback(new THREE.CylinderGeometry(0.68, 0.72, 0.92, 32)), silkIvoryMat);
    cakeTable.position.set(0, 1.12, 0.35);
    altarGroup.add(cakeTable);

    const cakeStand = new THREE.Mesh(trackFallback(new THREE.CylinderGeometry(0.46, 0.2, 0.14, 24)), goldMat);
    cakeStand.position.set(0, 1.65, 0.35);
    altarGroup.add(cakeStand);

    [
      { r: 0.38, h: 0.26, y: 1.85 },
      { r: 0.28, h: 0.24, y: 2.1 },
      { r: 0.19, h: 0.21, y: 2.32 },
    ].forEach((tier) => {
      const tMesh = new THREE.Mesh(trackFallback(new THREE.CylinderGeometry(tier.r, tier.r, tier.h, 28)), roseWhiteMat);
      tMesh.position.set(0, tier.y, 0.35);
      altarGroup.add(tMesh);

      const tGold = new THREE.Mesh(trackFallback(new THREE.TorusGeometry(tier.r + 0.005, 0.012, 10, 36)), goldMat);
      tGold.rotation.x = Math.PI / 2;
      tGold.position.set(0, tier.y - tier.h * 0.45, 0.35);
      altarGroup.add(tGold);
    });
    addFloralCluster(altarGroup, 0, 2.48, 0.35, 5, 0.18, 0.45);

    // 3. 8 Trụ Hoa Cưới & Nến Pha Lê (Fallback)
    const pillarGeo = trackFallback(new THREE.CylinderGeometry(0.18, 0.22, 0.95, 20));
    const candleGeo = trackFallback(new THREE.CylinderGeometry(0.045, 0.045, 0.26, 12));
    const flameGeo = trackFallback(new THREE.SphereGeometry(0.042, 8, 8));
    [-2.4, 0.4, 3.2, 6.0].forEach((pz) => {
      [-1.78, 1.78].forEach((px) => {
        const pil = new THREE.Mesh(pillarGeo, silkIvoryMat);
        pil.position.set(px, 0.475, pz);
        fallbackStageGroup.add(pil);

        const cap = new THREE.Mesh(trackFallback(new THREE.CylinderGeometry(0.24, 0.22, 0.05, 20)), goldMat);
        cap.position.set(px, 0.97, pz);
        fallbackStageGroup.add(cap);

        addFloralCluster(fallbackStageGroup, px, 1.12, pz, 6, 0.34, 0.78);

        const cnd = new THREE.Mesh(candleGeo, silkIvoryMat);
        cnd.position.set(px * 0.84, 0.14, pz + 0.22);
        fallbackStageGroup.add(cnd);

        const flm = new THREE.Mesh(flameGeo, flameMat);
        flm.position.set(px * 0.84, 0.3, pz + 0.22);
        fallbackStageGroup.add(flm);
      });
    });

    // 4. Đèn Chùm Pha Lê 3 Tầng (Fallback)
    const chandelier = new THREE.Group();
    chandelier.position.set(0, 5.7, -0.5);
    fallbackStageGroup.add(chandelier);

    const rod = new THREE.Mesh(trackFallback(new THREE.CylinderGeometry(0.03, 0.03, 2.4, 12)), goldMat);
    rod.position.y = 1.2;
    chandelier.add(rod);

    const crystalDropGeo = trackFallback(new THREE.OctahedronGeometry(0.075, 0));
    [
      { r: 1.55, y: 0.25, n: 22 },
      { r: 1.05, y: -0.25, n: 16 },
      { r: 0.56, y: -0.7, n: 10 },
    ].forEach((ring) => {
      const hoop = new THREE.Mesh(trackFallback(new THREE.TorusGeometry(ring.r, 0.03, 14, 56)), goldMat);
      hoop.rotation.x = Math.PI / 2;
      hoop.position.y = ring.y;
      chandelier.add(hoop);

      for (let j = 0; j < ring.n; j++) {
        const ang = (j / ring.n) * Math.PI * 2;
        const drop = new THREE.Mesh(crystalDropGeo, crystalMat);
        drop.position.set(Math.cos(ang) * ring.r, ring.y - 0.16, Math.sin(ang) * ring.r);
        drop.scale.set(0.75, 1.65, 0.75);
        chandelier.add(drop);
      }
    });

    // 5. 6 Bàn Tiệc Cưới & Ghế Chiavari (Fallback)
    const clothGeo = trackFallback(new THREE.CylinderGeometry(1.05, 1.18, 0.84, 32));
    const vaseStemGeo = trackFallback(new THREE.CylinderGeometry(0.035, 0.09, 0.56, 12));
    const chairSeatGeo = trackFallback(new THREE.CylinderGeometry(0.21, 0.2, 0.05, 14));
    const chairLegGeo = trackFallback(new THREE.CylinderGeometry(0.025, 0.025, 0.44, 8));
    const chairBackGeo = trackFallback(new THREE.TorusGeometry(0.18, 0.022, 8, 18, Math.PI));

    [
      [-4.6, -2.2],
      [4.6, -2.2],
      [-4.8, 1.5],
      [4.8, 1.5],
      [-4.6, 5.2],
      [4.6, 5.2],
    ].forEach(([tx, tz]) => {
      const tableGrp = new THREE.Group();
      tableGrp.position.set(tx, 0, tz);
      fallbackStageGroup.add(tableGrp);

      const cloth = new THREE.Mesh(clothGeo, silkIvoryMat);
      cloth.position.y = 0.42;
      tableGrp.add(cloth);

      const goldTrim = new THREE.Mesh(trackFallback(new THREE.TorusGeometry(1.06, 0.018, 10, 42)), goldMat);
      goldTrim.rotation.x = Math.PI / 2;
      goldTrim.position.y = 0.84;
      tableGrp.add(goldTrim);

      const stem = new THREE.Mesh(vaseStemGeo, goldMat);
      stem.position.y = 1.12;
      tableGrp.add(stem);
      addFloralCluster(tableGrp, 0, 1.44, 0, 6, 0.36, 0.82);

      for (let c = 0; c < 3; c++) {
        const ca = (c / 3) * Math.PI * 2;
        const fl = new THREE.Mesh(flameGeo, flameMat);
        fl.position.set(Math.cos(ca) * 0.36, 0.96, Math.sin(ca) * 0.36);
        tableGrp.add(fl);
      }

      for (let ch = 0; ch < 6; ch++) {
        const ang = (ch / 6) * Math.PI * 2;
        const cx = Math.cos(ang) * 1.42;
        const cz = Math.sin(ang) * 1.42;
        const chair = new THREE.Group();
        chair.position.set(cx, 0, cz);
        chair.rotation.y = -ang + Math.PI / 2;

        const seat = new THREE.Mesh(chairSeatGeo, silkIvoryMat);
        seat.position.y = 0.46;
        chair.add(seat);

        const leg = new THREE.Mesh(chairLegGeo, goldMat);
        leg.position.y = 0.22;
        chair.add(leg);

        const back = new THREE.Mesh(chairBackGeo, goldMat);
        back.position.set(0, 0.72, 0.16);
        chair.add(back);

        tableGrp.add(chair);
      }
    });

    // 6. Hạt ánh sáng Fairy Lights vàng ấm bay nhẹ trong không gian
    const dustCount = 180;
    const dustPos = new Float32Array(dustCount * 3);
    const dustVel = new Float32Array(dustCount);
    for (let i = 0; i < dustCount; i++) {
      dustPos[i * 3] = (Math.random() - 0.5) * 20;
      dustPos[i * 3 + 1] = 0.6 + Math.random() * 8.4;
      dustPos[i * 3 + 2] = (Math.random() - 0.5) * 18;
      dustVel[i] = 0.0025 + Math.random() * 0.005;
    }
    const dustGeo = track(new THREE.BufferGeometry());
    dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));

    let dustTex = null;
    try {
      const sp = document.createElement('canvas');
      sp.width = 64;
      sp.height = 64;
      const sctx = sp.getContext('2d');
      const g = sctx.createRadialGradient(32, 32, 2, 32, 32, 30);
      g.addColorStop(0, 'rgba(255, 232, 178, 1)');
      g.addColorStop(0.45, 'rgba(201, 162, 93, 0.55)');
      g.addColorStop(1, 'rgba(201, 162, 93, 0)');
      sctx.fillStyle = g;
      sctx.fillRect(0, 0, 64, 64);
      dustTex = track(new THREE.CanvasTexture(sp));
    } catch {}

    const dustMat = track(
      new THREE.PointsMaterial({
        color: 0xffe4a8,
        size: 0.14,
        map: dustTex || undefined,
        transparent: true,
        opacity: 0.72,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      })
    );
    const dustPoints = new THREE.Points(dustGeo, dustMat);
    scrollyScene.add(dustPoints);

    // Đường bay Camera cho cảnh Fallback mặc định (4 chặng)
    const fallbackCamStops = [
      { pos: [0, 3.1, 10.6], look: [0, 2.2, -5.8] },
      { pos: [0.3, 2.45, 2.4], look: [0, 2.25, -6.2] },
      { pos: [6.8, 2.8, 2.8], look: [-0.8, 1.5, -1.8] },
      { pos: [0, 6.2, 12.6], look: [0, 1.8, -3.2] },
    ];

    // Góc xoay ban đầu của mô hình Isometric để mặt tiền nhà kính nằm cân đối phía sau tiêu đề Hero
    const INITIAL_MODEL_YAW = -0.22;
    const rotateAroundY = (pt, angle) => {
      const c = Math.cos(angle);
      const s = Math.sin(angle);
      return [pt[0] * c + pt[2] * s, pt[1], -pt[0] * s + pt[2] * c];
    };

    // Đường bay Camera 4 chặng quanh mô hình sảnh tiệc cưới Isometric (wedding-stage.glb)
    // Tọa độ cục bộ của mô hình sau chuẩn hóa: X ∈ [-8, 8], Y ∈ [0, 8.3], Z ∈ [-7.25, 7.25] (mặt tiền mở về +Z)
    const glbCamStops = [
      // Chặng 01 / 04: Toàn cảnh Isometric gần & nổi khối rõ toàn bộ nhà kính và đế đất phía sau tiêu đề Hero
      {
        pos: [10.8, 8.6, 13.8],
        look: [-1.15, 2.4, -0.45],
      },
      // Chặng 02 / 04: Zoom mượt vào lối đi gương phản chiếu và hàng hoa nến lung linh
      {
        pos: rotateAroundY([1.05, 1.95, 7.65], INITIAL_MODEL_YAW),
        look: rotateAroundY([0.0, 1.2, -0.35], INITIAL_MODEL_YAW),
      },
      // Chặng 03 / 04: Cận cảnh sân khấu chính, cổng vòm hoa Gazebo và bàn tiệc Chiavari
      {
        pos: rotateAroundY([-4.75, 3.05, 3.8], INITIAL_MODEL_YAW),
        look: rotateAroundY([0.25, 2.25, -2.55], INITIAL_MODEL_YAW),
      },
      // Chặng 04 / 04: Góc nhìn từ trên cao xuống toàn bộ sảnh tiệc lung linh ánh đèn
      {
        pos: rotateAroundY([-4.2, 14.6, 10.2], INITIAL_MODEL_YAW),
        look: rotateAroundY([0.0, 1.15, -0.55], INITIAL_MODEL_YAW),
      },
    ];

    let activeCamStops = fallbackCamStops;
    let glbLoaded = false;
    let heroModelPivot = null;

    const tmpPos = new THREE.Vector3();
    const tmpLook = new THREE.Vector3();

    const lerpVal = (a, b, t) => a + (b - a) * t;
    const sampleCamPath = (p) => {
      const stops = activeCamStops;
      const maxSeg = stops.length - 1;
      const clamped = Math.max(0, Math.min(1, p));
      const scaled = clamped * maxSeg;
      const i = Math.min(maxSeg - 1, Math.floor(scaled));
      const t = scaled - i;
      const ease = t * t * (3 - 2 * t);
      const a = stops[i];
      const b = stops[i + 1];
      tmpPos.set(
        lerpVal(a.pos[0], b.pos[0], ease),
        lerpVal(a.pos[1], b.pos[1], ease),
        lerpVal(a.pos[2], b.pos[2], ease)
      );
      tmpLook.set(
        lerpVal(a.look[0], b.look[0], ease),
        lerpVal(a.look[1], b.look[1], ease),
        lerpVal(a.look[2], b.look[2], ease)
      );
    };

    const updateSize = () => {
      if (!stickyHost.isConnected) return;
      const w = stickyHost.clientWidth || window.innerWidth || 1200;
      const h = stickyHost.clientHeight || window.innerHeight || 800;
      if (w <= 0 || h <= 0) return;
      const aspect = w / h;
      scrollyCamera.aspect = aspect;
      scrollyCamera.fov = aspect < 1.1 ? 40 + (1.1 - Math.max(0.55, aspect)) * 28 : 40;
      scrollyCamera.updateProjectionMatrix();
      scrollyRenderer.setSize(w, h, false);
    };

    let ro = null;
    if (typeof ResizeObserver === 'function') {
      ro = new ResizeObserver(() => updateSize());
      ro.observe(stickyHost);
    }
    window.addEventListener('resize', updateSize, { passive: true });

    let isVisible = true;
    let scrollyRafId = 0;
    let disposed = false;
    const startAt = performance.now();

    // Tích hợp THREE.GLTFLoader nạp assets/models/wedding-stage.glb
    // Hỗ trợ cả chạy qua server HTTP (fetch .glb trực tiếp) LẪN mở trực tiếp file:/// (nạp qua gói offline wedding-stage.glb.js)
    const isFileProtocol = typeof window !== 'undefined' && window.location && window.location.protocol === 'file:';
    let fallbackRevealTimer = 0;
    const revealFallbackStage = () => {
      if (disposed || glbLoaded) return;
      fallbackStageGroup.visible = true;
    };

    if (typeof THREE.GLTFLoader === 'function') {
      fallbackStageGroup.visible = false;
      fallbackRevealTimer = window.setTimeout(revealFallbackStage, 900);

      try {
        const gltfLoader = new THREE.GLTFLoader();
        if (typeof gltfLoader.register === 'function') {
          gltfLoader.register((parser) => ({
            name: 'KHR_materials_emissive_strength',
            extendMaterialParams(materialIndex, materialParams) {
              const matDef = parser.json.materials?.[materialIndex];
              const ext = matDef?.extensions?.KHR_materials_emissive_strength;
              if (ext && typeof ext.emissiveStrength === 'number') {
                materialParams.emissiveIntensity = Math.min(ext.emissiveStrength * 0.45, 3.8);
              }
              return Promise.resolve();
            },
          }));
        }

        const mountLoadedGltf = (gltf) => {
          const loadedModel = gltf?.scene || gltf?.scenes?.[0];
          if (!loadedModel) {
            revealFallbackStage();
            return;
          }

          const collectDisposables = (rootObj) => {
            const seen = new Set();
            const addUnique = (res) => {
              if (res && !seen.has(res)) {
                seen.add(res);
                glbDisposables.push(res);
              }
            };
            rootObj.traverse((node) => {
              if (!node.isMesh) return;
              addUnique(node.geometry);
              const mats = Array.isArray(node.material) ? node.material : [node.material];
              mats.forEach((mat) => {
                if (!mat) return;
                addUnique(mat);
                ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'emissiveMap', 'aoMap', 'alphaMap'].forEach(
                  (texKey) => {
                    if (mat[texKey]) addUnique(mat[texKey]);
                  }
                );
              });
            });
          };

          collectDisposables(loadedModel);
          if (disposed) {
            disposeList(glbDisposables);
            return;
          }

          // Tinh chỉnh vật liệu kính, kim loại, đổ bóng & ánh sáng phát quang từ Blender để lên khối sâu, không chói trắng
          loadedModel.traverse((node) => {
            if (!node.isMesh) return;
            const mats = Array.isArray(node.material) ? node.material : [node.material];
            let isGlassMesh = false;
            mats.forEach((mat) => {
              if (!mat) return;
              const matName = String(mat.name || '');
              if (matName.includes('Glass')) {
                isGlassMesh = true;
                mat.transparent = true;
                mat.depthWrite = false;
                mat.side = THREE.DoubleSide;
                if (matName.includes('Conservatory_Glass')) {
                  mat.opacity = Math.min(mat.opacity ?? 0.24, 0.16);
                }
                if ('envMapIntensity' in mat) mat.envMapIntensity = 0.65;
              } else if (matName.includes('Mirrored_Aisle') || matName.includes('BronzeGold') || matName.includes('Gold')) {
                mat.envMapIntensity = 1.25;
              } else if ('envMapIntensity' in mat) {
                // Giữ envMap dịu trên tường đá vôi, khăn bàn & hoa để không bị chói/bợt sáng
                mat.envMapIntensity = 0.2;
              }
              if (matName.includes('Warm_Flame_Emit')) {
                mat.emissiveIntensity = Math.max(mat.emissiveIntensity || 1, 3.6);
              } else if (matName.includes('Crystal_Warm_Emit')) {
                mat.emissiveIntensity = Math.max(mat.emissiveIntensity || 1, 2.8);
              }
              mat.needsUpdate = true;
            });
            node.castShadow = !isGlassMesh;
            node.receiveShadow = !isGlassMesh;
          });

          // Căn giữa tâm mô hình đặt đáy tại y = 0 & chuẩn hóa tỷ lệ bằng THREE.Box3
          loadedModel.updateMatrixWorld(true);
          const bbox = new THREE.Box3().setFromObject(loadedModel);
          const size = bbox.getSize(new THREE.Vector3());
          const center = bbox.getCenter(new THREE.Vector3());
          const maxDim = Math.max(size.x, size.y, size.z, 0.001);
          const normalizedScale = 16.0 / maxDim;

          loadedModel.scale.setScalar(normalizedScale);
          loadedModel.position.set(
            -center.x * normalizedScale,
            -bbox.min.y * normalizedScale,
            -center.z * normalizedScale
          );

          heroModelPivot = new THREE.Group();
          heroModelPivot.name = 'EventoraWeddingStageGLB';
          heroModelPivot.rotation.y = INITIAL_MODEL_YAW;
          heroModelPivot.add(loadedModel);

          if (fallbackRevealTimer) {
            clearTimeout(fallbackRevealTimer);
            fallbackRevealTimer = 0;
          }

          // Xóa toàn bộ sân khấu hình học tự vẽ cũ khi load GLB thành công
          scrollyScene.remove(fallbackStageGroup);
          disposeList(fallbackDisposables);

          scrollyScene.add(heroModelPivot);
          activeCamStops = glbCamStops;
          glbLoaded = true;

          sampleCamPath(curProgress);
          scrollyCamera.position.copy(tmpPos);
          scrollyCamera.lookAt(tmpLook);
          scrollyRenderer.render(scrollyScene, scrollyCamera);
        };

        const parseBase64Glb = (b64) => {
          if (disposed || !b64 || typeof window.atob !== 'function') {
            revealFallbackStage();
            return;
          }
          try {
            const binary = window.atob(b64);
            const len = binary.length;
            const bytes = new Uint8Array(len);
            for (let i = 0; i < len; i++) {
              bytes[i] = binary.charCodeAt(i);
            }
            gltfLoader.parse(bytes.buffer, '', mountLoadedGltf, revealFallbackStage);
          } catch {
            revealFallbackStage();
          }
        };

        const loadOfflineGlbBundle = () => {
          if (disposed) return;
          if (typeof window.__EVENTORA_WEDDING_STAGE_GLB_B64__ === 'string' && window.__EVENTORA_WEDDING_STAGE_GLB_B64__) {
            parseBase64Glb(window.__EVENTORA_WEDDING_STAGE_GLB_B64__);
            return;
          }
          if (!document?.head?.appendChild) {
            revealFallbackStage();
            return;
          }
          const existing = document.getElementById('ev-wedding-stage-glb-bundle');
          if (existing) {
            existing.addEventListener('load', () => parseBase64Glb(window.__EVENTORA_WEDDING_STAGE_GLB_B64__), { once: true });
            existing.addEventListener('error', revealFallbackStage, { once: true });
            return;
          }
          const script = document.createElement('script');
          script.id = 'ev-wedding-stage-glb-bundle';
          script.src = 'assets/models/wedding-stage.glb.js';
          script.async = true;
          script.onload = () => parseBase64Glb(window.__EVENTORA_WEDDING_STAGE_GLB_B64__);
          script.onerror = () => revealFallbackStage();
          document.head.appendChild(script);
        };

        if (isFileProtocol) {
          // Khi mở trực tiếp index.html bằng file:///, nạp qua gói offline để tránh bị trình duyệt chặn CORS
          loadOfflineGlbBundle();
        } else {
          gltfLoader.load(
            'assets/models/wedding-stage.glb',
            mountLoadedGltf,
            undefined,
            () => {
              // Nếu tải HTTP lỗi, thử nạp gói offline trước khi fallback về scene mặc định
              loadOfflineGlbBundle();
            }
          );
        }
      } catch {
        revealFallbackStage();
      }
    }

    sampleCamPath(0);
    scrollyCamera.position.copy(tmpPos);
    scrollyCamera.lookAt(tmpLook);
    scrollyRenderer.render(scrollyScene, scrollyCamera);
    requestAnimationFrame(() => updateSize());

    const animate = (now) => {
      if (disposed || !isVisible || !sectionEl.isConnected) {
        scrollyRafId = 0;
        return;
      }
      scrollyRafId = requestAnimationFrame(animate);

      const t = (now - startAt) * 0.001;
      curProgress += (targetProgress - curProgress) * 0.085;
      sampleCamPath(curProgress);

      const swayAmp = glbLoaded ? 0.09 : 0.12;
      scrollyCamera.position.set(
        tmpPos.x + Math.sin(t * 0.38) * swayAmp,
        tmpPos.y + Math.cos(t * 0.46) * 0.05,
        tmpPos.z
      );
      scrollyCamera.lookAt(tmpLook);

      if (glbLoaded && heroModelPivot) {
        // Nhịp thở ánh nến & đèn chùm vàng champagne dịu ấm, không gây chói
        champagneStageLight.intensity = 1.52 + Math.sin(t * 1.8) * 0.16;
        champagneAisleLight.intensity = 1.12 + Math.cos(t * 2.1) * 0.12;
        chandelierLight.intensity = 1.08 + Math.sin(t * 2.5) * 0.12;
      } else {
        // Hoạt ảnh nhẹ cho cảnh fallback mặc định
        chandelier.rotation.y = t * 0.14;
        chandelierLight.intensity = 1.6 + Math.sin(t * 2.4) * 0.2;
        champagneStageLight.intensity = 1.9 + Math.cos(t * 1.9) * 0.2;
      }

      const pAttr = dustGeo.getAttribute('position');
      for (let i = 0; i < dustCount; i++) {
        let y = pAttr.getY(i) + dustVel[i];
        if (y > 9.0) y = 0.6;
        pAttr.setY(i, y);
      }
      pAttr.needsUpdate = true;
      dustPoints.rotation.y = t * 0.022;

      scrollyRenderer.render(scrollyScene, scrollyCamera);
    };

    let io = null;
    if (typeof IntersectionObserver === 'function') {
      io = new IntersectionObserver(
        (entries) => {
          isVisible = Boolean(entries[0]?.isIntersecting);
          if (isVisible && !scrollyRafId && !disposed) {
            updateSize();
            scrollyRafId = requestAnimationFrame(animate);
          }
        },
        { threshold: 0.01 }
      );
      io.observe(sectionEl);
    }

    scrollyRafId = requestAnimationFrame(animate);

    return () => {
      disposed = true;
      if (fallbackRevealTimer) clearTimeout(fallbackRevealTimer);
      if (scrollyRafId) cancelAnimationFrame(scrollyRafId);
      io?.disconnect();
      ro?.disconnect();
      window.removeEventListener?.('resize', updateSize);
      window.removeEventListener?.('scroll', computeScrollProgress);
      dotClickHandlers.forEach(([d, fn]) => d.removeEventListener?.('click', fn));
      disposeList(fallbackDisposables);
      disposeList(glbDisposables);
      disposeList(disposables);
      scrollyRenderer.dispose();
    };
  }

  /* ------------------------------------------------------------------------
     13. INTERACTIVE 360° HOME STUDIO 3D PREVIEW ("NHÌN THẤY Ý TƯỞNG TRƯỚC KHI TỔ CHỨC")
     ------------------------------------------------------------------------ */
  function mountHomeStudioPreview3D(host) {
    if (!host || typeof window.THREE === 'undefined') return () => {};
    const canvas = host.querySelector?.('.ev-home-studio-3d-canvas');
    if (!canvas) return () => {};

    const THREE = window.THREE;
    let previewRenderer;
    try {
      previewRenderer = new THREE.WebGLRenderer({
        canvas,
        antialias: true,
        alpha: false,
        powerPreference: 'high-performance',
      });
    } catch {
      return () => {};
    }

    const pScene = new THREE.Scene();
    pScene.background = new THREE.Color(0x14241e);
    pScene.fog = new THREE.FogExp2(0x14241e, 0.024);

    const w0 = Math.max(280, host.clientWidth || 640);
    const h0 = Math.max(220, host.clientHeight || 380);
    const pCamera = new THREE.PerspectiveCamera(42, w0 / h0, 0.1, 100);

    previewRenderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    previewRenderer.setSize(w0, h0, false);
    if ('ACESFilmicToneMapping' in THREE) {
      previewRenderer.toneMapping = THREE.ACESFilmicToneMapping;
      previewRenderer.toneMappingExposure = 1.24;
    }

    const disposables = [];
    const track = (x) => {
      disposables.push(x);
      return x;
    };

    // Hệ đèn studio sáng rực, rõ nét
    pScene.add(new THREE.AmbientLight(0xfff5e4, 1.35));
    pScene.add(new THREE.HemisphereLight(0xfff2d6, 0x1b362b, 1.0));
    const dirKey = new THREE.DirectionalLight(0xfff3d8, 2.1);
    dirKey.position.set(7, 11, 9);
    pScene.add(dirKey);
    const dirRim = new THREE.DirectionalLight(0xfed392, 1.1);
    dirRim.position.set(-8, 6, -6);
    pScene.add(dirRim);
    const stagePt = new THREE.PointLight(0xffd78c, 3.2, 26);
    stagePt.position.set(0, 3.8, 1.2);
    pScene.add(stagePt);

    const floorMat = track(new THREE.MeshStandardMaterial({ color: 0x1b3229, metalness: 0.25, roughness: 0.34 }));
    const goldMat = track(
      new THREE.MeshStandardMaterial({
        color: 0xdcb464,
        metalness: 0.55,
        roughness: 0.22,
        emissive: 0x6a4b14,
        emissiveIntensity: 0.4,
      })
    );
    const ivoryMat = track(
      new THREE.MeshStandardMaterial({
        color: 0xfaf7f2,
        metalness: 0.06,
        roughness: 0.36,
        emissive: 0x262018,
        emissiveIntensity: 0.14,
      })
    );
    const blushMat = track(
      new THREE.MeshStandardMaterial({
        color: 0xf2cfc5,
        metalness: 0.04,
        roughness: 0.46,
        emissive: 0x301d19,
        emissiveIntensity: 0.16,
      })
    );

    const stageGroup = new THREE.Group();
    pScene.add(stageGroup);

    // Sàn sảnh tiệc + vòng viền vàng champagne
    const floor = new THREE.Mesh(track(new THREE.CircleGeometry(14, 56)), floorMat);
    floor.rotation.x = -Math.PI / 2;
    stageGroup.add(floor);

    const ringFloor = new THREE.Mesh(track(new THREE.RingGeometry(4.4, 4.5, 64)), goldMat);
    ringFloor.rotation.x = -Math.PI / 2;
    ringFloor.position.y = 0.015;
    stageGroup.add(ringFloor);

    // Bục sân khấu 2 tầng
    const deck1 = new THREE.Mesh(track(new THREE.CylinderGeometry(3.2, 3.45, 0.34, 48)), floorMat);
    deck1.position.set(0, 0.17, -1.2);
    stageGroup.add(deck1);

    const deckRim = new THREE.Mesh(track(new THREE.TorusGeometry(3.22, 0.045, 16, 64)), goldMat);
    deckRim.rotation.x = Math.PI / 2;
    deckRim.position.set(0, 0.34, -1.2);
    stageGroup.add(deckRim);

    // Cổng vòm hoa hoàng gia
    const arch = new THREE.Mesh(track(new THREE.TorusGeometry(2.55, 0.085, 18, 72, Math.PI)), goldMat);
    arch.position.set(0, 0.34, -1.6);
    stageGroup.add(arch);

    const flowerGeo = track(new THREE.DodecahedronGeometry(0.22, 0));
    for (let i = 0; i < 11; i++) {
      const th = (0.1 + (i / 10) * 0.8) * Math.PI;
      const fl = new THREE.Mesh(flowerGeo, i % 2 === 0 ? ivoryMat : blushMat);
      fl.position.set(Math.cos(th) * 2.55, 0.34 + Math.sin(th) * 2.55, -1.52 + (i % 2 ? 0.1 : -0.1));
      fl.scale.setScalar(0.82 + (i % 3) * 0.22);
      stageGroup.add(fl);
    }

    // Cụm bàn tiệc & nến bố trí phía trước sân khấu
    const tTopGeo = track(new THREE.CylinderGeometry(0.75, 0.75, 0.07, 24));
    const tLegGeo = track(new THREE.CylinderGeometry(0.08, 0.15, 0.78, 14));
    const cndGeo = track(new THREE.CylinderGeometry(0.05, 0.05, 0.24, 10));
    [
      [-2.8, 2.2],
      [0, 2.7],
      [2.8, 2.2],
    ].forEach(([tx, tz]) => {
      const top = new THREE.Mesh(tTopGeo, ivoryMat);
      top.position.set(tx, 0.82, tz);
      stageGroup.add(top);
      const leg = new THREE.Mesh(tLegGeo, goldMat);
      leg.position.set(tx, 0.4, tz);
      stageGroup.add(leg);
      const cnd = new THREE.Mesh(cndGeo, goldMat);
      cnd.position.set(tx, 0.98, tz);
      stageGroup.add(cnd);
    });

    // 160 hạt bụi ánh sáng vàng champagne
    const dCount = 160;
    const dPos = new Float32Array(dCount * 3);
    for (let i = 0; i < dCount; i++) {
      dPos[i * 3] = (Math.random() - 0.5) * 12;
      dPos[i * 3 + 1] = 0.4 + Math.random() * 5.2;
      dPos[i * 3 + 2] = (Math.random() - 0.5) * 12;
    }
    const dGeo = track(new THREE.BufferGeometry());
    dGeo.setAttribute('position', new THREE.BufferAttribute(dPos, 3));
    const dMat = track(
      new THREE.PointsMaterial({
        color: 0xfed392,
        size: 0.11,
        transparent: true,
        opacity: 0.85,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      })
    );
    const dPts = new THREE.Points(dGeo, dMat);
    stageGroup.add(dPts);

    // Kéo chuột / cảm ứng để xoay 360° trực tiếp
    let targetYaw = 0.35;
    let currentYaw = 0.35;
    let targetPitch = 0.28;
    let currentPitch = 0.28;
    let dragging = false;
    let lastX = 0;
    let lastY = 0;

    const onDown = (e) => {
      dragging = true;
      lastX = e.clientX;
      lastY = e.clientY;
      host.classList.add('is-dragging');
      try {
        host.setPointerCapture?.(e.pointerId);
      } catch {}
    };
    const onMove = (e) => {
      if (!dragging) return;
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      lastX = e.clientX;
      lastY = e.clientY;
      targetYaw -= dx * 0.0085;
      targetPitch = Math.max(0.12, Math.min(0.68, targetPitch + dy * 0.005));
    };
    const onUp = (e) => {
      if (!dragging) return;
      dragging = false;
      host.classList.remove('is-dragging');
      try {
        host.releasePointerCapture?.(e.pointerId);
      } catch {}
    };

    host.addEventListener?.('pointerdown', onDown);
    host.addEventListener?.('pointermove', onMove);
    host.addEventListener?.('pointerup', onUp);
    host.addEventListener?.('pointercancel', onUp);

    const updateSize = () => {
      if (!host.isConnected) return;
      const w = host.clientWidth || 640;
      const h = host.clientHeight || 380;
      if (w <= 0 || h <= 0) return;
      pCamera.aspect = w / h;
      pCamera.updateProjectionMatrix();
      previewRenderer.setSize(w, h, false);
    };

    let ro = null;
    if (typeof ResizeObserver === 'function') {
      ro = new ResizeObserver(() => updateSize());
      ro.observe(host);
    }
    window.addEventListener('resize', updateSize, { passive: true });

    let isVisible = true;
    let rafId = 0;
    let disposed = false;

    const renderFrame = () => {
      const radius = 9.4;
      pCamera.position.set(
        Math.sin(currentYaw) * Math.cos(currentPitch) * radius,
        1.1 + Math.sin(currentPitch) * radius * 0.85,
        Math.cos(currentYaw) * Math.cos(currentPitch) * radius
      );
      pCamera.lookAt(0, 1.35, 0);
      previewRenderer.render(pScene, pCamera);
    };

    renderFrame();
    requestAnimationFrame(() => updateSize());

    const animate = () => {
      if (disposed || !isVisible || !host.isConnected) {
        rafId = 0;
        return;
      }
      rafId = requestAnimationFrame(animate);
      if (!dragging) {
        targetYaw += 0.0032;
      }
      currentYaw += (targetYaw - currentYaw) * 0.09;
      currentPitch += (targetPitch - currentPitch) * 0.09;
      dPts.rotation.y += 0.002;
      renderFrame();
    };

    let io = null;
    if (typeof IntersectionObserver === 'function') {
      io = new IntersectionObserver(
        (entries) => {
          isVisible = Boolean(entries[0]?.isIntersecting);
          if (isVisible && !rafId && !disposed) {
            updateSize();
            rafId = requestAnimationFrame(animate);
          }
        },
        { threshold: 0.01 }
      );
      io.observe(host);
    }

    rafId = requestAnimationFrame(animate);

    return () => {
      disposed = true;
      if (rafId) cancelAnimationFrame(rafId);
      io?.disconnect();
      ro?.disconnect();
      window.removeEventListener?.('resize', updateSize);
      host.removeEventListener?.('pointerdown', onDown);
      host.removeEventListener?.('pointermove', onMove);
      host.removeEventListener?.('pointerup', onUp);
      host.removeEventListener?.('pointercancel', onUp);
      disposables.forEach((d) => {
        try {
          d.dispose?.();
        } catch {}
      });
      previewRenderer.dispose();
    };
  }

  /* ------------------------------------------------------------------------
     PUBLIC HOOKS
     ------------------------------------------------------------------------ */
  function refreshProEffects() {
    resetAmbientThemeFn?.();
    initAmbientEventProps();
    bindGlobalPointerEffects();
    attachAuroraAndCardFoil();
    initSplitTextHeadings();
    markMagneticButtons();
    initCoverflowCarousels();
    initHoverQuickPreview();
    initAmbientThemeSync();

    cleanupParticles();
    const hero = document.querySelector?.('.ev-hero');
    if (hero) {
      mountChampagneBokehOrbs(hero, 240, true);
    }
    const studioShowcase = document.querySelector?.('.ev-studio-showcase');
    if (studioShowcase) {
      mountChampagneBokehOrbs(studioShowcase, 180, false);
    }
  }

  window.refreshProEffects = refreshProEffects;
  window.initCoverflowCarousels = initCoverflowCarousels;
  window.triggerCurtainWipe = triggerCurtainWipe;
  window.mountVoucherGame3D = mountVoucherGame3D;
  window.mountHomeScrollytelling3D = mountHomeScrollytelling3D;
  window.mountHomeStudioPreview3D = mountHomeStudioPreview3D;
  window.initHomeEditorialParallax = initHomeEditorialParallax;
})();
