'use strict';

/* ==========================================================================
   EVENTORA V3 — HỆ THỐNG TẢI ẢNH THAM KHẢO & DỰ PHÒNG SVG CỤC BỘ
   Tự động nâng cấp ảnh SVG sang ảnh Pexels khi có Internet và quay về SVG khi offline.
   ========================================================================== */

(() => {
  const photoMap = window.EVENTORA_PHOTOS || {};

  const buildPhotoUrl = (id, width = 960) =>
    `https://images.pexels.com/photos/${id}/pexels-photo-${id}.jpeg?auto=compress&cs=tinysrgb&w=${width}`;

  /**
   * Nâng cấp thẻ <img> từ SVG cục bộ lên ảnh độ phân giải cao (giữ fallback an toàn)
   */
  function upgradeImage(img) {
    if (!(img instanceof HTMLImageElement)) {
      return;
    }

    const src = img.getAttribute('src') || '';
    const match = src.match(/(?:^|\/)assets\/images\/([^/]+)\.svg$/);

    if (!match || !photoMap[match[1]] || img.dataset.offline === src) {
      return;
    }

    const mapped = photoMap[match[1]];
    img.dataset.fallback = src;
    img.dataset.photoId = String(mapped);
    img.decoding = 'async';

    if (typeof mapped === 'string' && !/^\d+$/.test(mapped)) {
      img.src = mapped;
    } else {
      img.referrerPolicy = 'no-referrer';
      const targetWidth = img.classList.contains('hero-art') ? 1920 : 960;
      img.src = buildPhotoUrl(mapped, targetWidth);
    }
  }

  /**
   * Tự động quay lại ảnh SVG cục bộ nếu mạng mất kết nối hoặc ảnh tải lỗi
   */
  document.addEventListener(
    'error',
    (event) => {
      const img = event.target;
      if (
        img instanceof HTMLImageElement &&
        img.dataset.fallback &&
        img.src !== img.dataset.fallback
      ) {
        img.dataset.offline = img.dataset.fallback;
        img.src = img.dataset.fallback;
      }
    },
    true
  );

  const scanImages = (node) => {
    if (node instanceof HTMLImageElement) {
      upgradeImage(node);
    } else if (node && typeof node.querySelectorAll === 'function') {
      node.querySelectorAll('img').forEach(upgradeImage);
    }
  };

  if (typeof MutationObserver === 'function' && document.body) {
    const observer = new MutationObserver((mutations) => {
      for (const mutation of mutations) {
        if (mutation.type === 'attributes') {
          upgradeImage(mutation.target);
        } else {
          for (const added of mutation.addedNodes) {
            if (added.nodeType === 1) {
              scanImages(added);
            }
          }
        }
      }
    });

    observer.observe(document.body, {
      subtree: true,
      childList: true,
      attributes: true,
      attributeFilter: ['src'],
    });

    scanImages(document.body);
  }
})();
