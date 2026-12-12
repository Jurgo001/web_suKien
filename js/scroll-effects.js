'use strict';

/* ==========================================================================
   EVENTORA V3 — SCROLL-DRIVEN SCRUBBING & LUXURY SCROLL CHOREOGRAPHY (60FPS)
   Cơ chế: requestAnimationFrame + Lerp (thuận & nghịch mượt mà theo cuộn chuột)
   Tính năng:
     1. Scroll Progress Line (#scroll-progress-line) & Sticky Glass Header
     2. Scroll-Linked Dual Horizontal Tracks (Chữ Serif + Ảnh không gian)
     3. Split Horizontal Fly-In (2 cột & thẻ bay từ 2 bên vào khớp vị trí)
     4. Sticky Card Stacking (Xếp chồng thẻ Gói dịch vụ có chiều sâu 3D)
     5. Image Curtain Reveal, Counters, Parallax, 3D Stage Sync & Ornaments
   ========================================================================== */

(() => {
  const prefersReduced = () =>
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let revealObserver = null;
  let counterObserver = null;
  let scrubRafId = 0;

  // Trạng thái lerp cho Scroll-Driven Scrubbing
  let targetScrollY = 0;
  let smoothScrollY = 0;

  // Cache các phần tử tham gia Scrubbing theo trang hiện tại
  let scrubTracksEl = null;
  let flyItems = [];
  let convergeItems = [];
  let stackItems = [];
  let ornamentItems = [];

  const byId = (id) =>
    typeof document.getElementById === 'function'
      ? document.getElementById(id)
      : document.querySelector?.('#' + id) || null;

  const RING_RADIUS = 20;
  const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

  function clamp01(v) {
    return Math.max(0, Math.min(1, v));
  }

  function ensureHeaderProgressLine() {
    const header = byId('header');
    if (!header) return null;
    let line = header.querySelector?.('#scroll-progress-line');
    if (!line && typeof document.createElement === 'function') {
      line = document.createElement('div');
      line.id = 'scroll-progress-line';
      line.className = 'ev-scroll-progress';
      line.setAttribute?.('aria-hidden', 'true');
      header.appendChild?.(line);
    }
    return line;
  }

  function ensureBackTopRing() {
    const topBtn = byId('top');
    if (!topBtn) return null;
    let ring = topBtn.querySelector?.('.ev-top-ring-progress');
    if (!ring && typeof document.createElementNS === 'function') {
      const svgNS = 'http://www.w3.org/2000/svg';
      const svg = document.createElementNS(svgNS, 'svg');
      svg.setAttribute?.('class', 'ev-top-ring');
      svg.setAttribute?.('viewBox', '0 0 48 48');
      svg.setAttribute?.('aria-hidden', 'true');

      const track = document.createElementNS(svgNS, 'circle');
      track.setAttribute?.('class', 'ev-top-ring-track');
      track.setAttribute?.('cx', '24');
      track.setAttribute?.('cy', '24');
      track.setAttribute?.('r', String(RING_RADIUS));

      ring = document.createElementNS(svgNS, 'circle');
      ring.setAttribute?.('class', 'ev-top-ring-progress');
      ring.setAttribute?.('cx', '24');
      ring.setAttribute?.('cy', '24');
      ring.setAttribute?.('r', String(RING_RADIUS));
      ring.style.strokeDasharray = String(RING_CIRCUMFERENCE);
      ring.style.strokeDashoffset = String(RING_CIRCUMFERENCE);

      svg.appendChild?.(track);
      svg.appendChild?.(ring);
      topBtn.appendChild?.(svg);
    }
    return ring;
  }

  function animateCounter(el) {
    if (!el || el.dataset?.counted === '1') return;
    if (el.dataset) el.dataset.counted = '1';

    const raw = String(el.dataset?.countTarget || el.textContent || '').trim();
    if (el.dataset) el.dataset.countTarget = raw;
    const match = raw.match(/^(\d+(?:\.\d+)?)(.*)$/);
    if (!match || prefersReduced() || typeof requestAnimationFrame !== 'function') {
      return;
    }

    const target = Number(match[1]);
    const suffix = match[2] || '';
    const duration = 900;
    const startTime = performance.now();

    function step(now) {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      const current = Math.round(target * eased);
      el.textContent = String(current) + suffix;
      if (progress < 1) {
        requestAnimationFrame(step);
      } else {
        el.textContent = raw;
      }
    }

    requestAnimationFrame(step);
  }

  /* ------------------------------------------------------------------------
     1. LUXURY EDITORIAL TICKER (CHỮ SERIF MẢNH MÀU CHAMPAGNE TRÊN NỀN KEM ẤM)
     ------------------------------------------------------------------------ */
  function mountScrollLinkedTracks() {
    scrubTracksEl = null;
    const statsWrap = document.querySelector?.('.ev-stats-wrap');
    if (!statsWrap || !statsWrap.parentNode || typeof document.createElement !== 'function') {
      return;
    }

    const existing = document.querySelector?.('.ev-scrub-tracks');
    if (existing) {
      scrubTracksEl = existing;
      return;
    }

    const words = [
      'WEDDING ATELIER',
      'GALA DINNER',
      'PRIVATE SOIRÉE',
      'LUXURY STAGE',
      'STUDIO 3D WEBGL',
      'EVENTORA BESPOKE',
    ];
    const wordsMarkup = [...words, ...words]
      .map(
        (w) =>
          `<span class="ev-scrub-word">${w}</span><span class="ev-scrub-dot" aria-hidden="true">✦</span>`
      )
      .join('');

    const wrapper = document.createElement('section');
    wrapper.className = 'ev-scrub-tracks ev-kinetic-marquee';
    wrapper.setAttribute?.('aria-hidden', 'true');
    wrapper.innerHTML = `<div class="ev-scrub-row ev-scrub-text-row">${wordsMarkup}</div>`;

    if (typeof statsWrap.parentNode.insertBefore === 'function') {
      statsWrap.parentNode.insertBefore(wrapper, statsWrap.nextSibling);
    } else {
      statsWrap.parentNode.appendChild?.(wrapper);
    }
    scrubTracksEl = wrapper;
  }

  /* ------------------------------------------------------------------------
     2. SCROLL CONVERGE & EXIT (LƯỚI THẺ CARD) + SPLIT FLY-IN (2 CỘT)
     ------------------------------------------------------------------------ */
  function detectColsPerRow(row, totalCards) {
    const w = window.innerWidth || 1200;
    const cls = String(row.className || '');
    if (w < 576) return 1;
    if (w < 768) {
      if (cls.includes('row-cols-sm-3')) return 3;
      if (cls.includes('row-cols-sm-2')) return 2;
      return 1;
    }
    if (w < 992) {
      if (cls.includes('row-cols-md-3')) return 3;
      if (cls.includes('row-cols-md-2')) return 2;
      if (cls.includes('row-cols-sm-2')) return 2;
      return Math.min(2, totalCards);
    }
    if (cls.includes('row-cols-lg-4')) return 4;
    if (cls.includes('row-cols-lg-3') || cls.includes('row-cols-md-3')) return 3;
    if (cls.includes('row-cols-lg-2') || cls.includes('row-cols-md-2')) return 2;
    return Math.min(3, totalCards);
  }

  function resolveColRole(idx, colsPerRow) {
    if (colsPerRow <= 1) {
      return idx % 2 === 0 ? 'left' : 'right';
    }
    const pos = idx % colsPerRow;
    if (pos === 0) return 'left';
    if (pos === colsPerRow - 1) return 'right';
    return 'center';
  }

  function prepareScrubTargets() {
    flyItems = [];
    convergeItems = [];
    stackItems = [];
    ornamentItems = [];

    const main = byId('main');
    if (!main) return;

    main.querySelectorAll?.('.row')?.forEach?.((row) => {
      if (
        row.closest?.('.ev-hero') ||
        row.closest?.('.ev-footer') ||
        row.closest?.('.ev-stats-wrap') ||
        row.classList?.contains?.('ev-stack-deck')
      ) {
        return;
      }

      const children = [...(row.children || [])].filter((el) =>
        el.className?.includes?.('col')
      );
      const cardCols = children.filter((col) =>
        col.querySelector?.('.ev-card, .ev-package-card, .ev-event-tile')
      );

      // Lưới thẻ card (sản phẩm, bộ sưu tập, gói dịch vụ, bài viết) -> Scroll Converge & Exit
      if (cardCols.length >= 2) {
        cardCols.forEach((col, idx) => {
          col.classList?.add('ev-converge-col');
          convergeItems.push({ el: col, idx, row, total: cardCols.length });
        });
        return;
      }

      // Khối 2 cột nội dung (Manifesto, Studio 3D, Giới thiệu, Liên hệ) -> Split Fly-In
      if (children.length === 2) {
        children[0].classList?.add('ev-fly-item');
        children[1].classList?.add('ev-fly-item');
        flyItems.push({ el: children[0], dir: -1, smoothP: 1 });
        flyItems.push({ el: children[1], dir: 1, smoothP: 1 });
      }
    });

    // Chỉ áp dụng Sticky Card Stacking cho container có gắn class .ev-stack-deck tường minh
    const explicitDeck = main.querySelector?.('.ev-stack-deck');
    if (explicitDeck) {
      const cols = [...(explicitDeck.children || [])];
      cols.forEach((col, idx) => {
        col.style?.setProperty?.('--ev-stack-idx', String(idx));
        stackItems.push({ el: col, idx });
      });
    }
  }

  function prepareTargets() {
    const main = byId('main');
    if (!main) return [];

    const targets = [];

    // Image Curtain Reveal chỉ áp dụng cho khung ảnh lớn độc lập (không cắt đầu thẻ bộ sưu tập)
    main
      .querySelectorAll?.(
        '.ev-manifesto-photo, .ev-about-arch, .ev-banner, .ev-detail-frame'
      )
      ?.forEach?.((el) => {
        if (!el.classList.contains('ev-curtain-reveal')) {
          el.classList.add('ev-curtain-reveal');
        }
        targets.push(el);
      });

    // Typography headings
    main.querySelectorAll?.('.ev-section-head')?.forEach?.((head) => {
      const eyebrow = head.querySelector?.('.ev-eyebrow');
      const heading = head.querySelector?.('h2, h3');
      if (eyebrow) {
        eyebrow.classList.add('ev-reveal-eyebrow');
        targets.push(eyebrow);
      }
      if (heading) {
        heading.classList.add('ev-reveal-heading');
        targets.push(heading);
      }
    });

    // Staggered cards chỉ cho các mục không thuộc Scroll Converge (ví dụ thanh thống kê)
    main.querySelectorAll?.('.row')?.forEach?.((row) => {
      if (row.classList?.contains?.('ev-stack-deck')) return;
      const cards = row.querySelectorAll?.('.ev-stat-item') || [];
      cards.forEach((cardEl, idx) => {
        if (!cardEl.classList.contains('ev-reveal-card')) {
          cardEl.classList.add('ev-reveal-card');
        }
        cardEl.style.setProperty?.('--ev-stagger', `${(idx % 6) * 65}ms`);
        targets.push(cardEl);
      });
    });

    // Subtle parallax cho ảnh Hero
    main.querySelectorAll?.('.hero-art')?.forEach?.((img) => {
      img.classList.add('ev-parallax-media');
    });

    return targets;
  }

  function revealImmediately(elements) {
    elements.forEach((el) => el.classList.add('is-revealed'));
  }

  /* ------------------------------------------------------------------------
     VÒNG LẶP SCRUBBING 60FPS (rAF + LERP)
     ------------------------------------------------------------------------ */
  function applyScrubFrame(scrollTop) {
    const vh = window.innerHeight || 800;
    const isMobile = (window.innerWidth || 1200) < 768;
    const docEl = document.documentElement;
    const maxScroll = Math.max(1, (docEl ? docEl.scrollHeight : 0) - vh);
    const ratio = clamp01(scrollTop / maxScroll);

    // 1. Scroll Progress Line & Sticky Glass Header
    const line = ensureHeaderProgressLine();
    if (line) {
      line.style.transform = `scaleX(${ratio.toFixed(4)})`;
    }

    const header = byId('header');
    if (header) {
      if (scrollTop > 50) {
        header.classList.add('navbar-scrolled');
      } else if (scrollTop < 30) {
        header.classList.remove('navbar-scrolled');
      }
    }

    // 2. Back-to-Top SVG Ring
    const topBtn = byId('top');
    const ring = ensureBackTopRing();
    if (topBtn) {
      const showTop = scrollTop > 300;
      topBtn.classList.toggle?.('is-visible', showTop);
      document.body?.classList?.toggle?.('has-back-top', showTop);
    }
    if (ring) {
      const offset = RING_CIRCUMFERENCE * (1 - ratio);
      ring.style.strokeDashoffset = offset.toFixed(2);
    }

    if (prefersReduced()) return;

    // 3. Hero Parallax
    const heroImg = document.querySelector?.('.hero-art');
    if (heroImg && scrollTop < 900) {
      const offset = Math.round(scrollTop * 0.16 * 10) / 10;
      heroImg.style.setProperty?.('--ev-parallax-y', `${offset}px`);
    }

    // 4. Scroll-Linked Dual Horizontal Tracks
    if (scrubTracksEl && typeof scrubTracksEl.getBoundingClientRect === 'function') {
      const rect = scrubTracksEl.getBoundingClientRect();
      if (rect.bottom > -120 && rect.top < vh + 120) {
        const progress = clamp01((vh - rect.top) / (vh + rect.height));
        scrubTracksEl.style.setProperty?.('--ev-scrub', progress.toFixed(4));
      }
    }

    // 5. SCROLL CONVERGE (VÀO SỚM 98% -> 78%, KHÔNG EXIT Ở MÉP TRÊN, MỞ KHÓA HOVER HOÀN TOÀN)
    const convMaxX = isMobile ? 16 : 32;
    convergeItems.forEach((item) => {
      if (!item.el || typeof item.el.getBoundingClientRect !== 'function') return;
      if (item.el.dataset?.revealed === 'true') return;

      const rect = item.el.getBoundingClientRect();
      const normTop = rect.top / vh;
      const enterP = clamp01((0.98 - normTop) / 0.2);

      if (enterP >= 1 || normTop <= 0.78) {
        item.el.style.transform = '';
        item.el.style.opacity = '';
        if (item.el.dataset) item.el.dataset.revealed = 'true';
        item.el.classList?.add('is-revealed');
        return;
      }

      const colsPerRow = detectColsPerRow(item.row, item.total);
      const role = resolveColRole(item.idx, colsPerRow);
      const eased = 1 - Math.pow(1 - enterP, 2.2);
      const inv = 1 - eased;
      const opacity = 0.2 + eased * 0.8;
      const ty = 36 * inv;

      if (role === 'left') {
        const tx = -convMaxX * inv;
        item.el.style.transform = `translate3d(${tx.toFixed(1)}px, ${ty.toFixed(1)}px, 0)`;
      } else if (role === 'right') {
        const tx = convMaxX * inv;
        item.el.style.transform = `translate3d(${tx.toFixed(1)}px, ${ty.toFixed(1)}px, 0)`;
      } else {
        item.el.style.transform = `translate3d(0, ${ty.toFixed(1)}px, 0)`;
      }
      item.el.style.opacity = opacity.toFixed(3);
    });

    // 6. Split Horizontal Fly-In cho các khối 2 cột nội dung (vào sớm 98% -> 78%, xóa inline style khi xong)
    const maxShiftX = isMobile ? 16 : 32;
    flyItems.forEach((item) => {
      if (!item.el || typeof item.el.getBoundingClientRect !== 'function') return;
      if (item.el.dataset?.revealed === 'true') return;

      const rect = item.el.getBoundingClientRect();
      const normTop = rect.top / vh;
      const rawP = clamp01((0.98 - normTop) / 0.2);

      if (rawP >= 1 || normTop <= 0.78) {
        item.el.style.transform = '';
        item.el.style.opacity = '';
        if (item.el.dataset) item.el.dataset.revealed = 'true';
        item.el.classList?.add('is-revealed');
      } else {
        const eased = 1 - Math.pow(1 - rawP, 2.2);
        const inv = 1 - eased;
        const tx = inv * maxShiftX * item.dir;
        const ty = inv * 24;
        item.el.style.transform = `translate3d(${tx.toFixed(1)}px, ${ty.toFixed(1)}px, 0)`;
        item.el.style.opacity = (0.2 + eased * 0.8).toFixed(3);
      }
    });

    // 6. Sticky Card Stacking (thu nhỏ 1 -> 0.93 & tối nhẹ khi thẻ sau đè lên)
    if (stackItems.length > 1) {
      for (let i = 0; i < stackItems.length; i++) {
        const cur = stackItems[i].el;
        const next = stackItems[i + 1]?.el;
        if (!cur || typeof cur.getBoundingClientRect !== 'function') continue;

        if (!next || typeof next.getBoundingClientRect !== 'function') {
          cur.style.transform = '';
          cur.style.filter = '';
          continue;
        }

        const curRect = cur.getBoundingClientRect();
        const nextRect = next.getBoundingClientRect();
        const overlap = clamp01((curRect.bottom - nextRect.top) / Math.max(120, curRect.height));
        if (overlap > 0.01) {
          const scale = 1 - overlap * 0.07;
          const bright = 1 - overlap * 0.12;
          cur.style.transform = `scale(${scale.toFixed(4)})`;
          cur.style.filter = `brightness(${bright.toFixed(3)})`;
        } else {
          cur.style.transform = '';
          cur.style.filter = '';
        }
      }
    }

    // 7. Scroll-Synced 3D Stage
    const stageHost = byId('home-stage-3d');
    if (
      stageHost &&
      typeof window.setHomeStageScrollTilt === 'function' &&
      typeof stageHost.getBoundingClientRect === 'function'
    ) {
      const rect = stageHost.getBoundingClientRect();
      if (rect.bottom > 0 && rect.top < vh) {
        const stageProgress = clamp01((vh - rect.top) / (vh + rect.height));
        window.setHomeStageScrollTilt(stageProgress);
      }
    }

    // Bảo đảm KHÔNG BAO GIỜ kẹt thẻ ở opacity: 0 khi cuộn nhanh qua vùng nhìn thấy
    document
      .querySelectorAll?.(
        '.ev-reveal-card:not(.is-revealed), .ev-reveal-eyebrow:not(.is-revealed), .ev-reveal-heading:not(.is-revealed), .ev-curtain-reveal:not(.is-revealed)'
      )
      ?.forEach?.((el) => {
        if (typeof el.getBoundingClientRect === 'function') {
          const r = el.getBoundingClientRect();
          if (r.top < vh * 1.05) {
            el.classList.add('is-revealed');
          }
        }
      });
  }

  function scrubLoop() {
    const diff = targetScrollY - smoothScrollY;
    if (Math.abs(diff) < 0.2) {
      smoothScrollY = targetScrollY;
      applyScrubFrame(smoothScrollY);
      scrubRafId = 0;
      return;
    }
    smoothScrollY += diff * 0.14;
    applyScrubFrame(smoothScrollY);
    scrubRafId = requestAnimationFrame(scrubLoop);
  }

  function scheduleScrub() {
    targetScrollY = window.scrollY || window.pageYOffset || 0;
    if (typeof requestAnimationFrame !== 'function') {
      applyScrubFrame(targetScrollY);
      return;
    }
    if (!scrubRafId) {
      scrubRafId = requestAnimationFrame(scrubLoop);
    }
  }

  function refreshScrollReveals() {
    ensureHeaderProgressLine();
    ensureBackTopRing();
    mountScrollLinkedTracks();
    prepareScrubTargets();

    const targets = prepareTargets();
    const counters = [...(document.querySelectorAll?.('.ev-stat-item strong') || [])];

    targetScrollY = window.scrollY || window.pageYOffset || 0;
    smoothScrollY = targetScrollY;
    applyScrubFrame(smoothScrollY);

    if (prefersReduced() || typeof IntersectionObserver !== 'function') {
      revealImmediately(targets);
      convergeItems.forEach((item) => {
        if (!item.el) return;
        item.el.style.transform = '';
        item.el.style.opacity = '';
        if (item.el.dataset) item.el.dataset.revealed = 'true';
        item.el.classList?.add('is-revealed');
      });
      flyItems.forEach((item) => {
        if (!item.el) return;
        item.el.style.transform = '';
        item.el.style.opacity = '';
        if (item.el.dataset) item.el.dataset.revealed = 'true';
        item.el.classList?.add('is-revealed');
      });
      return;
    }

    if (revealObserver) {
      revealObserver.disconnect();
    }
    if (counterObserver) {
      counterObserver.disconnect();
    }

    revealObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-revealed');
            revealObserver?.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.05, rootMargin: '0px 0px -30px 0px' }
    );

    const vh = window.innerHeight || 800;
    targets.forEach((el) => {
      const rect = el.getBoundingClientRect ? el.getBoundingClientRect() : null;
      if (rect && rect.top < vh * 1.02) {
        el.classList.add('is-revealed');
      } else if (!el.classList.contains('is-revealed')) {
        revealObserver.observe(el);
      }
    });

    // Fallback an toàn sau 600ms: tự động hiện toàn bộ thẻ đã lướt qua hoặc đang trong vùng nhìn thấy
    if (typeof setTimeout === 'function') {
      setTimeout(() => {
        const curVh = window.innerHeight || 800;
        targets.forEach((el) => {
          if (el.classList.contains('is-revealed')) return;
          const rect = el.getBoundingClientRect ? el.getBoundingClientRect() : null;
          if (!rect || rect.top < curVh * 1.15) {
            el.classList.add('is-revealed');
          }
        });
      }, 600);
    }

    counterObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            animateCounter(entry.target);
            counterObserver?.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.25 }
    );

    counters.forEach((el) => {
      const rect = el.getBoundingClientRect ? el.getBoundingClientRect() : null;
      if (rect && rect.top < vh * 0.95) {
        animateCounter(el);
      } else {
        counterObserver.observe(el);
      }
    });
  }

  if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
    window.addEventListener('scroll', scheduleScrub, { passive: true });
    window.addEventListener('resize', scheduleScrub, { passive: true });
  }

  window.refreshScrollReveals = refreshScrollReveals;
  window.syncScrollProgressUI = scheduleScrub;
})();
