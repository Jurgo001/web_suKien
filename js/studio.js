'use strict';

/* ==========================================================================
   EVENTORA V3 — THREE.JS PBR 3D ENGINE (STUDIO 3D, HOME STAGE & PRODUCT 3D)
   Chạy 100% offline với assets/vendor/three/three.min.js & OrbitControls.js
   Tính năng:
     1. Vật liệu PBR (MeshStandardMaterial / MeshPhysicalMaterial) & Procedural Textures
     2. Ánh sáng Spotlight, PointLight, PCFSoftShadowMap & Hạt bụi vàng Champagne
     3. Kéo thả vật thể trực tiếp bằng chuột (Raycaster + Floor Drag Plane)
     4. Chế độ Tham quan toàn màn hình (Fullscreen Free-Roam WASD + 360° Look)
     5. Đổi màu nền tổng thể trang Studio 3D theo từng chủ đề (15 themes)
     6. Khối 3D Trang chủ & Modal Xem 3D nhanh cho từng sản phẩm
   ========================================================================== */

(() => {
  /* ------------------------------------------------------------------------
     1. BẢNG MÀU CHỦ ĐỀ CHO STUDIO 3D & CONCEPT TRANG CHỦ
     ------------------------------------------------------------------------ */

  const STUDIO_THEMES = {
    halloween: {
      pageBg: 'radial-gradient(circle at 20% 10%, #2c163c 0%, #140c1d 55%, #0c0812 100%)',
      ink: '#F6EFE8',
      muted: '#C8B9D6',
      panelBg: 'rgba(28, 17, 42, 0.78)',
      panelBorder: 'rgba(236, 138, 50, 0.28)',
      chipBg: 'rgba(255, 255, 255, 0.06)',
      inputBg: 'rgba(20, 12, 30, 0.85)',
      accent: '#F59E42',
      sky: 0x160d21,
      fog: 0x160d21,
      ambient: 0x5d4375,
      floorTex: 'darkwood',
    },
    christmas: {
      pageBg: 'radial-gradient(circle at 20% 10%, #1d392b 0%, #15221c 52%, #241316 100%)',
      ink: '#F7F3EA',
      muted: '#C7D2C8',
      panelBg: 'rgba(22, 37, 30, 0.8)',
      panelBorder: 'rgba(217, 187, 134, 0.28)',
      chipBg: 'rgba(255, 255, 255, 0.06)',
      inputBg: 'rgba(17, 29, 23, 0.86)',
      accent: '#E5C585',
      sky: 0x16241d,
      fog: 0x16241d,
      ambient: 0x6b7e6d,
      floorTex: 'wood',
    },
    tet: {
      pageBg: 'radial-gradient(circle at 25% 10%, #5a181e 0%, #2e0f13 55%, #1c090c 100%)',
      ink: '#FDF5E6',
      muted: '#E4C6BC',
      panelBg: 'rgba(54, 17, 22, 0.8)',
      panelBorder: 'rgba(239, 191, 88, 0.34)',
      chipBg: 'rgba(255, 235, 195, 0.07)',
      inputBg: 'rgba(40, 12, 16, 0.88)',
      accent: '#F4C96B',
      sky: 0x2b0e12,
      fog: 0x2b0e12,
      ambient: 0x8f5646,
      floorTex: 'wood',
    },
    wedding: {
      pageBg: 'radial-gradient(circle at 20% 10%, #FFFDF9 0%, #F5EDE2 58%, #EAE0D0 100%)',
      ink: '#1E2421',
      muted: '#575E5A',
      panelBg: 'rgba(255, 255, 255, 0.86)',
      panelBorder: 'rgba(186, 152, 96, 0.28)',
      chipBg: 'rgba(245, 237, 226, 0.72)',
      inputBg: '#FFFFFF',
      accent: '#9A7534',
      sky: 0xf0e7db,
      fog: 0xf0e7db,
      ambient: 0xfff5e8,
      floorTex: 'marble',
    },
    birthday: {
      pageBg: 'radial-gradient(circle at 20% 10%, #FFF7EE 0%, #F7E8DB 58%, #ECD7C6 100%)',
      ink: '#241E1C',
      muted: '#665752',
      panelBg: 'rgba(255, 255, 255, 0.86)',
      panelBorder: 'rgba(210, 140, 110, 0.28)',
      chipBg: 'rgba(252, 240, 230, 0.78)',
      inputBg: '#FFFFFF',
      accent: '#B06243',
      sky: 0xf4e8de,
      fog: 0xf4e8de,
      ambient: 0xfff1e4,
      floorTex: 'wood',
    },
    valentine: {
      pageBg: 'radial-gradient(circle at 20% 10%, #FFF5F7 0%, #F6E0E7 58%, #EBCBD5 100%)',
      ink: '#2A181E',
      muted: '#6D4B56',
      panelBg: 'rgba(255, 252, 253, 0.86)',
      panelBorder: 'rgba(196, 98, 126, 0.25)',
      chipBg: 'rgba(249, 230, 236, 0.75)',
      inputBg: '#FFFFFF',
      accent: '#A84260',
      sky: 0xf3dfe5,
      fog: 0xf3dfe5,
      ambient: 0xffebf0,
      floorTex: 'marble',
    },
    graduation: {
      pageBg: 'radial-gradient(circle at 20% 10%, #1d2d44 0%, #121d2e 58%, #0b121e 100%)',
      ink: '#F4F6FA',
      muted: '#B6C4D8',
      panelBg: 'rgba(21, 34, 54, 0.82)',
      panelBorder: 'rgba(217, 187, 134, 0.28)',
      chipBg: 'rgba(255, 255, 255, 0.06)',
      inputBg: 'rgba(15, 24, 39, 0.88)',
      accent: '#E5C687',
      sky: 0x132033,
      fog: 0x132033,
      ambient: 0x62779c,
      floorTex: 'darkwood',
    },
    garden: {
      pageBg: 'radial-gradient(circle at 20% 10%, #F2F7EE 0%, #E1ECDA 58%, #D0E0C8 100%)',
      ink: '#1A281E',
      muted: '#4B5F50',
      panelBg: 'rgba(255, 255, 255, 0.84)',
      panelBorder: 'rgba(84, 125, 86, 0.24)',
      chipBg: 'rgba(232, 242, 226, 0.75)',
      inputBg: '#FFFFFF',
      accent: '#3F6E47',
      sky: 0xdde9d8,
      fog: 0xdde9d8,
      ambient: 0xeaf5e6,
      floorTex: 'grass',
    },
    music: {
      pageBg: 'radial-gradient(circle at 20% 10%, #1a2148 0%, #0e132b 55%, #070916 100%)',
      ink: '#F2F4FF',
      muted: '#B4BFE0',
      panelBg: 'rgba(19, 25, 56, 0.82)',
      panelBorder: 'rgba(124, 152, 255, 0.3)',
      chipBg: 'rgba(255, 255, 255, 0.06)',
      inputBg: 'rgba(12, 16, 38, 0.88)',
      accent: '#8FA8FF',
      sky: 0x0e1329,
      fog: 0x0e1329,
      ambient: 0x4b5c9e,
      floorTex: 'darkmarble',
    },
    moon: {
      pageBg: 'radial-gradient(circle at 20% 10%, #1f2847 0%, #12172d 55%, #0a0d1c 100%)',
      ink: '#F8F3E8',
      muted: '#C2C7DC',
      panelBg: 'rgba(22, 28, 54, 0.82)',
      panelBorder: 'rgba(237, 179, 86, 0.3)',
      chipBg: 'rgba(255, 245, 220, 0.06)',
      inputBg: 'rgba(14, 19, 38, 0.88)',
      accent: '#F2BD62',
      sky: 0x131930,
      fog: 0x131930,
      ambient: 0x5c668f,
      floorTex: 'darkwood',
    },
    corporate: {
      pageBg: 'radial-gradient(circle at 20% 10%, #F4F6F8 0%, #E5EAF0 58%, #D7DFE8 100%)',
      ink: '#17202A',
      muted: '#4C5A69',
      panelBg: 'rgba(255, 255, 255, 0.88)',
      panelBorder: 'rgba(36, 56, 78, 0.16)',
      chipBg: 'rgba(234, 240, 246, 0.75)',
      inputBg: '#FFFFFF',
      accent: '#2C5278',
      sky: 0xe3e8ee,
      fog: 0xe3e8ee,
      ambient: 0xedf2f8,
      floorTex: 'marble',
    },
    vintage: {
      pageBg: 'radial-gradient(circle at 20% 10%, #F8F1E4 0%, #ECE0CC 58%, #DFCEB5 100%)',
      ink: '#282018',
      muted: '#665645',
      panelBg: 'rgba(255, 251, 244, 0.86)',
      panelBorder: 'rgba(158, 121, 74, 0.28)',
      chipBg: 'rgba(241, 230, 211, 0.78)',
      inputBg: '#FFFDF8',
      accent: '#8E6633',
      sky: 0xeadfca,
      fog: 0xeadfca,
      ambient: 0xf9ebd6,
      floorTex: 'wood',
    },
    sakura: {
      pageBg: 'radial-gradient(circle at 20% 10%, #FFF8FA 0%, #F8E6EC 58%, #EED5DE 100%)',
      ink: '#291D21',
      muted: '#6C555E',
      panelBg: 'rgba(255, 255, 255, 0.86)',
      panelBorder: 'rgba(214, 144, 168, 0.28)',
      chipBg: 'rgba(252, 238, 243, 0.78)',
      inputBg: '#FFFFFF',
      accent: '#B55B7A',
      sky: 0xf6e6ec,
      fog: 0xf6e6ec,
      ambient: 0xfff0f5,
      floorTex: 'wood',
    },
    boho: {
      pageBg: 'radial-gradient(circle at 20% 10%, #FAF3E8 0%, #EFE2CE 58%, #E2CFB5 100%)',
      ink: '#2A2118',
      muted: '#695848',
      panelBg: 'rgba(255, 251, 246, 0.86)',
      panelBorder: 'rgba(176, 132, 86, 0.28)',
      chipBg: 'rgba(243, 232, 216, 0.78)',
      inputBg: '#FFFDF9',
      accent: '#9A693B',
      sky: 0xede1cf,
      fog: 0xede1cf,
      ambient: 0xf9efe0,
      floorTex: 'wood',
    },
    cyber: {
      pageBg: 'radial-gradient(circle at 20% 10%, #1c1338 0%, #0d0e22 55%, #070712 100%)',
      ink: '#F1F5FF',
      muted: '#B2BBE0',
      panelBg: 'rgba(18, 17, 42, 0.84)',
      panelBorder: 'rgba(130, 210, 255, 0.32)',
      chipBg: 'rgba(130, 210, 255, 0.08)',
      inputBg: 'rgba(12, 12, 28, 0.88)',
      accent: '#6CE5FF',
      sky: 0x0d0e20,
      fog: 0x0d0e20,
      ambient: 0x52458e,
      floorTex: 'darkmarble',
    },
  };

  const HOME_CONCEPTS = {
    champagne: {
      label: 'Champagne Luxury',
      dot: '#D9BB86',
      primary: '#E8D5B7',
      accent: '#C8A464',
      carpet: '#E5D7C3',
      spotColor: 0xffe4b5,
      particleColor: 0xf3d492,
      bg: 0x141d1a,
      products: ['P013', 'P001', 'P010'],
    },
    emerald: {
      label: 'Xanh Rêu Cổ Điển',
      dot: '#2D5A46',
      primary: '#264639',
      accent: '#D9BB86',
      carpet: '#1E382D',
      spotColor: 0xdff5e8,
      particleColor: 0xd9bb86,
      bg: 0x0f1a16,
      products: ['P013', 'P007', 'P010'],
    },
    crimson: {
      label: 'Đỏ Lễ Hội',
      dot: '#A82634',
      primary: '#9E2230',
      accent: '#F0C46C',
      carpet: '#781A24',
      spotColor: 0xffd1a8,
      particleColor: 0xf7cf74,
      bg: 0x1e0e11,
      products: ['P045', 'P001', 'P013'],
    },
    ivory: {
      label: 'Trắng Tinh Khôi',
      dot: '#F5F2EB',
      primary: '#F5F1E8',
      accent: '#D4B47C',
      carpet: '#EFE9DF',
      spotColor: 0xfffaf0,
      particleColor: 0xffe8b8,
      bg: 0x232927,
      products: ['P013', 'P025', 'P010'],
    },
  };

  const EXTRA_KINDS = {
    table: 'Bàn tiệc tròn',
    gift: 'Hộp quà lụa',
    candle: 'Cụm nến pha lê',
    snowman: 'Người tuyết',
    branch: 'Cành hoa nghệ thuật',
  };

  const LAYOUTS = {
    halloween: [['pumpkin', -2.8, 2.2, 1.15], ['pumpkin', 2.7, 1.8, 0.9], ['candle', -1.1, 1.8], ['candle', 1.4, -1.6], ['arch', 0, -2.9, 1.25], ['branch', -3.1, -1.9, 1.1], ['branch', 3.1, -1.9, 1.1], ['pumpkin', 0.9, -1.4]],
    christmas: [['tree', -2.7, -1.9, 1.25], ['gift', -1.8, 0.2], ['gift', -3.2, 0.3, 0.85], ['snowman', 2.8, -1.0, 1.1], ['candle', 1.6, 2.0], ['gift', 2.4, 1.2], ['arch', 0, -2.9, 1.2]],
    tet: [['lantern', -2.8, -1.8, 1.25], ['lantern', 2.8, -1.8, 1.25], ['branch', -3.0, 1.3, 1.2], ['branch', 3.0, 1.3, 1.2], ['table', 0, -0.8], ['gift', 0, 1.6], ['arch', 0, -2.9, 1.15], ['flower', 1.8, 1.6]],
    wedding: [['arch', 0, -2.9, 1.35], ['flower', -2.6, -2.0], ['flower', 2.6, -2.0], ['chair', -1.9, 0.2], ['chair', 1.9, 0.2], ['chair', -1.9, 1.7], ['chair', 1.9, 1.7], ['table', -3.1, 0.2], ['table', 3.1, 0.2], ['candle', -0.8, 2.4], ['candle', 0.8, 2.4]],
    birthday: [['balloon', -2.5, -2.0, 1.25], ['balloon', 2.5, -2.0, 1.25], ['table', 0, -1.2], ['cake', 0, -1.2, 0.9, 0.94], ['gift', -1.8, 1.0], ['gift', 1.9, 0.9], ['arch', 0, -3.1, 1.1]],
    valentine: [['heart', 0, -2.1, 1.4], ['flower', -2.1, -1.5], ['flower', 2.1, -1.5], ['table', 0, 0.9], ['candle', 0, 0.9, 0.85, 0.94], ['chair', -1.2, 0.9], ['chair', 1.2, 0.9]],
    graduation: [['stage', 0, -2.0, 1.25], ['screen', 0, -2.9, 1.15], ['star', -2.6, -1.5, 1.2], ['star', 2.6, -1.5, 1.2], ['chair', -1.0, 1.5], ['chair', 1.0, 1.5], ['chair', -2.4, 1.5], ['chair', 2.4, 1.5]],
    garden: [['tent', 0, -2.0, 1.25], ['table', -2.0, 1.0], ['table', 2.0, 1.0], ['flower', -3.1, -1.5], ['flower', 3.1, -1.5], ['chair', -2.0, 2.2], ['chair', 2.0, 2.2]],
    music: [['stage', 0, -2.0, 1.4], ['screen', 0, -2.9, 1.3], ['speaker', -3.1, -1.9, 1.15], ['speaker', 3.1, -1.9, 1.15], ['light', -2.1, 0.2], ['light', 2.1, 0.2], ['light', 0, 1.2]],
    moon: [['lantern', -2.8, -2.0, 1.25], ['lantern', 2.8, -2.0, 1.25], ['star', 0, -2.7, 1.5], ['table', 0, 0.4], ['gift', -0.5, 0.4, 0.6, 0.94], ['gift', 0.5, 0.4, 0.6, 0.94], ['lantern', -1.9, 2.0], ['lantern', 1.9, 2.0]],
    corporate: [['stage', 0, -2.0, 1.3], ['screen', 0, -2.9, 1.3], ...[-2.4, -0.8, 0.8, 2.4].flatMap((x) => [['chair', x, 0.6], ['chair', x, 2.0]])],
    vintage: [['arch', 0, -2.9, 1.2], ['table', 0, -0.5], ['flower', 0, -0.5, 0.65, 0.94], ['chair', -1.4, -0.5], ['chair', 1.4, -0.5], ['candle', -2.7, 1.0], ['branch', 2.7, 1.0]],
    sakura: [['branch', -2.5, -1.5, 1.4], ['branch', 2.5, -1.5, 1.4], ['lantern', -2.0, 1.3], ['lantern', 2.0, 1.3], ['table', 0, 0.1], ['flower', 0, 0.1, 0.6, 0.94]],
    boho: [['arch', 0, -2.9, 1.3], ['branch', -2.4, -2.0, 1.2], ['branch', 2.4, -2.0, 1.2], ['table', 0, 0.3], ['flower', 0, 0.3, 0.65, 0.94], ['chair', -1.3, 0.3], ['chair', 1.3, 0.3], ['tent', -3.0, 2.0, 0.75]],
    cyber: [['screen', 0, -2.9, 1.35], ['stage', 0, -2.0, 1.3], ['light', -3.0, -1.0, 1.2], ['light', 3.0, -1.0, 1.2], ['speaker', -3.0, 1.0], ['speaker', 3.0, 1.0], ['star', 0, 2.0, 1.1]],
  };

  function applyStudioPageTheme(themeId) {
    const cfg = STUDIO_THEMES[themeId] || STUDIO_THEMES.wedding;
    const b = document.body;
    if (!b || !b.style) return;
    b.classList.add('studio-themed');
    b.style.setProperty('--studio-page-bg', cfg.pageBg);
    b.style.setProperty('--studio-page-ink', cfg.ink);
    b.style.setProperty('--studio-page-muted', cfg.muted);
    b.style.setProperty('--studio-panel-bg', cfg.panelBg);
    b.style.setProperty('--studio-panel-border', cfg.panelBorder);
    b.style.setProperty('--studio-chip-bg', cfg.chipBg);
    b.style.setProperty('--studio-input-bg', cfg.inputBg);
    b.style.setProperty('--studio-accent', cfg.accent);
  }

  function clearStudioPageTheme() {
    const b = document.body;
    if (!b || !b.style) return;
    b.classList.remove('studio-themed');
    [
      '--studio-page-bg',
      '--studio-page-ink',
      '--studio-page-muted',
      '--studio-panel-bg',
      '--studio-panel-border',
      '--studio-chip-bg',
      '--studio-input-bg',
      '--studio-accent',
    ].forEach((prop) => b.style.removeProperty(prop));
  }

  /* ------------------------------------------------------------------------
     2. PROCEDURAL CANVAS TEXTURES CHO VẬT LIỆU PBR CHÂN THỰC
     ------------------------------------------------------------------------ */

  const textureCache = {};

  function createFloorTexture(kind) {
    if (textureCache[kind]) return textureCache[kind];

    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext('2d');

    if (kind === 'marble' || kind === 'darkmarble') {
      const dark = kind === 'darkmarble';
      ctx.fillStyle = dark ? '#20242d' : '#eee9e1';
      ctx.fillRect(0, 0, 512, 512);

      // Vân đá cẩm thạch mềm
      for (let i = 0; i < 28; i++) {
        ctx.strokeStyle = dark
          ? `rgba(180, 195, 225, ${0.04 + (i % 4) * 0.015})`
          : `rgba(155, 138, 114, ${0.06 + (i % 4) * 0.02})`;
        ctx.lineWidth = 1 + (i % 3);
        ctx.beginPath();
        let x = (i * 47) % 512;
        let y = 0;
        ctx.moveTo(x, y);
        while (y < 512) {
          y += 32;
          x += Math.sin(y * 0.02 + i) * 24;
          ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
      // Đường ron gạch lớn
      ctx.strokeStyle = dark ? 'rgba(255,255,255,0.08)' : 'rgba(130,115,95,0.14)';
      ctx.lineWidth = 2;
      for (let p = 0; p <= 512; p += 128) {
        ctx.beginPath();
        ctx.moveTo(p, 0);
        ctx.lineTo(p, 512);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(0, p);
        ctx.lineTo(512, p);
        ctx.stroke();
      }
    } else if (kind === 'grass') {
      ctx.fillStyle = '#5c7c4a';
      ctx.fillRect(0, 0, 512, 512);
      for (let i = 0; i < 3800; i++) {
        const x = Math.random() * 512;
        const y = Math.random() * 512;
        ctx.fillStyle = i % 3 === 0 ? '#6f9158' : i % 3 === 1 ? '#4d6b3d' : '#7ea162';
        ctx.fillRect(x, y, 2, 6);
      }
    } else {
      // Sàn gỗ cao cấp (wood / darkwood)
      const dark = kind === 'darkwood';
      ctx.fillStyle = dark ? '#382f3a' : '#a78666';
      ctx.fillRect(0, 0, 512, 512);

      const plankH = 64;
      for (let row = 0; row < 8; row++) {
        const y = row * plankH;
        const tone = (row % 3) * 7 - 7;
        ctx.fillStyle = dark
          ? `rgb(${54 + tone}, ${45 + tone}, ${56 + tone})`
          : `rgb(${164 + tone}, ${132 + tone}, ${102 + tone})`;
        ctx.fillRect(0, y, 512, plankH - 2);

        // Vân gỗ mịn
        for (let g = 0; g < 18; g++) {
          ctx.strokeStyle = dark
            ? 'rgba(255,255,255,0.035)'
            : 'rgba(80,48,22,0.08)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          const gy = y + 3 + g * 3.2;
          ctx.moveTo(0, gy);
          ctx.bezierCurveTo(170, gy + Math.sin(row + g) * 3, 340, gy - Math.cos(g) * 3, 512, gy);
          ctx.stroke();
        }

        // Đường nối ván
        ctx.fillStyle = dark ? 'rgba(0,0,0,0.45)' : 'rgba(62,38,18,0.28)';
        ctx.fillRect(0, y + plankH - 2, 512, 2);
        const jointX = ((row * 173) % 420) + 46;
        ctx.fillRect(jointX, y, 2, plankH);
      }
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(3.5, 3.0);
    if (THREE.sRGBEncoding) tex.encoding = THREE.sRGBEncoding;
    textureCache[kind] = tex;
    return tex;
  }

  function createScreenTexture(accentHex = '#c8a464') {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');
    const grad = ctx.createLinearGradient(0, 0, 512, 256);
    grad.addColorStop(0, '#121b28');
    grad.addColorStop(0.5, accentHex);
    grad.addColorStop(1, '#1a2a24');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 256);

    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    ctx.font = '600 44px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('EVENTORA', 256, 128);
    ctx.font = '500 16px sans-serif';
    ctx.fillStyle = 'rgba(255,244,220,0.85)';
    ctx.fillText('MAKE EVERY MOMENT EXTRAORDINARY', 256, 164);

    const tex = new THREE.CanvasTexture(canvas);
    if (THREE.sRGBEncoding) tex.encoding = THREE.sRGBEncoding;
    return tex;
  }

  function createGoldParticleTexture() {
    if (textureCache.sparkle) return textureCache.sparkle;
    const canvas = document.createElement('canvas');
    canvas.width = 64;
    canvas.height = 64;
    const ctx = canvas.getContext('2d');
    const grad = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    grad.addColorStop(0, 'rgba(255, 250, 232, 1)');
    grad.addColorStop(0.35, 'rgba(235, 198, 122, 0.85)');
    grad.addColorStop(1, 'rgba(200, 164, 100, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 64, 64);
    const tex = new THREE.CanvasTexture(canvas);
    textureCache.sparkle = tex;
    return tex;
  }

  /* Procedural bumpMap & roughnessMap cho sàn gỗ / đá cẩm thạch / cỏ */
  function createFloorMaps(kind) {
    const cacheKey = 'floorMaps_' + kind;
    if (textureCache[cacheKey]) return textureCache[cacheKey];

    const bumpCanvas = document.createElement('canvas');
    bumpCanvas.width = 512;
    bumpCanvas.height = 512;
    const bCtx = bumpCanvas.getContext('2d');

    const roughCanvas = document.createElement('canvas');
    roughCanvas.width = 512;
    roughCanvas.height = 512;
    const rCtx = roughCanvas.getContext('2d');

    if (kind === 'marble' || kind === 'darkmarble') {
      bCtx.fillStyle = '#c8c8c8';
      bCtx.fillRect(0, 0, 512, 512);
      rCtx.fillStyle = '#363636'; // bóng mượt cho đá cẩm thạch
      rCtx.fillRect(0, 0, 512, 512);

      for (let i = 0; i < 32; i++) {
        bCtx.strokeStyle = 'rgba(155,155,155,0.28)';
        bCtx.lineWidth = 1.2 + (i % 3);
        rCtx.strokeStyle = 'rgba(115,115,115,0.34)';
        rCtx.lineWidth = 2 + (i % 3);
        let x = (i * 47) % 512;
        let y = 0;
        bCtx.beginPath();
        rCtx.beginPath();
        bCtx.moveTo(x, y);
        rCtx.moveTo(x, y);
        while (y < 512) {
          y += 32;
          x += Math.sin(y * 0.02 + i) * 24;
          bCtx.lineTo(x, y);
          rCtx.lineTo(x, y);
        }
        bCtx.stroke();
        rCtx.stroke();
      }

      // Ron gạch lõm nhẹ & nhám hơn bề mặt đá
      bCtx.strokeStyle = '#404040';
      bCtx.lineWidth = 3;
      rCtx.strokeStyle = '#d8d8d8';
      rCtx.lineWidth = 4;
      for (let p = 0; p <= 512; p += 128) {
        bCtx.beginPath();
        bCtx.moveTo(p, 0);
        bCtx.lineTo(p, 512);
        bCtx.moveTo(0, p);
        bCtx.lineTo(512, p);
        bCtx.stroke();

        rCtx.beginPath();
        rCtx.moveTo(p, 0);
        rCtx.lineTo(p, 512);
        rCtx.moveTo(0, p);
        rCtx.lineTo(512, p);
        rCtx.stroke();
      }
    } else if (kind === 'grass') {
      bCtx.fillStyle = '#787878';
      bCtx.fillRect(0, 0, 512, 512);
      rCtx.fillStyle = '#d8d8d8';
      rCtx.fillRect(0, 0, 512, 512);
      for (let i = 0; i < 3200; i++) {
        const x = (i * 73) % 512;
        const y = (i * 131) % 512;
        bCtx.fillStyle = i % 2 === 0 ? '#bcbcbc' : '#4a4a4a';
        bCtx.fillRect(x, y, 2, 5);
      }
    } else {
      // Sàn gỗ: vân thớ gỗ + khe nối ván
      bCtx.fillStyle = '#9c9c9c';
      bCtx.fillRect(0, 0, 512, 512);
      rCtx.fillStyle = '#727272';
      rCtx.fillRect(0, 0, 512, 512);

      const plankH = 64;
      for (let row = 0; row < 8; row++) {
        const y = row * plankH;
        const rShade = 104 + (row % 3) * 12;
        rCtx.fillStyle = `rgb(${rShade},${rShade},${rShade})`;
        rCtx.fillRect(0, y, 512, plankH - 2);

        for (let g = 0; g < 18; g++) {
          const gy = y + 3 + g * 3.2;
          bCtx.strokeStyle = g % 2 === 0 ? 'rgba(215,215,215,0.22)' : 'rgba(70,70,70,0.22)';
          bCtx.lineWidth = 1;
          bCtx.beginPath();
          bCtx.moveTo(0, gy);
          bCtx.bezierCurveTo(170, gy + Math.sin(row + g) * 3, 340, gy - Math.cos(g) * 3, 512, gy);
          bCtx.stroke();
        }
        bCtx.fillStyle = '#262626';
        bCtx.fillRect(0, y + plankH - 2, 512, 2);
        rCtx.fillStyle = '#dcdcdc';
        rCtx.fillRect(0, y + plankH - 2, 512, 2);
        const jointX = ((row * 173) % 420) + 46;
        bCtx.fillRect(jointX, y, 2, plankH);
        rCtx.fillRect(jointX, y, 2, plankH);
      }
    }

    const bumpMap = new THREE.CanvasTexture(bumpCanvas);
    const roughnessMap = new THREE.CanvasTexture(roughCanvas);
    [bumpMap, roughnessMap].forEach((t) => {
      t.wrapS = THREE.RepeatWrapping;
      t.wrapT = THREE.RepeatWrapping;
      t.repeat.set(3.5, 3.0);
    });

    const result = { bumpMap, roughnessMap };
    textureCache[cacheKey] = result;
    return result;
  }

  /* Procedural bumpMap & roughnessMap cho vải lụa phủ bàn & rèm voan */
  function createSilkTextureMaps() {
    if (textureCache.silkMaps) return textureCache.silkMaps;

    const bumpCanvas = document.createElement('canvas');
    bumpCanvas.width = 256;
    bumpCanvas.height = 256;
    const bCtx = bumpCanvas.getContext('2d');

    const roughCanvas = document.createElement('canvas');
    roughCanvas.width = 256;
    roughCanvas.height = 256;
    const rCtx = roughCanvas.getContext('2d');

    bCtx.fillStyle = '#808080';
    bCtx.fillRect(0, 0, 256, 256);
    rCtx.fillStyle = '#a8a8a8';
    rCtx.fillRect(0, 0, 256, 256);

    // Sợi dệt ngang dọc mịn + nếp rũ lụa mềm
    for (let i = 0; i < 256; i += 3) {
      bCtx.fillStyle = i % 6 === 0 ? 'rgba(210,210,210,0.22)' : 'rgba(55,55,55,0.18)';
      bCtx.fillRect(0, i, 256, 1);
      bCtx.fillRect(i, 0, 1, 256);
    }
    for (let x = 0; x < 256; x += 16) {
      const grad = rCtx.createLinearGradient(x, 0, x + 16, 0);
      grad.addColorStop(0, 'rgba(130,130,130,0.35)');
      grad.addColorStop(0.5, 'rgba(198,198,198,0.35)');
      grad.addColorStop(1, 'rgba(130,130,130,0.35)');
      rCtx.fillStyle = grad;
      rCtx.fillRect(x, 0, 16, 256);
    }

    const bumpMap = new THREE.CanvasTexture(bumpCanvas);
    const roughnessMap = new THREE.CanvasTexture(roughCanvas);
    [bumpMap, roughnessMap].forEach((t) => {
      t.wrapS = THREE.RepeatWrapping;
      t.wrapT = THREE.RepeatWrapping;
      t.repeat.set(4, 4);
    });

    textureCache.silkMaps = { bumpMap, roughnessMap };
    return textureCache.silkMaps;
  }

  /* Procedural bumpMap & roughnessMap cho cánh hoa tự nhiên */
  function createPetalTextureMaps() {
    if (textureCache.petalMaps) return textureCache.petalMaps;

    const bumpCanvas = document.createElement('canvas');
    bumpCanvas.width = 256;
    bumpCanvas.height = 256;
    const bCtx = bumpCanvas.getContext('2d');

    const roughCanvas = document.createElement('canvas');
    roughCanvas.width = 256;
    roughCanvas.height = 256;
    const rCtx = roughCanvas.getContext('2d');

    bCtx.fillStyle = '#888888';
    bCtx.fillRect(0, 0, 256, 256);
    rCtx.fillStyle = '#9e9e9e';
    rCtx.fillRect(0, 0, 256, 256);

    // Vân gân cánh hoa tỏa mềm
    for (let i = 0; i < 24; i++) {
      const ang = (i / 24) * Math.PI * 2;
      bCtx.strokeStyle = i % 2 === 0 ? 'rgba(220,220,220,0.3)' : 'rgba(60,60,60,0.22)';
      bCtx.lineWidth = 1.6;
      bCtx.beginPath();
      bCtx.moveTo(128, 128);
      bCtx.quadraticCurveTo(
        128 + Math.cos(ang + 0.25) * 70,
        128 + Math.sin(ang + 0.25) * 70,
        128 + Math.cos(ang) * 124,
        128 + Math.sin(ang) * 124
      );
      bCtx.stroke();

      rCtx.strokeStyle = 'rgba(128,128,128,0.28)';
      rCtx.lineWidth = 2;
      rCtx.beginPath();
      rCtx.moveTo(128, 128);
      rCtx.lineTo(128 + Math.cos(ang) * 124, 128 + Math.sin(ang) * 124);
      rCtx.stroke();
    }

    const bumpMap = new THREE.CanvasTexture(bumpCanvas);
    const roughnessMap = new THREE.CanvasTexture(roughCanvas);
    [bumpMap, roughnessMap].forEach((t) => {
      t.wrapS = THREE.RepeatWrapping;
      t.wrapT = THREE.RepeatWrapping;
      t.repeat.set(2, 2);
    });

    textureCache.petalMaps = { bumpMap, roughnessMap };
    return textureCache.petalMaps;
  }

  /* ------------------------------------------------------------------------
     2B. STUDIO ROOM ENVIRONMENT + PMREM GENERATOR (PHẢN CHIẾU KIM LOẠI / PHA LÊ)
     ------------------------------------------------------------------------ */

  function createRoomEnvironmentScene() {
    if (typeof THREE.RoomEnvironment === 'function') {
      return new THREE.RoomEnvironment();
    }
    // Faithful offline RoomEnvironment matching Three.js examples/jsm/environments/RoomEnvironment.js
    const envScene = new THREE.Scene();
    envScene.background = new THREE.Color(0x1b1e1c);

    const geometry = new THREE.BoxGeometry(1, 1, 1);
    const roomMaterial = new THREE.MeshStandardMaterial({
      color: 0x302e2a,
      roughness: 0.85,
      metalness: 0.05,
      side: THREE.BackSide,
    });
    const room = new THREE.Mesh(geometry, roomMaterial);
    room.scale.set(28, 14, 28);
    room.position.set(0, 6, 0);
    envScene.add(room);

    const softboxGeo = new THREE.PlaneGeometry(1, 1);
    const addLightPanel = (color, intensity, pos, scale, rot) => {
      const mat = new THREE.MeshBasicMaterial({
        color: new THREE.Color(color).multiplyScalar(intensity),
        side: THREE.DoubleSide,
      });
      const panel = new THREE.Mesh(softboxGeo, mat);
      panel.position.set(pos[0], pos[1], pos[2]);
      panel.scale.set(scale[0], scale[1], 1);
      panel.rotation.set(rot[0], rot[1], rot[2]);
      envScene.add(panel);
    };

    // Overhead warm studio softbox
    addLightPanel(0xfff5e4, 2.6, [0, 12.2, 0], [10, 10], [Math.PI / 2, 0, 0]);
    // Key warm champagne wall softbox
    addLightPanel(0xffe6bd, 2.2, [-13.2, 6.2, 3.5], [9, 6], [0, Math.PI / 2, 0]);
    // Cool ivory fill softbox on opposite side
    addLightPanel(0xeef5ff, 1.5, [13.2, 5.5, -2.5], [8, 5.5], [0, -Math.PI / 2, 0]);
    // Front rim accent strip for crystal & gold specular highlights
    addLightPanel(0xfff0d4, 1.9, [0, 7.2, 13.2], [11, 3.2], [0, Math.PI, 0]);
    // Back warm glow strip
    addLightPanel(0xf5d49a, 1.4, [0, 4.5, -13.2], [10, 2.6], [0, 0, 0]);

    const mainLight = new THREE.PointLight(0xfff6e8, 2.4, 32, 1.5);
    mainLight.position.set(0, 10, 0);
    envScene.add(mainLight);

    return envScene;
  }

  function applyStudioEnvironment(webgl, scene) {
    if (typeof THREE.PMREMGenerator !== 'function') {
      return () => {};
    }
    try {
      const pmremGenerator = new THREE.PMREMGenerator(webgl);
      pmremGenerator.compileEquirectangularShader?.();
      const envScene = createRoomEnvironmentScene();
      const envRT = pmremGenerator.fromScene(envScene, 0.04);
      scene.environment = envRT.texture;
      webgl.setRenderTarget(null);
      if (typeof envScene.dispose === 'function') {
        envScene.dispose();
      }
      pmremGenerator.dispose();
      return () => {
        if (scene.environment === envRT.texture) {
          scene.environment = null;
        }
        envRT.dispose();
      };
    } catch {
      try {
        webgl.setRenderTarget(null);
      } catch {}
      return () => {};
    }
  }

  /* ------------------------------------------------------------------------
     3. HÀM DỰNG MÔ HÌNH 3D CHÂN THỰC (PBR + CHI TIẾT TINH XẢO)
     ------------------------------------------------------------------------ */

  function enableShadows(group) {
    group.traverse((child) => {
      if (child.isMesh) {
        child.castShadow = true;
        child.receiveShadow = true;
      }
    });
    return group;
  }

  function createMaterial(color, opts = {}) {
    const params = {
      color: new THREE.Color(color),
      roughness: opts.roughness ?? 0.52,
      metalness: opts.metalness ?? 0.08,
      emissive: opts.emissive ? new THREE.Color(opts.emissive) : new THREE.Color(0x000000),
      emissiveIntensity: opts.emissiveIntensity ?? 0,
      transparent: Boolean(opts.transparent),
      opacity: opts.opacity ?? 1,
      side: opts.doubleSide ? THREE.DoubleSide : THREE.FrontSide,
      envMapIntensity: opts.envMapIntensity ?? 1.0,
    };
    if (opts.bumpMap) {
      params.bumpMap = opts.bumpMap;
      params.bumpScale = opts.bumpScale ?? 0.015;
    }
    if (opts.roughnessMap) {
      params.roughnessMap = opts.roughnessMap;
    }
    return new THREE.MeshStandardMaterial(params);
  }

  function createChampagneDust(count = 140, spreadX = 9, spreadY = 4.2, spreadZ = 7.5, colorHex = 0xe8c782) {
    const geo = new THREE.BufferGeometry();
    const pos = new Float32Array(count * 3);
    const phases = new Float32Array(count);

    for (let i = 0; i < count; i++) {
      pos[i * 3] = (Math.random() - 0.5) * spreadX;
      pos[i * 3 + 1] = 0.25 + Math.random() * spreadY;
      pos[i * 3 + 2] = (Math.random() - 0.5) * spreadZ;
      phases[i] = Math.random() * Math.PI * 2;
    }

    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const mat = new THREE.PointsMaterial({
      color: colorHex,
      size: 0.14,
      map: createGoldParticleTexture(),
      transparent: true,
      opacity: 0.78,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    const points = new THREE.Points(geo, mat);
    points.userData.phases = phases;
    points.userData.baseY = pos.filter((_, idx) => idx % 3 === 1);
    return points;
  }

  function animateChampagneDust(points, elapsed) {
    if (!points) return;
    const pos = points.geometry.attributes.position;
    const phases = points.userData.phases;
    for (let i = 0; i < pos.count; i++) {
      const y = pos.getY(i) + 0.0025;
      pos.setY(i, y > 4.4 ? 0.25 : y);
      pos.setX(i, pos.getX(i) + Math.sin(elapsed * 0.7 + phases[i]) * 0.0012);
    }
    pos.needsUpdate = true;
  }

  /**
   * Xây dựng mô hình 3D chi tiết cao theo từng loại vật dụng
   */
  function buildProp3D(kind, primaryColor = '#d9bb86', secondaryColor = '#f4efe6') {
    const group = new THREE.Group();
    const silkMaps = createSilkTextureMaps();
    const petalMaps = createPetalTextureMaps();

    const goldMat = createMaterial('#d4ae6a', {
      metalness: 0.92,
      roughness: 0.18,
      envMapIntensity: 1.45,
    });
    const darkMetalMat = createMaterial('#242933', {
      metalness: 0.8,
      roughness: 0.28,
      envMapIntensity: 1.2,
    });
    const primaryMat = createMaterial(primaryColor, {
      roughness: 0.46,
      metalness: 0.06,
      bumpMap: petalMaps.bumpMap,
      bumpScale: 0.012,
      roughnessMap: petalMaps.roughnessMap,
    });
    const secondaryMat = createMaterial(secondaryColor, {
      roughness: 0.52,
      metalness: 0.04,
      bumpMap: petalMaps.bumpMap,
      bumpScale: 0.01,
      roughnessMap: petalMaps.roughnessMap,
    });
    const leafMat = createMaterial('#456847', {
      roughness: 0.64,
      metalness: 0.02,
      bumpMap: petalMaps.bumpMap,
      bumpScale: 0.014,
    });
    const porcelainMat = createMaterial('#fcf8f2', {
      roughness: 0.12,
      metalness: 0.06,
      envMapIntensity: 1.25,
    });
    const glassMat = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      roughness: 0.05,
      metalness: 0.08,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
      reflectivity: 0.95,
      envMapIntensity: 1.65,
      transparent: true,
      opacity: 0.46,
    });
    const flameMat = createMaterial('#ffcf75', {
      emissive: '#ffaa38',
      emissiveIntensity: 1.9,
      roughness: 0.2,
    });

    switch (kind) {
      case 'arch': {
        // Cổng hoa kim loại mạ vàng đôi + hoa đa lớp + rèm lụa voan + đèn fairy
        const archPts = [];
        for (let i = 0; i <= 28; i++) {
          const t = (i / 28) * Math.PI;
          archPts.push(new THREE.Vector3(Math.cos(t) * 1.15, 1.55 + Math.sin(t) * 1.05, 0));
        }
        const curve = new THREE.CatmullRomCurve3(archPts);
        const outerTube = new THREE.Mesh(new THREE.TubeGeometry(curve, 44, 0.036, 12, false), goldMat);
        group.add(outerTube);

        const innerPts = archPts.map((p) => new THREE.Vector3(p.x * 0.9, p.y - 0.09, 0));
        const innerCurve = new THREE.CatmullRomCurve3(innerPts);
        const innerTube = new THREE.Mesh(new THREE.TubeGeometry(innerCurve, 40, 0.022, 10, false), goldMat);
        group.add(innerTube);

        for (const side of [-1, 1]) {
          const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.04, 1.58, 14), goldMat);
          pillar.position.set(side * 1.15, 0.79, 0);
          group.add(pillar);

          const base = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.07, 20), goldMat);
          base.position.set(side * 1.15, 0.035, 0);
          group.add(base);

          // Rèm voan buông mềm hai bên (vân lụa procedural)
          const drapeMat = createMaterial('#faf5ec', {
            roughness: 0.78,
            transparent: true,
            opacity: 0.8,
            doubleSide: true,
            bumpMap: silkMaps.bumpMap,
            bumpScale: 0.012,
            roughnessMap: silkMaps.roughnessMap,
          });
          const drape = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.22, 1.65, 16, 1, true), drapeMat);
          drape.position.set(side * 1.04, 0.92, -0.02);
          drape.rotation.z = side * 0.08;
          group.add(drape);
        }

        // Kết hoa đa lớp & lá eucalyptus trên vòm
        const roseGeo = new THREE.DodecahedronGeometry(0.11, 1);
        const leafGeo = new THREE.SphereGeometry(0.13, 8, 6);
        const bulbGeo = new THREE.SphereGeometry(0.028, 8, 8);
        const bulbMat = createMaterial('#ffe7a8', { emissive: '#ffd27a', emissiveIntensity: 1.9 });

        for (let i = 0; i <= 24; i++) {
          const t = i / 24;
          const pt = curve.getPoint(t);

          const leaf = new THREE.Mesh(leafGeo, leafMat);
          leaf.scale.set(1.2, 0.55, 0.9);
          leaf.position.set(pt.x + Math.sin(i * 2.1) * 0.1, pt.y + Math.cos(i * 1.7) * 0.08, 0.05);
          leaf.rotation.set(i * 0.4, i * 0.8, i * 0.2);
          group.add(leaf);

          if (i % 2 === 0 || (i > 6 && i < 18)) {
            const flower = new THREE.Mesh(roseGeo, i % 3 === 0 ? primaryMat : i % 3 === 1 ? secondaryMat : porcelainMat);
            const sc = 0.85 + (i % 3) * 0.22;
            flower.scale.set(sc, sc * 0.88, sc);
            flower.position.set(pt.x + Math.cos(i * 1.9) * 0.08, pt.y + Math.sin(i * 2.3) * 0.07, 0.11);
            group.add(flower);
          }

          if (i % 3 === 0) {
            const bulb = new THREE.Mesh(bulbGeo, bulbMat);
            bulb.position.set(pt.x * 0.93, pt.y - 0.08, 0.08);
            group.add(bulb);
          }
        }
        break;
      }

      case 'table': {
        // Bàn tiệc tròn phủ khăn xếp ly + bộ đồ ăn sứ, ly pha lê, hoa trung tâm
        const drapePoints = [
          new THREE.Vector2(0.86, 0.0),
          new THREE.Vector2(0.83, 0.25),
          new THREE.Vector2(0.81, 0.65),
          new THREE.Vector2(0.82, 0.82),
          new THREE.Vector2(0.0, 0.83),
        ];
        const clothMat = createMaterial(primaryColor, {
          roughness: 0.72,
          metalness: 0.03,
          bumpMap: silkMaps.bumpMap,
          bumpScale: 0.018,
          roughnessMap: silkMaps.roughnessMap,
        });
        const cloth = new THREE.Mesh(new THREE.LatheGeometry(drapePoints, 48), clothMat);
        group.add(cloth);

        // Viền ren vàng champagne
        const trimRing = new THREE.Mesh(new THREE.TorusGeometry(0.82, 0.015, 10, 48), goldMat);
        trimRing.rotation.x = Math.PI / 2;
        trimRing.position.y = 0.82;
        group.add(trimRing);

        // 6 bộ đĩa sứ + ly rượu pha lê + khăn ăn
        for (let i = 0; i < 6; i++) {
          const ang = (i * Math.PI * 2) / 6;
          const px = Math.cos(ang) * 0.56;
          const pz = Math.sin(ang) * 0.56;

          const charger = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.13, 0.014, 24), goldMat);
          charger.position.set(px, 0.84, pz);
          group.add(charger);

          const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.095, 0.016, 24), porcelainMat);
          plate.position.set(px, 0.852, pz);
          group.add(plate);

          const napkin = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.02, 0.13), secondaryMat);
          napkin.position.set(px, 0.868, pz);
          napkin.rotation.y = -ang;
          group.add(napkin);

          // Ly pha lê
          const gx = Math.cos(ang + 0.25) * 0.54;
          const gz = Math.sin(ang + 0.25) * 0.54;
          const gFoot = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.035, 0.008, 14), glassMat);
          gFoot.position.set(gx, 0.835, gz);
          const gStem = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.085, 10), glassMat);
          gStem.position.set(gx, 0.88, gz);
          const gBowl = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.022, 0.085, 14), glassMat);
          gBowl.position.set(gx, 0.955, gz);
          group.add(gFoot, gStem, gBowl);
        }

        // Lọ hoa pha lê & hoa giữa bàn
        const vase = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.065, 0.24, 18), goldMat);
        vase.position.y = 0.95;
        group.add(vase);

        const bouquetGeo = new THREE.DodecahedronGeometry(0.08, 1);
        for (let j = 0; j < 9; j++) {
          const t = (j / 9) * Math.PI * 2;
          const f = new THREE.Mesh(bouquetGeo, j % 2 ? secondaryMat : porcelainMat);
          f.position.set(Math.cos(t) * 0.11, 1.11 + (j % 2) * 0.05, Math.sin(t) * 0.11);
          group.add(f);
        }
        break;
      }

      case 'chair': {
        // Ghế Chiavari / Tiffany khung vàng đồng thanh mảnh + đệm nhung bo góc
        const legGeo = new THREE.CylinderGeometry(0.018, 0.015, 0.48, 12);
        for (const x of [-0.21, 0.21]) {
          for (const z of [-0.21, 0.21]) {
            const leg = new THREE.Mesh(legGeo, goldMat);
            leg.position.set(x, 0.24, z);
            group.add(leg);
          }
          // Cột tựa lưng
          const backPost = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.54, 12), goldMat);
          backPost.position.set(x, 0.75, -0.21);
          group.add(backPost);
        }

        // Khung mặt ghế & đệm nhung êm
        const frame = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.04, 0.46), goldMat);
        frame.position.y = 0.48;
        group.add(frame);

        const cushion = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.075, 0.42), primaryMat);
        cushion.position.y = 0.53;
        group.add(cushion);

        // Thanh ngang & nan dọc lưng ghế
        for (const y of [0.68, 0.85, 1.0]) {
          const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.43, 10), goldMat);
          rail.rotation.z = Math.PI / 2;
          rail.position.set(0, y, -0.21);
          group.add(rail);
        }
        for (const sx of [-0.12, -0.04, 0.04, 0.12]) {
          const spindle = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.48, 8), goldMat);
          spindle.position.set(sx, 0.76, -0.21);
          group.add(spindle);
        }
        break;
      }

      case 'pumpkin': {
        // Bí ngô Halloween 12 múi có cuống xoắn & ánh sáng bên trong
        const skinMatA = createMaterial('#de7124', { roughness: 0.42, metalness: 0.04 });
        const skinMatB = createMaterial('#ee8833', { roughness: 0.38, metalness: 0.04 });
        const ribGeo = new THREE.SphereGeometry(0.28, 18, 14);
        for (let i = 0; i < 12; i++) {
          const t = (i * Math.PI * 2) / 12;
          const rib = new THREE.Mesh(ribGeo, i % 2 ? skinMatA : skinMatB);
          rib.scale.set(0.68, 0.92, 0.68);
          rib.position.set(Math.cos(t) * 0.17, 0.34, Math.sin(t) * 0.17);
          group.add(rib);
        }

        // Cuống cong tự nhiên
        const stemCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(0, 0.56, 0),
          new THREE.Vector3(0.03, 0.72, -0.02),
          new THREE.Vector3(0.11, 0.82, -0.05),
        ]);
        const stem = new THREE.Mesh(new THREE.TubeGeometry(stemCurve, 12, 0.042, 8, false), createMaterial('#4a5534', { roughness: 0.82 }));
        group.add(stem);

        // Khuôn mặt khắc phát sáng ấm
        const glowMat = createMaterial('#ffbe55', { emissive: '#ff8c1a', emissiveIntensity: 2.2 });
        const eyeGeo = new THREE.ConeGeometry(0.065, 0.09, 3);
        for (const ex of [-0.14, 0.14]) {
          const eye = new THREE.Mesh(eyeGeo, glowMat);
          eye.position.set(ex, 0.42, 0.34);
          eye.scale.set(1, 1, 0.25);
          group.add(eye);
        }
        const mouth = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.022, 8, 16, Math.PI), glowMat);
        mouth.rotation.z = Math.PI;
        mouth.position.set(0, 0.29, 0.35);
        group.add(mouth);
        break;
      }

      case 'tree': {
        // Cây thông Giáng sinh nhiều tầng lá + châu bóng kim loại + đèn + ngôi sao
        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 0.45, 14), createMaterial('#5c3d28', { roughness: 0.88 }));
        trunk.position.y = 0.22;
        group.add(trunk);

        const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.85, 0.05, 28), createMaterial('#7d222b', { roughness: 0.82 }));
        skirt.position.y = 0.025;
        group.add(skirt);

        const needleA = createMaterial('#1d4b31', { roughness: 0.76 });
        const needleB = createMaterial('#275c3d', { roughness: 0.72 });
        for (let tier = 0; tier < 6; tier++) {
          const radius = 0.92 - tier * 0.135;
          const height = 0.62 - tier * 0.04;
          const cone = new THREE.Mesh(new THREE.ConeGeometry(radius, height, 18), tier % 2 ? needleA : needleB);
          cone.position.y = 0.62 + tier * 0.32;
          group.add(cone);
        }

        // Quả châu bóng gương & đèn LED xoắn ốc
        const redBall = createMaterial('#c42838', { metalness: 0.85, roughness: 0.14 });
        const pearlBall = createMaterial('#f6eee0', { metalness: 0.55, roughness: 0.22 });
        const ballGeo = new THREE.SphereGeometry(0.065, 14, 12);
        const ledGeo = new THREE.SphereGeometry(0.025, 8, 8);
        const ledMat = createMaterial('#ffebad', { emissive: '#ffd06b', emissiveIntensity: 2.0 });

        for (let i = 0; i < 30; i++) {
          const t = i / 30;
          const ang = i * 2.2;
          const y = 0.5 + t * 1.85;
          const r = (1 - t) * 0.82 + 0.08;
          const orn = new THREE.Mesh(ballGeo, i % 3 === 0 ? redBall : i % 3 === 1 ? goldMat : pearlBall);
          orn.position.set(Math.cos(ang) * r, y, Math.sin(ang) * r);
          group.add(orn);

          const led = new THREE.Mesh(ledGeo, ledMat);
          led.position.set(Math.cos(ang + 0.5) * (r + 0.02), y + 0.04, Math.sin(ang + 0.5) * (r + 0.02));
          group.add(led);
        }

        const topper = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), createMaterial('#ffe29c', { emissive: '#f5be58', emissiveIntensity: 1.5, metalness: 0.8, roughness: 0.18 }));
        topper.position.y = 2.52;
        group.add(topper);
        break;
      }

      case 'lantern': {
        // Đèn lồng lụa đỏ phát sáng ấm + nắp đồng + tua rua vàng
        const silkMat = createMaterial('#c82834', { emissive: '#a81c22', emissiveIntensity: 0.65, roughness: 0.45 });
        const body = new THREE.Mesh(new THREE.SphereGeometry(0.36, 24, 18), silkMat);
        body.scale.set(1, 1.18, 1);
        body.position.y = 1.15;
        group.add(body);

        for (const y of [0.74, 1.56]) {
          const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.08, 20), goldMat);
          cap.position.y = y;
          group.add(cap);
        }
        const tassel = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.05, 0.42, 12), goldMat);
        tassel.position.y = 0.48;
        group.add(tassel);
        const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.5, 8), goldMat);
        cord.position.y = 1.84;
        group.add(cord);
        break;
      }

      case 'speaker': {
        // Loa sân khấu PA chuyên nghiệp: vỏ gỗ phủ sơn nhám, màng lưới, 2 củ loa bass + treble
        const cabinet = new THREE.Mesh(new THREE.BoxGeometry(0.56, 1.28, 0.48), createMaterial('#1d2129', { roughness: 0.78, metalness: 0.18 }));
        cabinet.position.y = 0.66;
        group.add(cabinet);

        const stand = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.05, 0.52), darkMetalMat);
        stand.position.y = 0.025;
        group.add(stand);

        const trimBezel = new THREE.Mesh(new THREE.BoxGeometry(0.52, 1.22, 0.03), darkMetalMat);
        trimBezel.position.set(0, 0.66, 0.24);
        group.add(trimBezel);

        for (const wy of [0.38, 0.88]) {
          const ring = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.022, 12, 28), goldMat);
          ring.position.set(0, wy, 0.26);
          group.add(ring);

          const cone = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.06, 0.06, 24), createMaterial('#12151b', { roughness: 0.6 }));
          cone.rotation.x = Math.PI / 2;
          cone.position.set(0, wy, 0.245);
          group.add(cone);

          const cap = new THREE.Mesh(new THREE.SphereGeometry(0.06, 14, 12), createMaterial('#2c3340', { metalness: 0.65, roughness: 0.28 }));
          cap.position.set(0, wy, 0.26);
          group.add(cap);
        }

        const led = new THREE.Mesh(new THREE.SphereGeometry(0.016, 8, 8), createMaterial('#52e596', { emissive: '#38d984', emissiveIntensity: 2.0 }));
        led.position.set(0.2, 1.18, 0.265);
        group.add(led);
        break;
      }

      case 'screen': {
        // Màn hình LED sân khấu gắn khung truss hợp kim nhôm
        const base = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.08, 0.56), darkMetalMat);
        base.position.y = 0.04;
        group.add(base);

        for (const x of [-0.55, 0.55]) {
          const post = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1.45, 12), darkMetalMat);
          post.position.set(x, 0.78, 0);
          group.add(post);
        }

        const housing = new THREE.Mesh(new THREE.BoxGeometry(2.25, 1.25, 0.12), darkMetalMat);
        housing.position.set(0, 1.48, 0);
        group.add(housing);

        const displayMat = new THREE.MeshStandardMaterial({
          map: createScreenTexture(primaryColor),
          emissiveMap: createScreenTexture(primaryColor),
          emissive: new THREE.Color(0xffffff),
          emissiveIntensity: 0.65,
          roughness: 0.2,
          metalness: 0.1,
        });
        const panel = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 1.1), displayMat);
        panel.position.set(0, 1.48, 0.065);
        group.add(panel);
        break;
      }

      case 'light': {
        // Đèn Moving-Head Spotlight chuyên nghiệp kèm chùm sáng mềm
        const base = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.14, 0.36), darkMetalMat);
        base.position.y = 0.07;
        group.add(base);

        for (const x of [-0.15, 0.15]) {
          const arm = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.34, 0.08), darkMetalMat);
          arm.position.set(x, 0.3, 0);
          group.add(arm);
        }

        const head = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 0.3, 18), createMaterial('#1b2028', { metalness: 0.65, roughness: 0.3 }));
        head.rotation.x = Math.PI / 3;
        head.position.set(0, 0.42, 0.03);
        group.add(head);

        const lens = new THREE.Mesh(
          new THREE.CircleGeometry(0.1, 18),
          createMaterial(primaryColor, { emissive: primaryColor, emissiveIntensity: 2.2 })
        );
        lens.position.set(0, 0.5, 0.16);
        lens.rotation.x = -Math.PI / 6;
        group.add(lens);

        const beamMat = new THREE.MeshBasicMaterial({
          color: new THREE.Color(primaryColor),
          transparent: true,
          opacity: 0.14,
          depthWrite: false,
          side: THREE.DoubleSide,
        });
        const beam = new THREE.Mesh(new THREE.ConeGeometry(0.55, 1.6, 20, 1, true), beamMat);
        beam.position.set(0, 1.15, 0.52);
        beam.rotation.x = Math.PI + Math.PI / 6;
        group.add(beam);
        break;
      }

      case 'stage': {
        // Sân khấu sự kiện bọc nhung + viền nhôm vàng champagne + bậc tam cấp
        const deck = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.36, 1.7), primaryMat);
        deck.position.y = 0.18;
        group.add(deck);

        const topSurface = new THREE.Mesh(new THREE.BoxGeometry(2.82, 0.04, 1.72), createMaterial('#232a27', { roughness: 0.32, metalness: 0.2 }));
        topSurface.position.y = 0.38;
        group.add(topSurface);

        const ledStrip = new THREE.Mesh(
          new THREE.BoxGeometry(2.84, 0.024, 1.74),
          createMaterial(secondaryColor, { emissive: secondaryColor, emissiveIntensity: 1.2 })
        );
        ledStrip.position.y = 0.35;
        group.add(ledStrip);

        const step = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.18, 0.35), primaryMat);
        step.position.set(0, 0.09, 1.0);
        group.add(step);
        break;
      }

      case 'flower': {
        // Đôn trụ hoa cưới sang trọng + bình gốm + cụm hoa hồng & lá rủ
        const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.25, 0.72, 20), porcelainMat);
        plinth.position.y = 0.36;
        group.add(plinth);

        const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.24, 0.04, 20), goldMat);
        rim.position.y = 0.74;
        group.add(rim);

        const urn = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.1, 0.24, 18), goldMat);
        urn.position.y = 0.88;
        group.add(urn);

        const petalGeo = new THREE.DodecahedronGeometry(0.095, 1);
        for (let i = 0; i < 12; i++) {
          const a = (i * Math.PI * 2) / 12;
          const r = i % 2 === 0 ? 0.18 : 0.1;
          const y = i % 2 === 0 ? 1.06 : 1.18;
          const bloom = new THREE.Mesh(petalGeo, i % 3 === 0 ? primaryMat : i % 3 === 1 ? secondaryMat : porcelainMat);
          bloom.position.set(Math.cos(a) * r, y, Math.sin(a) * r);
          group.add(bloom);

          if (i % 2 === 0) {
            const lf = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), leafMat);
            lf.scale.set(1.4, 0.4, 0.8);
            lf.position.set(Math.cos(a) * 0.25, 0.99, Math.sin(a) * 0.25);
            lf.rotation.y = -a;
            group.add(lf);
          }
        }
        break;
      }

      case 'candle': {
        // Bộ 3 nến trụ trong lồng kính pha lê hurricane
        const specs = [
          [-0.14, 0.56, 0.05],
          [0.02, 0.74, -0.06],
          [0.16, 0.44, 0.04],
        ];
        const waxMat = createMaterial('#faf3e6', { roughness: 0.62 });
        const tray = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.34, 0.03, 24), goldMat);
        tray.position.y = 0.015;
        group.add(tray);

        for (const [x, h, z] of specs) {
          const wax = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.058, h, 16), waxMat);
          wax.position.set(x, 0.03 + h / 2, z);
          group.add(wax);

          const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, h + 0.14, 18, 1, true), glassMat);
          glass.position.set(x, 0.03 + (h + 0.14) / 2, z);
          group.add(glass);

          const flame = new THREE.Mesh(new THREE.SphereGeometry(0.024, 10, 10), flameMat);
          flame.scale.set(0.7, 1.5, 0.7);
          flame.position.set(x, 0.06 + h, z);
          group.add(flame);
        }
        break;
      }

      case 'cake': {
        // Bánh sự kiện 3 tầng phủ fondant + viền ngọc trai + đế vàng
        const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.22, 0.14, 24), goldMat);
        stand.position.y = 0.07;
        group.add(stand);

        const tiers = [
          [0.36, 0.24, 0.26, porcelainMat],
          [0.27, 0.22, 0.49, primaryMat],
          [0.19, 0.18, 0.69, porcelainMat],
        ];
        for (const [r, h, y, mat] of tiers) {
          const tier = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 28), mat);
          tier.position.y = y;
          group.add(tier);
          const border = new THREE.Mesh(new THREE.TorusGeometry(r, 0.015, 8, 28), goldMat);
          border.rotation.x = Math.PI / 2;
          border.position.y = y - h / 2 + 0.01;
          group.add(border);
        }
        const topper = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.012, 8, 20), goldMat);
        topper.position.y = 0.87;
        group.add(topper);
        break;
      }

      case 'balloon': {
        // Cụm bóng bay Chrome & Satin lơ lửng
        const base = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.06, 18), goldMat);
        base.position.y = 0.03;
        group.add(base);

        const positions = [
          [0, 1.55, 0, 0.24, goldMat],
          [-0.24, 1.32, 0.08, 0.21, primaryMat],
          [0.25, 1.36, -0.06, 0.21, secondaryMat],
          [-0.12, 1.08, -0.14, 0.19, porcelainMat],
          [0.16, 1.12, 0.14, 0.19, primaryMat],
        ];
        const stringMat = createMaterial('#d8c39b', { roughness: 0.5 });
        for (const [bx, by, bz, r, mat] of positions) {
          const sphere = new THREE.Mesh(new THREE.SphereGeometry(r, 20, 16), mat);
          sphere.scale.set(1, 1.15, 1);
          sphere.position.set(bx, by, bz);
          group.add(sphere);

          const curve = new THREE.LineCurve3(new THREE.Vector3(0, 0.06, 0), new THREE.Vector3(bx, by - r, bz));
          const cord = new THREE.Mesh(new THREE.TubeGeometry(curve, 4, 0.005, 6, false), stringMat);
          group.add(cord);
        }
        break;
      }

      case 'gift': {
        // Hộp quà bọc giấy lụa + nắp rời + nơ ruy-băng vàng kim
        const box = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.46, 0.56), primaryMat);
        box.position.y = 0.23;
        group.add(box);

        const lid = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.1, 0.6), primaryMat);
        lid.position.y = 0.49;
        group.add(lid);

        const ribA = new THREE.Mesh(new THREE.BoxGeometry(0.61, 0.54, 0.08), goldMat);
        ribA.position.y = 0.27;
        const ribB = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.54, 0.61), goldMat);
        ribB.position.y = 0.27;
        group.add(ribA, ribB);

        for (const rot of [0.4, -0.4, 2.0, -2.0]) {
          const loop = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.025, 10, 18), goldMat);
          loop.position.set(Math.sin(rot) * 0.07, 0.58, Math.cos(rot) * 0.04);
          loop.rotation.set(0.3, rot, 0.2);
          group.add(loop);
        }
        break;
      }

      case 'tent': {
        // Nhà bạt Gazebo sân vườn sang trọng kèm cột gỗ & rèm trắng
        const roof = new THREE.Mesh(new THREE.ConeGeometry(1.65, 0.85, 4), createMaterial('#f6f1e8', { roughness: 0.82 }));
        roof.rotation.y = Math.PI / 4;
        roof.position.y = 2.22;
        group.add(roof);

        const poleMat = createMaterial('#7d5e42', { roughness: 0.65 });
        for (const x of [-1.05, 1.05]) {
          for (const z of [-1.05, 1.05]) {
            const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 1.85, 12), poleMat);
            pole.position.set(x, 0.925, z);
            group.add(pole);
          }
        }
        break;
      }

      case 'heart': {
        // Trái tim 3D chạm khắc + viền LED ấm
        const heartShape = new THREE.Shape();
        heartShape.moveTo(0, 0.25);
        heartShape.bezierCurveTo(0, 0.55, -0.48, 0.55, -0.48, 0.18);
        heartShape.bezierCurveTo(-0.48, -0.15, 0, -0.4, 0, -0.58);
        heartShape.bezierCurveTo(0, -0.4, 0.48, -0.15, 0.48, 0.18);
        heartShape.bezierCurveTo(0.48, 0.55, 0, 0.55, 0, 0.25);

        const extrude = new THREE.ExtrudeGeometry(heartShape, {
          depth: 0.18,
          bevelEnabled: true,
          bevelThickness: 0.06,
          bevelSize: 0.05,
          bevelSegments: 4,
        });
        const heart = new THREE.Mesh(extrude, createMaterial(primaryColor, { roughness: 0.28, metalness: 0.25, emissive: primaryColor, emissiveIntensity: 0.22 }));
        heart.position.set(0, 0.92, -0.09);
        group.add(heart);

        const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 0.1, 24), goldMat);
        pedestal.position.y = 0.05;
        group.add(pedestal);
        break;
      }

      case 'star': {
        const starMesh = new THREE.Mesh(
          new THREE.OctahedronGeometry(0.42, 0),
          createMaterial(primaryColor, { metalness: 0.85, roughness: 0.18, emissive: primaryColor, emissiveIntensity: 0.45 })
        );
        starMesh.position.y = 1.05;
        group.add(starMesh);

        const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.22, 0.72, 16), goldMat);
        stand.position.y = 0.36;
        group.add(stand);
        break;
      }

      case 'snowman': {
        const snowMat = createMaterial('#f6f8fb', { roughness: 0.75 });
        const b1 = new THREE.Mesh(new THREE.SphereGeometry(0.38, 22, 18), snowMat);
        b1.position.y = 0.36;
        const b2 = new THREE.Mesh(new THREE.SphereGeometry(0.28, 20, 16), snowMat);
        b2.position.y = 0.88;
        const b3 = new THREE.Mesh(new THREE.SphereGeometry(0.2, 18, 14), snowMat);
        b3.position.y = 1.28;
        const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.045, 10, 20), createMaterial('#b82834', { roughness: 0.8 }));
        scarf.rotation.x = Math.PI / 2;
        scarf.position.y = 1.1;
        const hat = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.24, 18), darkMetalMat);
        hat.position.y = 1.56;
        const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.03, 18), darkMetalMat);
        brim.position.y = 1.44;
        const nose = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.15, 10), createMaterial('#eb7626', { roughness: 0.5 }));
        nose.rotation.x = Math.PI / 2;
        nose.position.set(0, 1.28, 0.23);
        group.add(b1, b2, b3, scarf, hat, brim, nose);
        break;
      }

      case 'branch': {
        // Chậu gốm cao cấp + cành đào / mai / anh đào uốn lượn + hoa nở rộ
        const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.18, 0.44, 20), porcelainMat);
        pot.position.y = 0.22;
        group.add(pot);

        const woodMat = createMaterial('#5d4131', { roughness: 0.85 });
        const trunkCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(0, 0.4, 0),
          new THREE.Vector3(0.08, 0.95, 0.04),
          new THREE.Vector3(-0.06, 1.5, -0.02),
        ]);
        group.add(new THREE.Mesh(new THREE.TubeGeometry(trunkCurve, 16, 0.038, 10, false), woodMat));

        const blossomGeo = new THREE.DodecahedronGeometry(0.065, 1);
        for (let i = 0; i < 6; i++) {
          const ang = (i * Math.PI * 2) / 6;
          const startY = 0.8 + (i % 3) * 0.26;
          const bCurve = new THREE.CatmullRomCurve3([
            new THREE.Vector3(0, startY, 0),
            new THREE.Vector3(Math.cos(ang) * 0.32, startY + 0.16, Math.sin(ang) * 0.32),
            new THREE.Vector3(Math.cos(ang) * 0.52, startY + 0.24, Math.sin(ang) * 0.52),
          ]);
          group.add(new THREE.Mesh(new THREE.TubeGeometry(bCurve, 10, 0.016, 8, false), woodMat));

          for (let j = 0; j < 4; j++) {
            const p = bCurve.getPoint(0.4 + j * 0.2);
            const fl = new THREE.Mesh(blossomGeo, j % 2 ? primaryMat : secondaryMat);
            fl.position.set(p.x + (j - 1.5) * 0.03, p.y + 0.03, p.z + (j % 2 ? 0.04 : -0.04));
            group.add(fl);
          }
        }
        break;
      }

      default: {
        // Vật dụng trang trí tiêu chuẩn trên bục vàng đồng
        const plinth = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.68, 0.54), primaryMat);
        plinth.position.y = 0.34;
        const cap = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.06, 0.6), goldMat);
        cap.position.y = 0.71;
        const orb = new THREE.Mesh(new THREE.DodecahedronGeometry(0.18, 1), secondaryMat);
        orb.position.y = 0.92;
        group.add(plinth, cap, orb);
      }
    }

    return enableShadows(group);
  }

  function disposeObject3DTree(rootObj) {
    if (!rootObj) return;
    rootObj.traverse((node) => {
      if (node.isMesh) {
        if (node.geometry && typeof node.geometry.dispose === 'function') {
          node.geometry.dispose();
        }
        const mats = Array.isArray(node.material) ? node.material : [node.material];
        mats.forEach((m) => {
          if (m && typeof m.dispose === 'function') {
            m.dispose();
          }
        });
      }
    });
    while (rootObj.children && rootObj.children.length) {
      rootObj.remove(rootObj.children[0]);
    }
  }

  function createWebGLRenderer(canvas) {
    const webgl = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: false,
      preserveDrawingBuffer: true,
    });
    webgl.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    webgl.shadowMap.enabled = true;
    webgl.shadowMap.type = THREE.PCFSoftShadowMap;
    webgl.toneMapping = THREE.ACESFilmicToneMapping;
    webgl.toneMappingExposure = 1.15;
    if (THREE.SRGBColorSpace && 'outputColorSpace' in webgl) {
      webgl.outputColorSpace = THREE.SRGBColorSpace;
    } else if (THREE.sRGBEncoding) {
      webgl.outputEncoding = THREE.sRGBEncoding;
    }
    return webgl;
  }

  /* ------------------------------------------------------------------------
     4. STUDIO 3D ĐẦY ĐỦ: KÉO THẢ CHUỘT, THAM QUAN TOÀN MÀN HÌNH & ĐỔI NỀN
     ------------------------------------------------------------------------ */

  function mountStudio(root, initialTheme) {
    let theme = initialTheme || data().events[0];
    if (typeof window.THREE === 'undefined') {
      root.innerHTML = `<div class="studio-fallback"><img src="${esc(theme.image)}" alt="${esc(theme.name)}"><div class="p-4"><h3>Không tìm thấy thư viện Three.js</h3><p class="ev-muted">Vui lòng kiểm tra tệp <code>assets/vendor/three/three.min.js</code>.</p></div></div>`;
      return () => {};
    }

    applyStudioPageTheme(theme.id);
    let themeCfg = STUDIO_THEMES[theme.id] || STUDIO_THEMES.wedding;

    let state = {
      theme: theme.id,
      wall: theme.wall,
      floor: '#a88d77',
      light: theme.accent,
      enabled: true,
      objects: [],
    };
    let selectedId = null;
    let isWalkthrough = false;
    let disposed = false;

    const findProp = (k) =>
      data().props.find((p) => p.kind === k) ||
      (k === 'table'
        ? data().props.find((p) => p.name.includes('Bàn'))
        : k === 'gift'
        ? data().props.find((p) => p.name.includes('Hộp quà'))
        : k === 'candle'
        ? data().props.find((p) => p.name.includes('Nến'))
        : k === 'branch'
        ? data().props.find((p) => p.name.includes('Cành hoa'))
        : null);

    function makeObject(k, x = 0, z = 0, s = 1, y = 0, prop) {
      const p = prop || findProp(k);
      return {
        id: DB.uid('O'),
        kind: k,
        name: p?.name || EXTRA_KINDS[k] || k,
        productId: p?.productId || '',
        price: p?.price || 100000,
        x,
        y,
        z,
        s,
        r: 0,
        color: theme.accent,
        secondary: theme.secondary,
      };
    }

    function applyDefaults() {
      state.wall = theme.wall;
      state.floor =
        theme.id === 'garden'
          ? '#6f8e59'
          : ['cyber', 'music', 'halloween', 'moon'].includes(theme.id)
          ? '#3b3544'
          : theme.id === 'wedding'
          ? '#e8dfd4'
          : theme.id === 'tet'
          ? '#8c5d45'
          : '#b79c82';
      state.light = theme.accent;
      state.enabled = true;
      state.objects = (LAYOUTS[theme.id] || LAYOUTS.wedding).map(
        ([k, x, z, s, y]) => makeObject(k, x, z, s, y)
      );
      selectedId = null;
    }

    applyDefaults();

    root.innerHTML = `
      <div class="d-flex flex-wrap justify-content-between align-items-end gap-3 pb-4 mb-4 border-bottom border-secondary border-opacity-25">
        <div>
          <span id="studio-theme-eyebrow" class="ev-eyebrow">${esc(theme.name)} · THREE.JS PBR STUDIO</span>
          <h2 id="studio-theme-title" class="display-6 mb-1">${esc(theme.title)}</h2>
          <p class="small ev-muted mb-0">Thiết kế không gian trực quan bằng đồ họa WebGL 3D, tùy biến từng vật dụng và ánh sáng sân khấu.</p>
        </div>
        <div class="d-flex flex-wrap align-items-center gap-2">
          <input type="hidden" id="f-studio-theme" value="${esc(theme.id)}">
          <div class="ev-studio-dd" id="studio-theme-dd">
            <button
              type="button"
              id="studio-dd-trigger"
              class="ev-studio-dd-trigger"
              aria-haspopup="listbox"
              aria-expanded="false"
            >
              <span>Chủ đề: <strong id="studio-dd-label">${esc(theme.name)}</strong></span>
              <span class="ev-studio-dd-caret" aria-hidden="true">▾</span>
            </button>
            <div class="ev-studio-dd-menu" id="studio-dd-menu" role="listbox" aria-label="Chọn chủ đề không gian 3D">
              ${data()
                .events.map((e) => {
                  const cfg = STUDIO_THEMES[e.id] || STUDIO_THEMES.wedding;
                  return `
                    <button
                      type="button"
                      class="ev-studio-dd-item ${e.id === theme.id ? 'is-active' : ''}"
                      data-studio-theme-opt="${esc(e.id)}"
                      role="option"
                      aria-selected="${e.id === theme.id}"
                    >
                      <span>${esc(e.name)}</span>
                      <span class="ev-studio-dd-swatches" aria-hidden="true">
                        <i style="background:${esc(e.wall || '#FAF7F2')}"></i>
                        <i style="background:${esc(cfg.accent || '#C9A25D')}"></i>
                      </span>
                    </button>
                  `;
                })
                .join('')}
            </div>
          </div>

          <div class="ev-studio-theme-preview" id="studio-theme-preview" aria-hidden="true">
            <div class="ev-studio-preview-stage">
              <canvas id="studio-preview-canvas" class="ev-studio-preview-canvas"></canvas>
              <span class="ev-studio-preview-badge">3D Live Preview</span>
            </div>
            <h4 class="ev-studio-preview-title" id="studio-preview-title"></h4>
            <p class="ev-studio-preview-desc" id="studio-preview-desc"></p>
            <div class="ev-studio-preview-palette" id="studio-preview-palette"></div>
            <div class="ev-studio-preview-props" id="studio-preview-props"></div>
          </div>

          <button type="button" class="ev-btn ev-btn-outline ev-btn-sm" data-s="reset">Khôi phục</button>
          <button type="button" class="ev-btn ev-btn-outline ev-btn-sm" data-s="snap">Chụp PNG</button>
          <button type="button" class="ev-btn ev-btn-gold ev-btn-sm" data-s="save">Lưu thiết kế</button>
        </div>
      </div>

      <div class="ev-studio-layout">
        <aside class="ev-studio-col-left">
          <div class="ev-panel h-100 d-flex flex-column">
            <div class="d-flex justify-content-between align-items-center mb-2">
              <h3 class="h6 mb-0">Thư viện vật dụng 3D</h3>
              <span class="small ev-muted" id="prop-lib-count">${data().props.length} mẫu</span>
            </div>
            <input id="prop-search" class="form-control form-control-sm mb-3" placeholder="Tìm vật dụng..." aria-label="Tìm vật dụng">
            <div id="prop-list" class="ev-studio-props flex-grow-1"></div>
          </div>
        </aside>

        <div class="ev-studio-col-center">
          <div id="studio-stage-wrap" class="ev-studio-stage h-100">
            <canvas class="ev-studio-canvas" aria-label="Không gian 3D Three.js tương tác" tabindex="0"></canvas>

            <div class="ev-studio-hud-top">
              <span id="studio-prop-count" class="ev-studio-pill">WebGL 3D · ${state.objects.length} vật dụng</span>
              <span class="ev-studio-pill ev-studio-pill-accent">Kéo nền để xoay 360°</span>
            </div>

            <div class="ev-studio-dock-wrap">
              <div class="ev-studio-dock">
                <button type="button" class="ev-studio-dock-btn is-active" data-s="orbit">Tổng thể</button>
                <button type="button" class="ev-studio-dock-btn" data-s="walk">Tham quan 360°</button>
                <button type="button" class="ev-studio-dock-btn" data-s="zoom+" aria-label="Phóng to">+</button>
                <button type="button" class="ev-studio-dock-btn" data-s="zoom-" aria-label="Thu nhỏ">−</button>
              </div>
            </div>

            <!-- HUD Toàn màn hình khi bật Tham quan tự do -->
            <div class="ev-walkthrough-hud">
              <div class="ev-walkthrough-bar">
                <div class="d-flex align-items-center gap-2">
                  <span class="badge rounded-pill ev-badge-buy">THAM QUAN 360°</span>
                  <span id="studio-walk-title" class="small">${esc(theme.title)} · Giữ chuột kéo để xoay góc nhìn · Dùng WASD / Mũi tên để đi lại tự do</span>
                </div>
                <button type="button" class="ev-btn ev-btn-gold ev-btn-sm" data-s="exit-walk">Thoát tham quan (ESC)</button>
              </div>

              <div class="d-flex justify-content-between align-items-end">
                <div class="ev-walk-pad" aria-label="Điều khiển di chuyển">
                  <span></span>
                  <button type="button" data-move="forward" aria-label="Tiến tới">↑</button>
                  <span></span>
                  <button type="button" data-move="left" aria-label="Sang trái">←</button>
                  <button type="button" data-move="backward" aria-label="Lùi lại">↓</button>
                  <button type="button" data-move="right" aria-label="Sang phải">→</button>
                </div>
                <div class="ev-walkthrough-bar py-2 px-3 small">
                  <span>Cuộn chuột để điều chỉnh tầm nhìn</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        <aside class="ev-studio-col-right">
          <div class="ev-panel ev-studio-props-panel h-100">
            <h3 class="h6 pb-2 mb-3 border-bottom border-secondary border-opacity-25">Thuộc tính phòng &amp; vật dụng</h3>
            <div class="d-flex justify-content-between align-items-center mb-2">
              <label class="small ev-muted" for="wall">Tông tường</label>
              <input class="form-control form-control-color form-control-sm" type="color" id="wall" value="${state.wall}">
            </div>
            <div class="d-flex justify-content-between align-items-center mb-2">
              <label class="small ev-muted" for="floor">Chất liệu sàn</label>
              <input class="form-control form-control-color form-control-sm" type="color" id="floor" value="${state.floor}">
            </div>
            <div class="d-flex justify-content-between align-items-center mb-2">
              <label class="small ev-muted" for="light">Màu ánh sáng</label>
              <input class="form-control form-control-color form-control-sm" type="color" id="light" value="${state.light}">
            </div>
            <label class="form-check-label small d-flex align-items-center justify-content-between gap-2 mb-3 pt-1">
              <span>Đèn sân khấu &amp; trang trí</span>
              <input class="form-check-input mt-0" type="checkbox" id="lighting" checked>
            </label>
            <hr class="border-secondary border-opacity-25">
            <div id="object-editor" class="mb-3"></div>
            <div>
              <label class="form-label" for="object-select">Vật dụng trong phòng</label>
              <select class="form-select form-select-sm" id="object-select"></select>
            </div>
          </div>
        </aside>
      </div>

      <div class="ev-panel d-flex flex-wrap justify-content-between align-items-center gap-3 mt-4">
        <div>
          <span class="ev-eyebrow mb-1">Dự toán vật dụng trong phòng</span>
          <div class="d-flex align-items-baseline gap-3">
            <h3 id="studio-total" class="h3 font-serif mb-0"></h3>
            <span id="studio-total-count" class="small ev-muted">${state.objects.length} vật dụng đã bố trí</span>
          </div>
        </div>
        <div class="d-flex flex-wrap gap-2">
          <button type="button" class="ev-btn ev-btn-outline" data-s="cart">Đưa vật dụng vào giỏ</button>
          <a id="studio-booking-link" class="ev-btn ev-btn-gold" href="#booking/${esc(theme.id)}">Đặt sự kiện theo chủ đề</a>
        </div>
      </div>

      <div class="ev-panel mt-3">
        <h3 class="h6 mb-2">Bản thiết kế đã lưu</h3>
        <div id="saved-list"></div>
      </div>
    `;

    const q = (selector) => root.querySelector(selector);
    const stageWrap = q('#studio-stage-wrap');
    const canvas = q('#studio-stage-wrap .ev-studio-canvas') || q('.ev-studio-canvas');

    let webgl;
    try {
      webgl = createWebGLRenderer(canvas);
    } catch (err) {
      stageWrap.innerHTML = `
        <div class="studio-fallback">
          <img src="${esc(theme.image)}" alt="Ảnh tham khảo ${esc(theme.name)}">
          <div class="p-4">
            <h3 class="h5">Không thể khởi tạo WebGL 3D</h3>
            <p class="ev-muted mb-3">${esc(err.message)}. Vui lòng bật tăng tốc phần cứng trên trình duyệt.</p>
            ${link('event/' + theme.id, 'Xem chi tiết chủ đề', 'ev-btn ev-btn-outline ev-btn-sm')}
          </div>
        </div>
      `;
      return () => clearStudioPageTheme();
    }

    // Khởi tạo Scene, RoomEnvironment (PMREM), Camera, Controls & Hệ thống ánh sáng PBR
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(themeCfg.sky);
    scene.fog = new THREE.FogExp2(themeCfg.fog, 0.022);
    stageWrap.style.backgroundColor = '#' + new THREE.Color(themeCfg.sky).getHexString();
    const disposeEnv = applyStudioEnvironment(webgl, scene);

    const camera = new THREE.PerspectiveCamera(44, 1, 0.1, 80);
    const defaultStudioCamPos = new THREE.Vector3(4.8, 3.8, 8.6);
    const defaultStudioTarget = new THREE.Vector3(0, 1.5, 0);
    camera.position.copy(defaultStudioCamPos);

    const controls = new THREE.OrbitControls(camera, canvas);
    controls.target.copy(defaultStudioTarget);
    controls.enableDamping = true;
    controls.dampingFactor = 0.07;
    controls.maxPolarAngle = Math.PI / 2 - 0.03;
    controls.minDistance = 2.8;
    controls.maxDistance = 20;
    controls.update();

    // Hệ thống ánh sáng 3 hướng cho mô hình PBR (.glb)
    const ambientLight = new THREE.AmbientLight(0xffffff, 1.1);
    scene.add(ambientLight);

    const hemiLight = new THREE.HemisphereLight(0xfff9ee, themeCfg.ambient, 0.45);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff4e2, 1.25);
    keyLight.position.set(-5.5, 9.5, 6.5);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(2048, 2048);
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 26;
    keyLight.shadow.camera.left = -7.5;
    keyLight.shadow.camera.right = 7.5;
    keyLight.shadow.camera.top = 7.5;
    keyLight.shadow.camera.bottom = -7.5;
    keyLight.shadow.bias = -0.0005;
    scene.add(keyLight);

    // 2 đèn điểm vàng ấm (#C9A25D) chiếu trực tiếp vào cổng vòm hoa
    const archWarmLightL = new THREE.PointLight(0xc9a25d, 1.6, 16, 1.4);
    archWarmLightL.position.set(-2.6, 2.8, 2.4);
    const archWarmLightR = new THREE.PointLight(0xc9a25d, 1.6, 16, 1.4);
    archWarmLightR.position.set(2.6, 2.8, 2.4);
    scene.add(archWarmLightL, archWarmLightR);

    const spotLight = new THREE.SpotLight(new THREE.Color(state.light), 1.85, 24, Math.PI / 4.2, 0.58, 1.2);
    spotLight.position.set(0, 5.6, 2.4);
    spotLight.target.position.set(0, 0.8, -0.5);
    spotLight.castShadow = true;
    spotLight.shadow.mapSize.set(1024, 1024);
    spotLight.shadow.bias = -0.0005;
    scene.add(spotLight, spotLight.target);

    const fillSpot = new THREE.SpotLight(0xffe6bf, 0.85, 22, Math.PI / 3.0, 0.68, 1.2);
    fillSpot.position.set(-4.2, 4.8, 3.6);
    fillSpot.target.position.set(0, 0.8, -0.5);
    fillSpot.castShadow = false;
    scene.add(fillSpot, fillSpot.target);

    const rimLight = new THREE.PointLight(new THREE.Color(state.light), 0.8, 18);
    rimLight.position.set(4.5, 3.6, -2.5);
    scene.add(rimLight);

    // Ánh sáng ấm viền sân khấu tạo chiều sâu điện ảnh
    const stageWarmGlowL = new THREE.PointLight(0xffd796, 0.45, 9, 1.6);
    stageWarmGlowL.position.set(-4.3, 0.45, 3.2);
    const stageWarmGlowR = new THREE.PointLight(0xffd796, 0.45, 9, 1.6);
    stageWarmGlowR.position.set(4.3, 0.45, 3.2);
    scene.add(stageWarmGlowL, stageWarmGlowR);

    // Nhóm phòng kiến trúc & nhóm vật dụng động
    const roomGroup = new THREE.Group();
    const propsGroup = new THREE.Group();
    scene.add(roomGroup, propsGroup);

    const dustParticles = createChampagneDust(120, 9.6, 3.8, 7.6, new THREE.Color(state.light).getHex());
    scene.add(dustParticles);

    // Vòng sáng chọn vật thể
    const selectRing = new THREE.Mesh(
      new THREE.RingGeometry(0.55, 0.68, 36),
      new THREE.MeshBasicMaterial({
        color: 0xe5c47b,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.9,
      })
    );
    selectRing.rotation.x = -Math.PI / 2;
    selectRing.position.y = 0.03;
    selectRing.visible = false;
    scene.add(selectRing);

    let floorMat, wallMat;

    function buildRoomArchitecture() {
      while (roomGroup.children.length) roomGroup.remove(roomGroup.children[0]);

      const dark = ['halloween', 'music', 'cyber', 'moon', 'christmas', 'tet', 'graduation'].includes(theme.id);
      const goldTrim = createMaterial(dark ? '#9c7f52' : '#d4ae6a', {
        metalness: 0.9,
        roughness: 0.2,
        envMapIntensity: 1.4,
      });

      const floorKind = themeCfg.floorTex || 'wood';
      const floorMaps = createFloorMaps(floorKind);
      floorMat = new THREE.MeshStandardMaterial({
        color: new THREE.Color(state.floor),
        map: createFloorTexture(floorKind),
        bumpMap: floorMaps.bumpMap,
        bumpScale: floorKind === 'marble' || floorKind === 'darkmarble' ? 0.008 : 0.022,
        roughnessMap: floorMaps.roughnessMap,
        roughness: floorKind === 'marble' || floorKind === 'darkmarble' ? 0.22 : floorKind === 'grass' ? 0.88 : 0.46,
        metalness: floorKind === 'marble' || floorKind === 'darkmarble' ? 0.16 : 0.05,
        envMapIntensity: floorKind === 'marble' || floorKind === 'darkmarble' ? 1.25 : 0.85,
      });

      const floor = new THREE.Mesh(new THREE.BoxGeometry(10.2, 0.22, 8.2), floorMat);
      floor.position.y = -0.11;
      floor.receiveShadow = true;
      roomGroup.add(floor);

      const plinth = new THREE.Mesh(new THREE.BoxGeometry(10.6, 0.16, 8.6), createMaterial('#2c2724', { roughness: 0.65, metalness: 0.15 }));
      plinth.position.y = -0.3;
      roomGroup.add(plinth);

      // Vòng viền ánh sáng ấm quanh sân khấu (LED cove champagne)
      const warmEdgeMat = createMaterial('#ffe2a8', {
        emissive: '#ffcf78',
        emissiveIntensity: state.enabled ? 1.35 : 0.2,
        roughness: 0.25,
      });
      const edgeFront = new THREE.Mesh(new THREE.BoxGeometry(10.32, 0.036, 0.045), warmEdgeMat);
      edgeFront.position.set(0, -0.015, 4.12);
      const edgeRight = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.036, 8.32), warmEdgeMat);
      edgeRight.position.set(5.12, -0.015, 0);
      const edgeLeft = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.036, 8.32), warmEdgeMat);
      edgeLeft.position.set(-5.12, -0.015, 0);
      const edgeBack = new THREE.Mesh(new THREE.BoxGeometry(10.32, 0.036, 0.045), warmEdgeMat);
      edgeBack.position.set(0, -0.015, -4.12);
      roomGroup.add(edgeFront, edgeRight, edgeLeft, edgeBack);

      if (theme.id !== 'garden') {
        wallMat = createMaterial(state.wall, { roughness: 0.78, metalness: 0.04 });

        const backWall = new THREE.Mesh(new THREE.BoxGeometry(10.2, 4.1, 0.18), wallMat);
        backWall.position.set(0, 2.05, -4.1);
        backWall.receiveShadow = true;
        roomGroup.add(backWall);

        const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.18, 4.1, 8.2), wallMat);
        leftWall.position.set(-5.1, 2.05, 0);
        leftWall.receiveShadow = true;
        roomGroup.add(leftWall);

        // Phào chỉ chân tường & trần + đèn tường sconce sang trọng
        const baseBack = new THREE.Mesh(new THREE.BoxGeometry(10.2, 0.22, 0.08), goldTrim);
        baseBack.position.set(0, 0.11, -3.98);
        const crownBack = new THREE.Mesh(new THREE.BoxGeometry(10.2, 0.12, 0.1), goldTrim);
        crownBack.position.set(0, 4.02, -3.98);
        const baseLeft = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.22, 8.2), goldTrim);
        baseLeft.position.set(-4.98, 0.11, 0);
        const crownLeft = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.12, 8.2), goldTrim);
        crownLeft.position.set(-4.98, 4.02, 0);
        roomGroup.add(baseBack, crownBack, baseLeft, crownLeft);

        // Khung phào nổi & đèn tường
        for (const x of [-3.6, -1.2, 1.2, 3.6]) {
          const panelFrame = new THREE.Mesh(new THREE.BoxGeometry(1.9, 2.9, 0.04), goldTrim);
          panelFrame.position.set(x, 2.1, -3.99);
          const panelInner = new THREE.Mesh(new THREE.BoxGeometry(1.78, 2.78, 0.05), wallMat);
          panelInner.position.set(x, 2.1, -3.98);
          roomGroup.add(panelFrame, panelInner);
        }

        const bulbGlow = createMaterial('#ffe4a8', { emissive: '#ffcf78', emissiveIntensity: 1.8 });
        for (const x of [-4.6, -2.4, 0, 2.4, 4.6]) {
          const sconce = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.24, 14), goldTrim);
          sconce.position.set(x, 3.45, -3.92);
          const globe = new THREE.Mesh(new THREE.SphereGeometry(0.09, 14, 12), bulbGlow);
          globe.position.set(x, 3.62, -3.9);
          roomGroup.add(sconce, globe);
        }

        // Thảm trung tâm sang trọng
        if (['wedding', 'vintage', 'valentine', 'boho', 'christmas', 'birthday'].includes(theme.id)) {
          const rugColor =
            theme.id === 'christmas' ? '#6f2228' : theme.id === 'valentine' ? '#d49aa4' : '#e6dac8';
          const rug = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.024, 5.2), createMaterial(rugColor, { roughness: 0.92 }));
          rug.position.y = 0.012;
          rug.receiveShadow = true;
          roomGroup.add(rug);
        }
      } else {
        // Cột đèn dây sân vườn ngoài trời
        const postMat = createMaterial('#6e533b', { roughness: 0.72 });
        const bulbMat = createMaterial('#ffe29c', { emissive: '#ffcf70', emissiveIntensity: 2.0 });
        for (const x of [-4.6, 4.6]) {
          for (const z of [-3.6, 3.6]) {
            const p = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 3.3, 12), postMat);
            p.position.set(x, 1.65, z);
            const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 10), bulbMat);
            lamp.position.set(x, 3.35, z);
            roomGroup.add(p, lamp);
          }
        }
      }
    }

    const meshMap = new Map();

    function syncProps3D() {
      while (propsGroup.children.length) propsGroup.remove(propsGroup.children[0]);
      meshMap.clear();

      for (const obj of state.objects) {
        const mesh3D = buildProp3D(obj.kind, obj.color, obj.secondary);
        mesh3D.position.set(obj.x, obj.y, obj.z);
        mesh3D.scale.setScalar(obj.s);
        mesh3D.rotation.y = (obj.r * Math.PI) / 180;
        mesh3D.userData.objectId = obj.id;
        propsGroup.add(mesh3D);
        meshMap.set(obj.id, mesh3D);
      }

      updateSelectionRing();
    }

    function updateSelectionRing() {
      const obj = state.objects.find((x) => x.id === selectedId);
      if (!obj) {
        selectRing.visible = false;
        return;
      }
      selectRing.visible = true;
      selectRing.position.set(obj.x, 0.035, obj.z);
      selectRing.scale.setScalar(Math.max(0.75, obj.s * 1.15));
    }

    function updateLightsAndColors() {
      const c = new THREE.Color(state.light);
      const warmGold = new THREE.Color(0xc9a25d);
      const blendedArchColor = warmGold.clone().lerp(c, 0.45);
      spotLight.color.copy(c);
      rimLight.color.copy(c);
      archWarmLightL.color.copy(blendedArchColor);
      archWarmLightR.color.copy(blendedArchColor);
      ambientLight.intensity = state.enabled ? 1.1 : 0.35;
      spotLight.intensity = state.enabled ? 1.85 : 0.15;
      fillSpot.intensity = state.enabled ? 0.95 : 0.1;
      rimLight.intensity = state.enabled ? 0.8 : 0.1;
      keyLight.intensity = state.enabled ? 1.25 : 0.35;
      archWarmLightL.intensity = state.enabled ? 1.6 : 0.15;
      archWarmLightR.intensity = state.enabled ? 1.6 : 0.15;
      stageWarmGlowL.intensity = state.enabled ? 0.45 : 0.06;
      stageWarmGlowR.intensity = state.enabled ? 0.45 : 0.06;
      dustParticles.material.color.copy(c);

      if (floorMat) floorMat.color.set(state.floor);
      if (wallMat) wallMat.color.set(state.wall);
    }

    let statusFadeTimer = 0;

    function switchStudioTheme(newThemeId, savedDesign = null) {
      const nextTheme = eventBy(newThemeId) || data().events[0];
      if (!nextTheme) return;

      theme = nextTheme;
      themeCfg = STUDIO_THEMES[theme.id] || STUDIO_THEMES.wedding;
      applyStudioPageTheme(theme.id);

      // Cập nhật hash âm thầm để không kích hoạt hashchange / Curtain Wipe / scroll reset
      try {
        if (window.history && typeof window.history.replaceState === 'function') {
          window.history.replaceState(null, '', '#studio/' + theme.id);
        }
      } catch {
        // Bỏ qua trên một số môi trường file:// bị giới hạn replaceState
      }

      if (savedDesign) {
        state = structuredClone(savedDesign);
        state.theme = theme.id;
        selectedId = null;
      } else {
        state.theme = theme.id;
        applyDefaults();
      }

      // Cập nhật trực tiếp vật thể & ánh sáng trong Three.js
      scene.background = new THREE.Color(themeCfg.sky);
      scene.fog = new THREE.FogExp2(themeCfg.fog, 0.022);
      stageWrap.style.backgroundColor = '#' + new THREE.Color(themeCfg.sky).getHexString();
      hemiLight.groundColor.setHex(themeCfg.ambient);

      buildRoomArchitecture();
      syncProps3D();
      updateLightsAndColors();

      // Đồng bộ chữ tiêu đề, dropdown & link đặt sự kiện
      const eyebrowEl = q('#studio-theme-eyebrow');
      const titleEl = q('#studio-theme-title');
      const walkTitleEl = q('#studio-walk-title');
      const bookingEl = q('#studio-booking-link');
      const selectEl = q('#f-studio-theme');
      const ddLabelEl = q('#studio-dd-label');
      if (eyebrowEl) eyebrowEl.textContent = `${theme.name} · THREE.JS PBR STUDIO`;
      if (titleEl) titleEl.textContent = theme.title;
      if (walkTitleEl) {
        walkTitleEl.textContent = `${theme.title} · Giữ chuột kéo để xoay góc nhìn · Dùng WASD / Mũi tên để đi lại tự do`;
      }
      if (bookingEl) bookingEl.setAttribute('href', `#booking/${theme.id}`);
      if (selectEl && selectEl.value !== theme.id) selectEl.value = theme.id;
      if (ddLabelEl) ddLabelEl.textContent = theme.name;
      root.querySelectorAll('[data-studio-theme-opt]').forEach((optBtn) => {
        const isCur = optBtn.dataset.studioThemeOpt === theme.id;
        optBtn.classList.toggle('is-active', isCur);
        optBtn.setAttribute('aria-selected', String(isCur));
      });

      // Hiệu ứng fade nhẹ 200ms ngay trên thanh trạng thái Studio
      const hudTop = q('.ev-studio-hud-top');
      if (hudTop) {
        clearTimeout(statusFadeTimer);
        hudTop.classList.add('is-theme-fading');
        statusFadeTimer = setTimeout(() => {
          refreshUI();
          hudTop.classList.remove('is-theme-fading');
        }, 100);
      } else {
        refreshUI();
      }
    }

    window.__activeStudioSwitchTheme = switchStudioTheme;

    buildRoomArchitecture();
    syncProps3D();
    updateLightsAndColors();

    function resize() {
      if (disposed) return;
      const w = Math.max(1, Math.round(stageWrap.clientWidth || canvas.clientWidth));
      const h = Math.max(1, Math.round(stageWrap.clientHeight || canvas.clientHeight));
      webgl.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      webgl.setSize(w, h, false);
    }

    const onContextLost = (e) => {
      e.preventDefault();
    };
    const onContextRestored = () => {
      if (disposed) return;
      buildRoomArchitecture();
      syncProps3D();
      updateLightsAndColors();
      resize();
    };
    canvas.addEventListener('webglcontextlost', onContextLost, false);
    canvas.addEventListener('webglcontextrestored', onContextRestored, false);

    resize();
    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(stageWrap);
    window.addEventListener('resize', resize, { passive: true });

    /* ----------------------------------------------------------------------
       Kéo thả vật thể trực tiếp bằng chuột (Raycaster + Floor Drag Plane)
       ---------------------------------------------------------------------- */
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    const dragPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    const dragPoint = new THREE.Vector3();
    const dragOffset = new THREE.Vector3();
    let draggingObj = null;

    function getPointerNDC(event) {
      const rect = canvas.getBoundingClientRect();
      pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
    }

    function pickObject(event) {
      getPointerNDC(event);
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(propsGroup.children, true);
      if (!hits.length) return null;

      let node = hits[0].object;
      while (node && !node.userData.objectId && node.parent) {
        node = node.parent;
      }
      return node?.userData?.objectId || null;
    }

    /* ----------------------------------------------------------------------
       Chế độ Tham quan tự do toàn màn hình (WASD + Drag Look 360°)
       ---------------------------------------------------------------------- */
    let walkYaw = 0;
    let walkPitch = -0.05;
    let walkLookDrag = null;
    const keysDown = new Set();

    function enterWalkthrough() {
      isWalkthrough = true;
      stageWrap.classList.add('is-walkthrough');
      controls.enabled = false;
      camera.position.set(0, 1.65, 3.1);
      walkYaw = 0;
      walkPitch = -0.04;
      updateWalkCameraRotation();
      if (stageWrap.requestFullscreen) {
        stageWrap.requestFullscreen().catch(() => {});
      }
      resize();
      toast('Đang ở chế độ Tham quan 360°. Dùng WASD / Mũi tên để đi lại tự do, ESC để thoát.', 'info');
    }

    function exitWalkthrough() {
      if (!isWalkthrough) return;
      isWalkthrough = false;
      stageWrap.classList.remove('is-walkthrough');
      keysDown.clear();
      if (document.fullscreenElement) {
        document.exitFullscreen().catch(() => {});
      }
      controls.enabled = true;
      camera.position.copy(defaultStudioCamPos);
      controls.target.copy(defaultStudioTarget);
      controls.update();
      resize();
    }

    function updateWalkCameraRotation() {
      camera.rotation.order = 'YXZ';
      camera.rotation.y = walkYaw;
      camera.rotation.x = walkPitch;
      camera.rotation.z = 0;
    }

    canvas.addEventListener('pointerdown', (event) => {
      if (isWalkthrough) {
        walkLookDrag = { x: event.clientX, y: event.clientY, yaw: walkYaw, pitch: walkPitch };
        canvas.setPointerCapture(event.pointerId);
        return;
      }

      const hitId = pickObject(event);
      if (hitId) {
        selectedId = hitId;
        const obj = state.objects.find((o) => o.id === hitId);
        if (obj) {
          draggingObj = obj;
          dragPlane.set(new THREE.Vector3(0, 1, 0), -obj.y);
          getPointerNDC(event);
          raycaster.setFromCamera(pointer, camera);
          if (raycaster.ray.intersectPlane(dragPlane, dragPoint)) {
            dragOffset.set(obj.x - dragPoint.x, 0, obj.z - dragPoint.z);
          }
          controls.enabled = false;
          canvas.classList.add('is-dragging-obj');
          canvas.setPointerCapture(event.pointerId);
        }
        refreshUI();
      }
    });

    canvas.addEventListener('pointermove', (event) => {
      if (isWalkthrough) {
        if (!walkLookDrag) return;
        const dx = event.clientX - walkLookDrag.x;
        const dy = event.clientY - walkLookDrag.y;
        walkYaw = walkLookDrag.yaw - dx * 0.0055;
        walkPitch = Math.max(-0.9, Math.min(0.85, walkLookDrag.pitch - dy * 0.0045));
        updateWalkCameraRotation();
        return;
      }

      if (draggingObj) {
        getPointerNDC(event);
        raycaster.setFromCamera(pointer, camera);
        if (raycaster.ray.intersectPlane(dragPlane, dragPoint)) {
          draggingObj.x = Math.round(Math.max(-4.4, Math.min(4.4, dragPoint.x + dragOffset.x)) * 10) / 10;
          draggingObj.z = Math.round(Math.max(-3.4, Math.min(3.4, dragPoint.z + dragOffset.z)) * 10) / 10;
          const mesh3D = meshMap.get(draggingObj.id);
          if (mesh3D) {
            mesh3D.position.set(draggingObj.x, draggingObj.y, draggingObj.z);
          }
          updateSelectionRing();
          // Đồng bộ thanh trượt X/Z thời gian thực
          const sx = q('input[data-prop="x"]');
          const sz = q('input[data-prop="z"]');
          if (sx) sx.value = draggingObj.x;
          if (sz) sz.value = draggingObj.z;
          const vx = q('#value-x');
          const vz = q('#value-z');
          if (vx) vx.textContent = draggingObj.x;
          if (vz) vz.textContent = draggingObj.z;
        }
        return;
      }

      // Đổi con trỏ khi rê chuột lên vật thể
      const hoverId = pickObject(event);
      canvas.classList.toggle('is-hovering-obj', Boolean(hoverId));
    });

    const stopDragging = () => {
      walkLookDrag = null;
      if (draggingObj) {
        draggingObj = null;
        if (!isWalkthrough) controls.enabled = true;
        canvas.classList.remove('is-dragging-obj');
      }
    };
    canvas.addEventListener('pointerup', stopDragging);
    canvas.addEventListener('pointercancel', stopDragging);

    // Xử lý bàn phím WASD / Mũi tên & ESC khi Tham quan
    const onKeyDown = (e) => {
      if (e.key === 'Escape' && isWalkthrough) {
        exitWalkthrough();
        return;
      }
      if (!isWalkthrough) return;
      const k = e.key.toLowerCase();
      if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) {
        e.preventDefault();
        keysDown.add(k);
      }
    };
    const onKeyUp = (e) => keysDown.delete(e.key.toLowerCase());
    const onFullscreenChange = () => {
      if (!document.fullscreenElement && isWalkthrough) {
        exitWalkthrough();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    document.addEventListener('fullscreenchange', onFullscreenChange);

    // Nút điều hướng cảm ứng trên HUD Tham quan
    stageWrap.querySelectorAll('[data-move]').forEach((padBtn) => {
      const dir = padBtn.dataset.move;
      const keyMap = { forward: 'w', backward: 's', left: 'a', right: 'd' };
      const k = keyMap[dir];
      padBtn.addEventListener('pointerdown', () => keysDown.add(k));
      padBtn.addEventListener('pointerup', () => keysDown.delete(k));
      padBtn.addEventListener('pointerleave', () => keysDown.delete(k));
    });

    // Vòng lặp Render 60fps
    const clock = new THREE.Clock();
    let rafId = 0;

    function animate() {
      if (disposed) return;
      rafId = requestAnimationFrame(animate);

      const delta = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.elapsedTime;

      if (isWalkthrough && keysDown.size > 0) {
        const speed = 3.2 * delta;
        const forward = new THREE.Vector3(-Math.sin(walkYaw), 0, -Math.cos(walkYaw));
        const right = new THREE.Vector3(Math.cos(walkYaw), 0, -Math.sin(walkYaw));

        if (keysDown.has('w') || keysDown.has('arrowup')) camera.position.addScaledVector(forward, speed);
        if (keysDown.has('s') || keysDown.has('arrowdown')) camera.position.addScaledVector(forward, -speed);
        if (keysDown.has('a') || keysDown.has('arrowleft')) camera.position.addScaledVector(right, -speed);
        if (keysDown.has('d') || keysDown.has('arrowright')) camera.position.addScaledVector(right, speed);

        camera.position.x = Math.max(-4.5, Math.min(4.5, camera.position.x));
        camera.position.z = Math.max(-3.5, Math.min(3.8, camera.position.z));
      } else if (!isWalkthrough) {
        controls.update();
      }

      if (selectRing.visible) {
        selectRing.material.opacity = 0.65 + Math.sin(elapsed * 4) * 0.25;
      }

      animateChampagneDust(dustParticles, elapsed);
      try {
        webgl.setRenderTarget(null);
        webgl.render(scene, camera);
      } catch {
        // Không để lỗi render đơn lẻ làm dừng vòng lặp rAF của sân khấu chính
      }
    }

    animate();

    /* ----------------------------------------------------------------------
       Đồng bộ giao diện bảng thuộc tính & thư viện vật dụng
       ---------------------------------------------------------------------- */
    function refreshUI() {
      q('#studio-total').textContent = money(
        state.objects.reduce((sum, obj) => sum + obj.price, 0)
      );
      const countHud = q('#studio-prop-count');
      if (countHud) {
        countHud.textContent = `WebGL 3D · ${state.objects.length} vật dụng`;
      }
      const totalCountEl = q('#studio-total-count');
      if (totalCountEl) {
        totalCountEl.textContent = `${state.objects.length} vật dụng đã bố trí`;
      }

      q('#object-select').innerHTML =
        '<option value="">-- Chọn vật dụng --</option>' +
        state.objects
          .map(
            (obj) =>
              `<option value="${obj.id}" ${selectedId === obj.id ? 'selected' : ''}>${esc(obj.name)} · ${obj.id.slice(-3)}</option>`
          )
          .join('');

      const active = state.objects.find((x) => x.id === selectedId);
      q('#object-editor').innerHTML = active
        ? `
            <div class="fw-semibold mb-2">${esc(active.name)}</div>
            ${[
              ['x', 'Vị trí ngang (kéo chuột)', -4.4, 4.4, 0.1],
              ['z', 'Vị trí sâu (kéo chuột)', -3.4, 3.4, 0.1],
              ['y', 'Độ cao', 0, 3, 0.1],
              ['r', 'Góc xoay (°)', -180, 180, 5],
              ['s', 'Tỷ lệ kích thước', 0.3, 2.2, 0.05],
            ]
              .map(
                ([k, label, min, max, step]) => `
                  <div class="mb-2">
                    <div class="d-flex justify-content-between small ev-muted">
                      <span>${label}</span>
                      <span id="value-${k}">${active[k]}</span>
                    </div>
                    <input class="form-range" type="range" data-prop="${k}" min="${min}" max="${max}" step="${step}" value="${active[k]}">
                  </div>
                `
              )
              .join('')}
            <div class="d-flex justify-content-between align-items-center mb-3">
              <span class="small ev-muted">Màu vật dụng</span>
              <input class="form-control form-control-color form-control-sm" type="color" data-prop="color" value="${active.color}">
            </div>
            <button type="button" class="ev-btn ev-btn-outline ev-btn-sm w-100" data-s="delete">Xóa vật dụng</button>
          `
        : '<p class="small ev-muted mb-0">Nhấn vào vật dụng trên khung 3D (hoặc kéo trực tiếp bằng chuột) để chỉnh sửa vị trí và thuộc tính.</p>';

      q('#wall').value = state.wall;
      q('#floor').value = state.floor;
      q('#light').value = state.light;
      q('#lighting').checked = state.enabled;

      q('#saved-list').innerHTML =
        data()
          .designs.map(
            (d) => `
              <div class="ev-summary-line border-bottom">
                <span class="small">${esc(d.name)} · <span class="ev-muted">${esc(eventBy(d.theme)?.name || d.theme)}</span></span>
                <span class="d-inline-flex gap-1">
                  <button type="button" class="ev-btn ev-btn-outline ev-btn-sm" data-s="load:${d.id}">Mở</button>
                  <button type="button" class="ev-btn ev-btn-outline ev-btn-sm" data-s="del-save:${d.id}">Xóa</button>
                </span>
              </div>
            `
          )
          .join('') || '<p class="small ev-muted mb-0">Chưa có bản thiết kế nào được lưu.</p>';

      updateSelectionRing();
    }

    function renderPropLibrary() {
      const search = q('#prop-search').value.toLowerCase();
      q('#prop-list').innerHTML =
        data()
          .props.filter((p) => p.name.toLowerCase().includes(search))
          .map(
            (p) =>
              `<button type="button" class="ev-studio-prop-btn" data-s="add:${esc(p.id)}">
                <span>
                  <span class="d-block fw-medium">${esc(p.name)}</span>
                  <span class="ev-muted small">${money(p.price)}</span>
                </span>
                <span class="ev-studio-prop-add" aria-hidden="true">+</span>
              </button>`
          )
          .join('') +
        Object.entries(EXTRA_KINDS)
          .filter(([, name]) => name.toLowerCase().includes(search))
          .map(
            ([k, name]) =>
              `<button type="button" class="ev-studio-prop-btn" data-s="kind:${k}">
                <span class="fw-medium">${name}</span>
                <span class="ev-studio-prop-add" aria-hidden="true">+</span>
              </button>`
          )
          .join('');
    }

    renderPropLibrary();
    refreshUI();

    root.addEventListener('input', (e) => {
      const t = e.target;
      if (t.id === 'prop-search') renderPropLibrary();
      if (['wall', 'floor', 'light'].includes(t.id)) {
        state[t.id] = t.value;
        updateLightsAndColors();
      }
      if (t.id === 'lighting') {
        state.enabled = t.checked;
        updateLightsAndColors();
      }
      if (t.dataset.prop) {
        const obj = state.objects.find((item) => item.id === selectedId);
        if (obj) {
          const k = t.dataset.prop;
          obj[k] = k === 'color' ? t.value : Number(t.value);
          const display = q('#value-' + k);
          if (display) display.textContent = t.value;

          if (k === 'color') {
            syncProps3D();
          } else {
            const mesh3D = meshMap.get(obj.id);
            if (mesh3D) {
              mesh3D.position.set(obj.x, obj.y, obj.z);
              mesh3D.scale.setScalar(obj.s);
              mesh3D.rotation.y = (obj.r * Math.PI) / 180;
            }
            updateSelectionRing();
          }
        }
      }
    });

    /* ----------------------------------------------------------------------
       Custom Luxury Theme Dropdown + WebGLRenderTarget 3D Preview (0 Context Leaks)
       ---------------------------------------------------------------------- */
    const ddWrap = q('#studio-theme-dd');
    const ddTrigger = q('#studio-dd-trigger');
    const ddMenu = q('#studio-dd-menu');
    const previewPop = q('#studio-theme-preview');
    const previewCanvas = q('#studio-preview-canvas');
    const previewCtx = previewCanvas?.getContext?.('2d') || null;
    const previewSnapshotCache = new Map();

    const PREVIEW_W = 280;
    const PREVIEW_H = 164;
    const previewRT = new THREE.WebGLRenderTarget(PREVIEW_W, PREVIEW_H, {
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      format: THREE.RGBAFormat,
    });
    const previewPixels = new Uint8Array(PREVIEW_W * PREVIEW_H * 4);

    const previewScene = new THREE.Scene();
    previewScene.environment = scene.environment;
    const previewCamera = new THREE.PerspectiveCamera(40, PREVIEW_W / PREVIEW_H, 0.1, 80);
    const pHemi = new THREE.HemisphereLight(0xfff9ee, 0x26352e, 0.95);
    const pDir = new THREE.DirectionalLight(0xfff2dc, 1.35);
    pDir.position.set(5, 8, 6);
    const pSpot = new THREE.SpotLight(0xffe4b5, 1.5, 24, Math.PI / 3.5, 0.5, 1.1);
    pSpot.position.set(0, 6.2, 3.2);
    previewScene.add(pHemi, pDir, pSpot, pSpot.target);
    const previewGroup = new THREE.Group();
    previewScene.add(previewGroup);

    const KIND_LABELS = {
      arch: 'Cổng vòm hoa',
      table: 'Bàn tiệc tròn',
      chair: 'Ghế Chiavari',
      flower: 'Trụ hoa nghệ thuật',
      candle: 'Cụm nến pha lê',
      lantern: 'Đèn lồng lụa',
      pumpkin: 'Bí ngô phát sáng',
      tree: 'Cây thông Noel',
      gift: 'Hộp quà lụa',
      snowman: 'Người tuyết',
      branch: 'Cành hoa',
      balloon: 'Cụm bóng bay',
      cake: 'Bánh kem tầng',
      heart: 'Khung trái tim',
      stage: 'Sân khấu chính',
      screen: 'Màn hình LED',
      star: 'Ngôi sao phát sáng',
      tent: 'Lều tiệc sân vườn',
      speaker: 'Loa sân khấu',
      light: 'Đèn spotlight',
    };

    function getThemeFloorColor(tid) {
      return tid === 'garden'
        ? '#6f8e59'
        : ['cyber', 'music', 'halloween', 'moon'].includes(tid)
        ? '#3b3544'
        : tid === 'wedding'
        ? '#e8dfd4'
        : tid === 'tet'
        ? '#8c5d45'
        : '#b79c82';
    }

    function buildThemePreviewScene(ev, cfg, floorHex) {
      previewScene.background = new THREE.Color(cfg.sky);
      pHemi.groundColor.setHex(cfg.ambient || 0x26352e);
      pSpot.color.set(ev.accent || '#ffe4b5');

      while (previewGroup.children.length) previewGroup.remove(previewGroup.children[0]);
      previewGroup.position.set(0, 0, 0);
      previewGroup.rotation.set(0, 0, 0);

      // Sàn chuẩn theo chất liệu từng chủ đề (cỏ xanh / đá cẩm thạch / gỗ)
      const floorKind = cfg.floorTex || 'wood';
      const mFloor = new THREE.Mesh(
        new THREE.BoxGeometry(8.6, 0.18, 7.0),
        new THREE.MeshStandardMaterial({
          color: new THREE.Color(floorHex),
          map: createFloorTexture(floorKind),
          roughness: floorKind === 'marble' ? 0.25 : floorKind === 'grass' ? 0.9 : 0.48,
          metalness: floorKind === 'marble' ? 0.14 : 0.04,
        })
      );
      mFloor.position.y = -0.09;
      previewGroup.add(mFloor);

      // Tường phông nền theo tông màu của từng chủ đề (trừ sân vườn ngoài trời)
      if (ev.id !== 'garden') {
        const pWallMat = createMaterial(ev.wall || '#e8dfd4', { roughness: 0.78 });
        const backW = new THREE.Mesh(new THREE.BoxGeometry(8.6, 3.4, 0.14), pWallMat);
        backW.position.set(0, 1.7, -3.5);
        const leftW = new THREE.Mesh(new THREE.BoxGeometry(0.14, 3.4, 7.0), pWallMat);
        leftW.position.set(-4.3, 1.7, 0);
        previewGroup.add(backW, leftW);
      }

      // Dựng đầy đủ các vật dụng 3D đặc trưng thực tế từ LAYOUTS[ev.id]
      const layout = LAYOUTS[ev.id] || LAYOUTS.wedding;
      layout.forEach(([k, x, z, s = 1, y = 0]) => {
        const propMesh = buildProp3D(k, ev.accent, ev.secondary);
        propMesh.position.set(x * 0.82, y * 0.82, z * 0.82);
        propMesh.scale.setScalar(s * 0.85);
        previewGroup.add(propMesh);
      });
    }

    function renderThemeSnapshotToPreview(ev, cfg, floorHex) {
      if (!previewCanvas || !previewCtx || !webgl) return;
      if (previewCanvas.width !== PREVIEW_W) previewCanvas.width = PREVIEW_W;
      if (previewCanvas.height !== PREVIEW_H) previewCanvas.height = PREVIEW_H;

      const cached = previewSnapshotCache.get(ev.id);
      if (cached) {
        previewCtx.clearRect(0, 0, PREVIEW_W, PREVIEW_H);
        previewCtx.drawImage(cached, 0, 0, PREVIEW_W, PREVIEW_H);
        return;
      }

      try {
        buildThemePreviewScene(ev, cfg, floorHex);

        // Tính Bounding Box an toàn chống NaN / Infinity
        const box = new THREE.Box3().setFromObject(previewGroup);
        previewCamera.aspect = PREVIEW_W / PREVIEW_H;
        if (!box.isEmpty()) {
          const center = box.getCenter(new THREE.Vector3());
          const size = box.getSize(new THREE.Vector3());
          const maxDim = Math.max(size.x, size.y, size.z);
          if (
            Number.isFinite(maxDim) &&
            maxDim > 0.1 &&
            Number.isFinite(center.x) &&
            Number.isFinite(center.y) &&
            Number.isFinite(center.z)
          ) {
            const fovRad = (previewCamera.fov * Math.PI) / 180;
            const distance = (maxDim / (2 * Math.tan(fovRad / 2))) * 1.15;
            previewCamera.position.set(
              center.x + distance * 0.52,
              center.y + distance * 0.44,
              center.z + distance * 0.88
            );
            previewCamera.lookAt(center);
          } else {
            previewCamera.position.set(0, 6.5, 11.5);
            previewCamera.lookAt(0, 1.5, 0);
          }
        } else {
          previewCamera.position.set(0, 6.5, 11.5);
          previewCamera.lookAt(0, 1.5, 0);
        }
        previewCamera.updateProjectionMatrix();

        // Render offscreen vào WebGLRenderTarget — KHÔNG chạm kích thước canvas chính!
        webgl.setRenderTarget(previewRT);
        webgl.clear();
        webgl.render(previewScene, previewCamera);
        webgl.readRenderTargetPixels(previewRT, 0, 0, PREVIEW_W, PREVIEW_H, previewPixels);
        webgl.setRenderTarget(null);

        // Lật ngược trục Y từ WebGL framebuffer sang 2D Canvas
        const snapCanvas = document.createElement('canvas');
        snapCanvas.width = PREVIEW_W;
        snapCanvas.height = PREVIEW_H;
        const sCtx = snapCanvas.getContext('2d');
        const imgData = sCtx.createImageData(PREVIEW_W, PREVIEW_H);
        const rowStride = PREVIEW_W * 4;
        for (let y = 0; y < PREVIEW_H; y++) {
          const srcOffset = (PREVIEW_H - 1 - y) * rowStride;
          const dstOffset = y * rowStride;
          imgData.data.set(previewPixels.subarray(srcOffset, srcOffset + rowStride), dstOffset);
        }
        sCtx.putImageData(imgData, 0, 0);
        previewSnapshotCache.set(ev.id, snapCanvas);

        previewCtx.clearRect(0, 0, PREVIEW_W, PREVIEW_H);
        previewCtx.drawImage(snapCanvas, 0, 0, PREVIEW_W, PREVIEW_H);
      } catch {
        try {
          webgl.setRenderTarget(null);
        } catch {}
      }
    }

    function showThemePreview(tid) {
      const ev = eventBy(tid);
      if (!ev || !previewPop || !ddMenu) return;
      const cfg = STUDIO_THEMES[ev.id] || STUDIO_THEMES.wedding;
      const floorHex = getThemeFloorColor(ev.id);

      const menuRect = ddMenu.getBoundingClientRect();
      const vw = window.innerWidth || 1200;
      const vh = window.innerHeight || 800;
      const popW = Math.min(304, vw - 24);
      const popH = previewPop.offsetHeight || 320;

      let left = menuRect.right + 12;
      if (left + popW > vw - 12) {
        left = menuRect.left - popW - 12;
      }
      if (left < 12) {
        left = Math.max(12, vw - popW - 12);
      }
      let top = menuRect.top;
      if (top + popH > vh - 12) {
        top = Math.max(76, vh - popH - 12);
      }

      previewPop.style.left = `${Math.round(left)}px`;
      previewPop.style.top = `${Math.round(top)}px`;

      const pTitle = q('#studio-preview-title');
      const pDesc = q('#studio-preview-desc');
      const pPal = q('#studio-preview-palette');
      const pProps = q('#studio-preview-props');
      if (pTitle) pTitle.textContent = `${ev.name} · ${ev.title}`;
      if (pDesc) pDesc.textContent = ev.description || 'Không gian sự kiện 3D tùy biến ánh sáng & vật dụng.';
      if (pPal) {
        pPal.innerHTML = `
          <span><i style="background:${esc(ev.wall || '#FAF7F2')}"></i>Tường</span>
          <span><i style="background:${esc(floorHex)}"></i>Sàn</span>
          <span><i style="background:${esc(ev.accent || '#C9A25D')}"></i>Đèn</span>
        `;
      }
      if (pProps) {
        const layout = LAYOUTS[ev.id] || LAYOUTS.wedding;
        const uniqueKinds = [...new Set(layout.map((item) => item[0]))].slice(0, 5);
        pProps.innerHTML = uniqueKinds
          .map((k) => `<span>${esc(KIND_LABELS[k] || EXTRA_KINDS[k] || k)}</span>`)
          .join('');
      }

      renderThemeSnapshotToPreview(ev, cfg, floorHex);
      previewPop.setAttribute('aria-hidden', 'false');
      previewPop.classList.add('is-visible');
    }

    function hideThemePreview() {
      previewPop?.classList.remove('is-visible');
      previewPop?.setAttribute('aria-hidden', 'true');
    }

    function closeThemeDropdown() {
      ddWrap?.classList.remove('is-open');
      ddTrigger?.setAttribute('aria-expanded', 'false');
      hideThemePreview();
    }

    ddTrigger?.addEventListener('click', (e) => {
      e.stopPropagation();
      const willOpen = !ddWrap.classList.contains('is-open');
      if (willOpen) {
        ddWrap.classList.add('is-open');
        ddTrigger.setAttribute('aria-expanded', 'true');
        showThemePreview(theme.id);
      } else {
        closeThemeDropdown();
      }
    });

    ddMenu?.addEventListener('pointerover', (e) => {
      const opt = e.target.closest?.('[data-studio-theme-opt]');
      if (!opt) return;
      ddMenu.querySelectorAll('.ev-studio-dd-item').forEach((b) => {
        b.classList.toggle('is-hovered', b === opt);
      });
      showThemePreview(opt.dataset.studioThemeOpt);
    });

    ddMenu?.addEventListener('click', (e) => {
      const opt = e.target.closest?.('[data-studio-theme-opt]');
      if (!opt) return;
      const nextId = opt.dataset.studioThemeOpt;
      closeThemeDropdown();
      switchStudioTheme(nextId);
    });

    const onOutsideDropdownClick = (e) => {
      if (!ddWrap?.classList.contains('is-open')) return;
      if (ddWrap.contains(e.target) || previewPop?.contains(e.target)) return;
      closeThemeDropdown();
    };
    const onDropdownEsc = (e) => {
      if (e.key === 'Escape' && ddWrap?.classList.contains('is-open')) {
        closeThemeDropdown();
      }
    };
    document.addEventListener('click', onOutsideDropdownClick);
    window.addEventListener('keydown', onDropdownEsc);

    root.addEventListener('change', (e) => {
      if (e.target.id === 'f-studio-theme' || e.target.id === 'studioThemeSelect') {
        switchStudioTheme(e.target.value);
      }
      if (e.target.id === 'object-select') {
        selectedId = e.target.value || null;
        refreshUI();
      }
    });

    root.addEventListener('click', (e) => {
      const btnEl = e.target.closest('[data-s]');
      if (!btnEl) return;
      const [act, id] = btnEl.dataset.s.split(':');

      try {
        if (act === 'add' || act === 'kind') {
          const p = data().props.find((x) => x.id === id);
          const nextObj = makeObject(p?.kind || id, 0, 0.8, 1, 0, p);
          nextObj.isUserAdded = true;
          state.objects.push(nextObj);
          selectedId = nextObj.id;
          syncProps3D();
          refreshUI();
          toast(`Đã thêm "${nextObj.name}" — bạn có thể kéo trực tiếp bằng chuột.`, 'success');
        } else if (act === 'delete') {
          state.objects = state.objects.filter((o) => o.id !== selectedId);
          selectedId = null;
          syncProps3D();
          refreshUI();
        } else if (act === 'reset' && confirm('Khôi phục bố cục mặc định của chủ đề?')) {
          applyDefaults();
          updateLightsAndColors();
          syncProps3D();
          refreshUI();
        } else if (act === 'orbit') {
          exitWalkthrough();
          camera.position.copy(defaultStudioCamPos);
          controls.target.copy(defaultStudioTarget);
          controls.update();
        } else if (act === 'walk') {
          enterWalkthrough();
        } else if (act === 'exit-walk') {
          exitWalkthrough();
        } else if (act === 'zoom+' || act === 'zoom-') {
          const factor = act === 'zoom+' ? 0.85 : 1.18;
          camera.position.sub(controls.target).multiplyScalar(factor).add(controls.target);
          controls.update();
        } else if (act === 'snap') {
          webgl.render(scene, camera);
          const a = document.createElement('a');
          a.href = canvas.toDataURL('image/png');
          a.download = `eventora-3d-${theme.id}.png`;
          a.click();
          toast('Đã xuất ảnh thiết kế 3D chất lượng cao (PNG).', 'success');
        } else if (act === 'save') {
          const name = prompt(
            'Đặt tên bản thiết kế',
            `${theme.title} · ${new Date().toLocaleDateString('vi-VN')}`
          );
          if (name && name.trim()) {
            data().designs.push({
              ...structuredClone(state),
              id: DB.uid('TK'),
              name: name.trim(),
            });
            DB.save();
            refreshUI();
            toast('Đã lưu bản thiết kế 3D.', 'success');
          }
        } else if (act === 'load') {
          const design = data().designs.find((d) => d.id === id);
          if (design) {
            if (design.theme !== theme.id) {
              switchStudioTheme(design.theme, design);
            } else {
              state = structuredClone(design);
              selectedId = null;
              updateLightsAndColors();
              syncProps3D();
              refreshUI();
            }
            toast('Đã mở bản thiết kế đã lưu.', 'success');
          }
        } else if (act === 'del-save' && confirm('Xóa bản thiết kế này?')) {
          data().designs = data().designs.filter((d) => d.id !== id);
          DB.save();
          refreshUI();
        } else if (act === 'cart') {
          const counts = {};
          for (const obj of state.objects) {
            if (obj.productId && product(obj.productId)) {
              counts[obj.productId] = (counts[obj.productId] || 0) + 1;
            }
          }
          if (!Object.keys(counts).length) {
            throw Error('Phòng hiện chưa có vật dụng nào liên kết với sản phẩm cửa hàng.');
          }
          const hasRental = Object.keys(counts).some((pid) => product(pid).mode === 'rent');
          let start = '';
          let end = '';
          if (hasRental) {
            start = prompt('Nhập ngày nhận thiết bị (YYYY-MM-DD)', today())?.trim() || '';
            if (!start) return;
            end = prompt('Nhập ngày trả thiết bị (YYYY-MM-DD)', start)?.trim() || '';
            if (!end) return;
            if (!isValidDate(start) || !isValidDate(end)) {
              throw Error('Ngày nhận hoặc ngày trả không đúng định dạng YYYY-MM-DD.');
            }
            if (start < today()) throw Error('Ngày nhận thiết bị không được nhỏ hơn hôm nay.');
            if (end < start) throw Error('Ngày trả thiết bị phải lớn hơn hoặc bằng ngày nhận.');
          }

          const backup = structuredClone(data().cart);
          try {
            for (const [pid, qty] of Object.entries(counts)) {
              const p = product(pid);
              addCart(p, qty, p.mode === 'rent' ? start : '', p.mode === 'rent' ? end : '');
            }
          } catch (err) {
            data().cart = backup;
            DB.save();
            throw err;
          }
          refreshHeader();
          toast('Đã thêm các vật dụng liên kết vào giỏ hàng!', 'success');
        }
      } catch (err) {
        toast(err.message, 'danger');
      }
    });

    const pendingId = sessionStorage.getItem('eventora-load-design');
    if (pendingId) {
      sessionStorage.removeItem('eventora-load-design');
      const design = data().designs.find((d) => d.id === pendingId && d.theme === theme.id);
      if (design) {
        state = structuredClone(design);
        updateLightsAndColors();
        syncProps3D();
        refreshUI();
      }
    }

    const pendingHomePresetRaw = sessionStorage.getItem('eventora-studio-preset');
    if (pendingHomePresetRaw) {
      sessionStorage.removeItem('eventora-studio-preset');
      try {
        const preset = JSON.parse(pendingHomePresetRaw);
        if (preset && typeof preset === 'object') {
          if (preset.light) state.light = preset.light;
          if (preset.floor) state.floor = preset.floor;
          if (typeof preset.lightsOn === 'boolean') state.enabled = preset.lightsOn;
          updateLightsAndColors();
          refreshUI();
        }
      } catch {
        // Bỏ qua nếu JSON preset không hợp lệ
      }
    }

    return () => {
      disposed = true;
      clearTimeout(statusFadeTimer);
      if (window.__activeStudioSwitchTheme === switchStudioTheme) {
        delete window.__activeStudioSwitchTheme;
      }
      cancelAnimationFrame(rafId);
      hideThemePreview();
      previewSnapshotCache.clear();
      previewRT.dispose();
      canvas.removeEventListener('webglcontextlost', onContextLost);
      canvas.removeEventListener('webglcontextrestored', onContextRestored);
      document.removeEventListener('click', onOutsideDropdownClick);
      window.removeEventListener('keydown', onDropdownEsc);
      resizeObserver.disconnect();
      window.removeEventListener('resize', resize);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      document.removeEventListener('fullscreenchange', onFullscreenChange);
      clearStudioPageTheme();
      disposeEnv();
      controls.dispose();
      webgl.dispose();
    };
  }

  /* ------------------------------------------------------------------------
     5. KHỐI 3D TƯƠNG TÁC TRANG CHỦ ("MÔ PHỎNG Ý TƯỞNG TRƯỚC KHI TỔ CHỨC")
     ------------------------------------------------------------------------ */

  function mountHomeStage(container) {
    if (!container) return () => {};

    if (typeof window.THREE === 'undefined') {
      container.innerHTML = `<img src="assets/images/wedding.svg" alt="Không gian tiệc cưới minh họa" class="w-100 h-100 rounded-3">`;
      return () => {};
    }

    let activeConceptKey = 'champagne';
    let lightsOn = true;
    let autoRotate = true;
    let disposed = false;

    container.innerHTML = `
      <div class="ev-home-stage-grid">
        <div class="ev-home-stage-media">
          <div class="ev-home-stage-frame position-relative overflow-hidden bg-dark">
            <canvas id="home-3d-canvas" class="ev-home-stage-canvas" aria-label="Sân khấu sự kiện 3D tương tác"></canvas>
            <span class="ev-studio-pill ev-studio-pill-accent position-absolute top-0 start-0 m-3">
              Kéo để xoay 360°
            </span>
          </div>
        </div>

        <div class="ev-home-stage-info d-flex flex-column justify-content-center gap-3">
          <span class="ev-eyebrow mb-0" style="color: #FED392;">EVENT STUDIO 3D</span>
          <h2 class="mb-0">Nhìn thấy ý tưởng trước khi tổ chức.</h2>
          <p class="mb-1">
            Xoay góc nhìn 360°, sắp đặt cổng hoa, phối màu tường vách và điều chỉnh ánh sáng sân khấu ngay trên trình duyệt trước khi chốt đơn thuê.
          </p>

          <div class="ev-home-concept-grid" id="home-concept-pills">
            ${Object.entries(HOME_CONCEPTS)
              .map(
                ([key, cfg]) => `
                  <button type="button" class="ev-concept-pill ${key === activeConceptKey ? 'active' : ''}" data-home-concept="${key}" aria-pressed="${key === activeConceptKey}">
                    <span class="ev-concept-dot" style="background:${cfg.dot}"></span>
                    <span class="ev-concept-label">${cfg.label}</span>
                  </button>
                `
              )
              .join('')}
          </div>

          <div class="ev-home-cta-wrap pt-2">
            ${link('studio/wedding', 'Mở toàn bộ Studio 3D', 'ev-btn ev-btn-champagne')}
          </div>
        </div>
      </div>
    `;

    const canvas = container.querySelector('#home-3d-canvas');
    let webgl;
    try {
      webgl = createWebGLRenderer(canvas);
    } catch {
      canvas.replaceWith(
        Object.assign(document.createElement('img'), {
          src: 'assets/images/wedding.svg',
          alt: 'Sân khấu sự kiện EVENTORA',
          className: 'w-100 rounded-3',
        })
      );
      return () => {};
    }

    const scene = new THREE.Scene();
    const disposeHomeEnv = applyStudioEnvironment(webgl, scene);
    const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 60);
    const defaultHomeCamPos = new THREE.Vector3(4.6, 3.5, 7.2);
    const defaultHomeTarget = new THREE.Vector3(0, 1.15, -0.3);
    camera.position.copy(defaultHomeCamPos);

    const controls = new THREE.OrbitControls(camera, canvas);
    controls.target.copy(defaultHomeTarget);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.autoRotate = true;
    controls.autoRotateSpeed = 1.05;
    controls.maxPolarAngle = Math.PI / 2 - 0.04;
    controls.minDistance = 2.8;
    controls.maxDistance = 14;
    controls.update();

    // Hệ thống ánh sáng 3 hướng cho mô hình PBR (.glb)
    const ambient = new THREE.AmbientLight(0xffffff, 1.1);
    const hemi = new THREE.HemisphereLight(0xfff8eb, 0x24302a, 0.4);
    const dir = new THREE.DirectionalLight(0xfff2dc, 1.25);
    dir.position.set(4, 8, 6);
    dir.castShadow = true;
    dir.shadow.mapSize.set(1024, 1024);
    dir.shadow.bias = -0.0005;

    // 2 đèn điểm vàng ấm (#C9A25D) chiếu nổi bật cổng vòm hoa
    const archWarmL = new THREE.PointLight(0xc9a25d, 1.65, 16, 1.4);
    archWarmL.position.set(-2.5, 2.7, 2.3);
    const archWarmR = new THREE.PointLight(0xc9a25d, 1.65, 16, 1.4);
    archWarmR.position.set(2.5, 2.7, 2.3);

    const spotA = new THREE.SpotLight(0xffe4b5, 2.1, 22, Math.PI / 4.5, 0.5, 1.1);
    spotA.position.set(-2.8, 5.2, 3.4);
    spotA.castShadow = true;
    const spotB = new THREE.SpotLight(0xffe4b5, 2.1, 22, Math.PI / 4.5, 0.5, 1.1);
    spotB.position.set(2.8, 5.2, 3.4);
    spotB.castShadow = true;

    scene.add(ambient, hemi, dir, archWarmL, archWarmR, spotA, spotB);

    const stageGroup = new THREE.Group();
    const floorGroup = new THREE.Group();
    const modelGroup = new THREE.Group();
    stageGroup.add(floorGroup, modelGroup);
    scene.add(stageGroup);
    const dust = createChampagneDust(110, 7.2, 3.6, 6.2, 0xf3d492);
    scene.add(dust);

    let stageRimMat = null;
    let cameraResetAnim = null;

    function buildHomeFloor(cfg) {
      disposeObject3DTree(floorGroup);

      // Sàn đá bóng phản sáng nhẹ có bumpMap & roughnessMap + vòng sáng ấm quanh sân khấu
      const homeFloorMaps = createFloorMaps('marble');
      const floor = new THREE.Mesh(
        new THREE.CylinderGeometry(4.6, 4.8, 0.16, 48),
        new THREE.MeshStandardMaterial({
          color: new THREE.Color(cfg.carpet),
          map: createFloorTexture('marble'),
          bumpMap: homeFloorMaps.bumpMap,
          bumpScale: 0.008,
          roughnessMap: homeFloorMaps.roughnessMap,
          roughness: 0.22,
          metalness: 0.18,
          envMapIntensity: 1.3,
        })
      );
      floor.position.y = -0.08;
      floor.receiveShadow = true;
      floorGroup.add(floor);

      stageRimMat = createMaterial(cfg.accent || '#ffe2a8', {
        emissive: cfg.accent || '#ffcf78',
        emissiveIntensity: lightsOn ? 1.45 : 0.12,
        roughness: 0.2,
      });
      const stageRimGlow = new THREE.Mesh(
        new THREE.TorusGeometry(4.62, 0.032, 10, 64),
        stageRimMat
      );
      stageRimGlow.rotation.x = Math.PI / 2;
      stageRimGlow.position.y = 0.005;
      floorGroup.add(stageRimGlow);
    }

    function buildHomeStageModels(cfg) {
      disposeObject3DTree(modelGroup);

      // Sân khấu chính
      const stage = buildProp3D('stage', cfg.primary, cfg.accent);
      stage.position.set(0, 0, -1.2);
      stage.scale.setScalar(1.18);
      modelGroup.add(stage);

      // Cổng hoa chính trên sân khấu
      const arch = buildProp3D('arch', cfg.primary, cfg.accent);
      arch.position.set(0, 0.44, -1.55);
      arch.scale.setScalar(1.05);
      modelGroup.add(arch);

      // Hai trụ đèn sân khấu & trụ hoa đối xứng
      for (const side of [-1, 1]) {
        const flower = buildProp3D('flower', cfg.primary, cfg.accent);
        flower.position.set(side * 2.1, 0, -1.25);
        modelGroup.add(flower);

        const light = buildProp3D('light', cfg.accent, cfg.primary);
        light.position.set(side * 2.4, 0, 0.5);
        light.rotation.y = side * -0.5;
        modelGroup.add(light);
      }

      // Bàn gallery + nến pha lê phía trước
      const galleryTable = buildProp3D('table', cfg.primary, cfg.accent);
      galleryTable.position.set(0, 0, 1.45);
      galleryTable.scale.setScalar(0.82);
      modelGroup.add(galleryTable);
    }

    function applyHomeLightsState() {
      ambient.intensity = lightsOn ? 1.1 : 0.28;
      hemi.intensity = lightsOn ? 0.4 : 0.12;
      dir.intensity = lightsOn ? 1.25 : 0.25;
      spotA.intensity = lightsOn ? 2.1 : 0;
      spotB.intensity = lightsOn ? 2.1 : 0;
      archWarmL.intensity = lightsOn ? 1.65 : 0;
      archWarmR.intensity = lightsOn ? 1.65 : 0;
      if (stageRimMat) {
        stageRimMat.emissiveIntensity = lightsOn ? 1.45 : 0.08;
      }
      previewState.lightsOn = lightsOn;
    }

    function applyHomeConcept(key) {
      const cfg = HOME_CONCEPTS[key] || HOME_CONCEPTS.champagne;
      activeConceptKey = key in HOME_CONCEPTS ? key : 'champagne';
      previewState.activeConceptKey = activeConceptKey;

      scene.background = new THREE.Color(cfg.bg);
      scene.fog = new THREE.FogExp2(cfg.bg, 0.036);
      if (canvas.parentElement) {
        canvas.parentElement.style.backgroundColor = '#' + new THREE.Color(cfg.bg).getHexString();
      }
      spotA.color.setHex(cfg.spotColor);
      spotB.color.setHex(cfg.spotColor);
      const warmGold = new THREE.Color(0xc9a25d);
      const conceptTint = warmGold.clone().lerp(new THREE.Color(cfg.spotColor), 0.45);
      archWarmL.color.copy(conceptTint);
      archWarmR.color.copy(conceptTint);
      dust.material.color.setHex(cfg.particleColor);

      buildHomeFloor(cfg);
      buildHomeStageModels(cfg);
      applyHomeLightsState();

      container.querySelectorAll('[data-home-concept]').forEach((b) => {
        const isActive = b.dataset.homeConcept === activeConceptKey;
        b.classList.toggle('active', isActive);
        b.setAttribute('aria-pressed', String(isActive));
      });
    }

    function toggleHomeLights() {
      lightsOn = !lightsOn;
      applyHomeLightsState();
      const btnEl = container.querySelector('[data-home-3d="toggle-light"]');
      if (btnEl) {
        btnEl.textContent = lightsOn ? 'Tắt đèn sân khấu' : 'Bật đèn sân khấu';
        btnEl.setAttribute('aria-pressed', String(!lightsOn));
      }
    }

    function toggleHomeAutoRotate() {
      autoRotate = !autoRotate;
      controls.autoRotate = autoRotate;
      previewState.autoRotate = autoRotate;
      const btnEl = container.querySelector('[data-home-3d="toggle-spin"]');
      if (btnEl) {
        btnEl.textContent = autoRotate ? 'Tạm dừng xoay' : 'Tiếp tục xoay';
        btnEl.setAttribute('aria-pressed', String(!autoRotate));
      }
    }

    function resetHomeCamera() {
      stageGroup.rotation.set(0, 0, 0);
      stageGroup.scale.set(1, 1, 1);
      cameraResetAnim = {
        startTime: performance.now(),
        duration: 450,
        fromPos: camera.position.clone(),
        toPos: defaultHomeCamPos.clone(),
        fromTarget: controls.target.clone(),
        toTarget: defaultHomeTarget.clone(),
      };
    }

    function saveHomeConfiguration() {
      const cfg = HOME_CONCEPTS[activeConceptKey] || HOME_CONCEPTS.champagne;
      const preset = {
        conceptKey: activeConceptKey,
        label: cfg.label,
        light: cfg.accent,
        floor: cfg.carpet,
        lightsOn,
        savedAt: new Date().toISOString(),
      };
      try {
        sessionStorage.setItem('eventora-studio-preset', JSON.stringify(preset));
      } catch {
        // Bỏ qua nếu trình duyệt chặn sessionStorage
      }

      let addedCount = 0;
      for (const pid of cfg.products) {
        const item = product(pid);
        if (!item) continue;
        try {
          if (item.mode === 'rent') {
            addCart(item, 1, today(), today());
          } else {
            addCart(item, 1);
          }
          addedCount++;
        } catch {
          // Bỏ qua nếu vượt tồn kho
        }
      }
      refreshHeader();
      toast(
        addedCount
          ? `Đã lưu cấu hình ${cfg.label} (${addedCount} hạng mục) & chuyển sang Studio 3D!`
          : `Đã lưu cấu hình ${cfg.label} & chuyển sang Studio 3D!`,
        'success'
      );
      window.location.hash = '#studio/wedding';
    }

    const previewState = {
      scene,
      camera,
      controls,
      spotLights: [spotA, spotB],
      pointLights: [archWarmL, archWarmR],
      directionalLight: dir,
      ambientLight: ambient,
      modelGroup,
      stageGroup,
      autoRotate,
      lightsOn,
      activeConceptKey,
      setConcept: applyHomeConcept,
      toggleLights: toggleHomeLights,
      toggleAutoRotate: toggleHomeAutoRotate,
      resetCamera: resetHomeCamera,
      saveConfiguration: saveHomeConfiguration,
    };
    window.heroStudioPreview = previewState;

    applyHomeConcept(activeConceptKey);

    function resize() {
      if (disposed) return;
      const w = Math.max(1, Math.round(canvas.clientWidth));
      const h = Math.max(1, Math.round(canvas.clientHeight));
      webgl.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      webgl.setSize(w, h, false);
    }

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    window.addEventListener('resize', resize, { passive: true });

    const clock = new THREE.Clock();
    let rafId = 0;

    const cancelResetAnim = () => {
      cameraResetAnim = null;
    };
    canvas.addEventListener('pointerdown', cancelResetAnim, { passive: true });
    canvas.addEventListener('wheel', cancelResetAnim, { passive: true });

    window.setHomeStageScrollTilt = () => {};

    function animate() {
      if (disposed) return;
      rafId = requestAnimationFrame(animate);

      if (cameraResetAnim) {
        const t = Math.min(1, (performance.now() - cameraResetAnim.startTime) / cameraResetAnim.duration);
        const ease = 1 - Math.pow(1 - t, 3);
        camera.position.lerpVectors(cameraResetAnim.fromPos, cameraResetAnim.toPos, ease);
        controls.target.lerpVectors(cameraResetAnim.fromTarget, cameraResetAnim.toTarget, ease);
        if (t >= 1) {
          cameraResetAnim = null;
        }
      }

      controls.autoRotate = autoRotate && !cameraResetAnim;
      controls.update();
      animateChampagneDust(dust, clock.elapsedTime);
      webgl.render(scene, camera);
    }
    animate();

    const onContainerClick = (e) => {
      const conceptBtn = e.target.closest('[data-home-concept]');
      if (conceptBtn) {
        const key = conceptBtn.dataset.homeConcept;
        applyHomeConcept(key);
        toast(`Đã chuyển sang concept ${HOME_CONCEPTS[key].label}.`, 'info');
        return;
      }

      const actionBtn = e.target.closest('[data-home-3d]');
      if (!actionBtn) return;
      const act = actionBtn.dataset.home3d;

      if (act === 'toggle-light') {
        toggleHomeLights();
      } else if (act === 'toggle-spin') {
        toggleHomeAutoRotate();
      } else if (act === 'reset-cam') {
        resetHomeCamera();
      } else if (act === 'add-config') {
        saveHomeConfiguration();
      }
    };
    container.addEventListener('click', onContainerClick);

    return () => {
      disposed = true;
      container.removeEventListener('click', onContainerClick);
      canvas.removeEventListener('pointerdown', cancelResetAnim);
      canvas.removeEventListener('wheel', cancelResetAnim);
      if (window.heroStudioPreview === previewState) {
        delete window.heroStudioPreview;
      }
      if (window.setHomeStageScrollTilt) {
        delete window.setHomeStageScrollTilt;
      }
      cancelAnimationFrame(rafId);
      ro.disconnect();
      window.removeEventListener('resize', resize);
      disposeHomeEnv();
      controls.dispose();
      webgl.dispose();
    };
  }

  /* ------------------------------------------------------------------------
     6. KHUNG XEM 3D NHANH CHO TỪNG SẢN PHẨM (MODAL "XEM 3D")
     ------------------------------------------------------------------------ */

  function mountProductViewer(container, prod, opts = {}) {
    if (!container || !prod) return () => {};

    if (typeof window.THREE === 'undefined') {
      container.innerHTML = `<img src="${esc(prod.image)}" alt="${esc(prod.name)}" class="w-100 rounded-3">`;
      return () => {};
    }

    container.innerHTML = `
      <div class="ev-viewer-3d-viewport">
        <canvas class="ev-product-3d-canvas" aria-label="Mô hình 3D sản phẩm ${esc(prod.name)}"></canvas>

        <div class="ev-studio-hud-top">
          <span class="ev-studio-pill">360° Three.js WebGL</span>
          <div class="ev-studio-dock" style="padding: 3px;">
            <button type="button" class="ev-studio-dock-btn is-active" data-v3d-light="warm">Ánh sáng ấm</button>
            <button type="button" class="ev-studio-dock-btn" data-v3d-light="night">Ban đêm</button>
            <button type="button" class="ev-studio-dock-btn" data-v3d-light="studio">Studio</button>
          </div>
        </div>

        <div class="ev-studio-dock-wrap">
          <div class="ev-studio-dock">
            <button type="button" class="ev-studio-dock-btn is-active" data-v3d="rotate">Xoay tự động</button>
            <button type="button" class="ev-studio-dock-btn" data-v3d="zoom-in" aria-label="Phóng to">+</button>
            <button type="button" class="ev-studio-dock-btn" data-v3d="zoom-out" aria-label="Thu nhỏ">−</button>
            <button type="button" class="ev-studio-dock-btn" data-v3d="reset" aria-label="Đặt lại góc nhìn">Đặt lại</button>
          </div>
        </div>
      </div>
    `;

    const canvas = container.querySelector('canvas');
    let webgl;
    try {
      webgl = createWebGLRenderer(canvas);
    } catch {
      container.innerHTML = `<img src="${esc(prod.image)}" alt="${esc(prod.name)}" class="w-100 rounded-3"><p class="small ev-muted mt-2 mb-0">Thiết bị hiện không hỗ trợ WebGL 3D — hiển thị ảnh tham khảo.</p>`;
      return () => {};
    }

    let disposed = false;
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x132920);
    const disposeProductEnv = applyStudioEnvironment(webgl, scene);

    const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 40);
    camera.position.set(2.3, 1.85, 3.0);

    const controls = new THREE.OrbitControls(camera, canvas);
    controls.target.set(0, 0.72, 0);
    controls.enableDamping = true;
    controls.autoRotate = true;
    controls.autoRotateSpeed = 1.6;
    controls.minDistance = 1.6;
    controls.maxDistance = 6.5;

    const hemi = new THREE.HemisphereLight(0xfff9ee, 0x26352e, 0.75);
    scene.add(hemi);
    const spot = new THREE.SpotLight(0xffe7ba, 2.0, 14, Math.PI / 4, 0.5);
    spot.position.set(2.5, 4.5, 3.0);
    spot.castShadow = true;
    scene.add(spot);

    const rim = new THREE.PointLight(0xd9bb86, 0.9, 10);
    rim.position.set(-2.5, 2.0, -2.0);
    scene.add(rim);

    // Bục trưng bày tròn có viền vàng đồng thau
    const pedestal = new THREE.Mesh(
      new THREE.CylinderGeometry(1.15, 1.25, 0.12, 40),
      createMaterial('#1b3329', { roughness: 0.32, metalness: 0.2 })
    );
    pedestal.position.y = -0.06;
    pedestal.receiveShadow = true;
    const goldRim = new THREE.Mesh(
      new THREE.TorusGeometry(1.16, 0.02, 10, 48),
      createMaterial('#d9bb86', { metalness: 0.88, roughness: 0.18 })
    );
    goldRim.rotation.x = Math.PI / 2;
    goldRim.position.y = 0;
    scene.add(pedestal, goldRim);

    const kind = prod.icon || 'default';
    let modelGroup = buildProp3D(kind, '#d9bb86', '#f4eee4');
    function mountModel(accentHex, secondaryHex) {
      if (modelGroup) scene.remove(modelGroup);
      modelGroup = buildProp3D(kind, accentHex, secondaryHex);
      const box = new THREE.Box3().setFromObject(modelGroup);
      const size = box.getSize(new THREE.Vector3());
      const maxDim = Math.max(size.x, size.y, size.z, 0.5);
      modelGroup.scale.setScalar(1.45 / maxDim);
      scene.add(modelGroup);
    }
    mountModel('#d9bb86', '#f4eee4');

    const dust = createChampagneDust(45, 3.2, 2.2, 3.2, 0xe8c782);
    scene.add(dust);

    const onViewportClick = (ev) => {
      const lightBtn = ev.target.closest?.('[data-v3d-light]');
      if (lightBtn) {
        const mode = lightBtn.dataset.v3dLight;
        container
          .querySelectorAll('[data-v3d-light]')
          .forEach((b) => b.classList.toggle('is-active', b === lightBtn));
        if (mode === 'warm') {
          scene.background.setHex(0x132920);
          hemi.intensity = 0.75;
          spot.color.setHex(0xffe7ba);
          spot.intensity = 2.0;
        } else if (mode === 'night') {
          scene.background.setHex(0x0b100e);
          hemi.intensity = 0.3;
          spot.color.setHex(0xfed392);
          spot.intensity = 1.4;
        } else {
          scene.background.setHex(0x24312b);
          hemi.intensity = 1.1;
          spot.color.setHex(0xffffff);
          spot.intensity = 2.2;
        }
        return;
      }

      const actBtn = ev.target.closest?.('[data-v3d]');
      if (!actBtn) return;
      const act = actBtn.dataset.v3d;
      if (act === 'rotate') {
        controls.autoRotate = !controls.autoRotate;
        actBtn.classList.toggle('is-active', controls.autoRotate);
      } else if (act === 'zoom-in') {
        camera.position.multiplyScalar(0.85);
      } else if (act === 'zoom-out') {
        camera.position.multiplyScalar(1.15);
      } else if (act === 'reset') {
        camera.position.set(2.3, 1.85, 3.0);
        controls.target.set(0, 0.72, 0);
      }
      controls.update();
    };
    container.addEventListener('click', onViewportClick);

    if (typeof opts.onReady === 'function') {
      opts.onReady({
        setFinish(accentHex, secondaryHex) {
          mountModel(accentHex, secondaryHex || '#f4eee4');
        },
      });
    }

    function resize() {
      if (disposed) return;
      const w = Math.max(1, canvas.clientWidth);
      const h = Math.max(1, canvas.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      webgl.setSize(w, h, false);
    }
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    const clock = new THREE.Clock();
    let rafId = 0;

    function animate() {
      if (disposed) return;
      rafId = requestAnimationFrame(animate);
      controls.update();
      animateChampagneDust(dust, clock.elapsedTime);
      webgl.render(scene, camera);
    }
    animate();

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      container.removeEventListener('click', onViewportClick);
      ro.disconnect();
      disposeProductEnv();
      controls.dispose();
      webgl.dispose();
    };
  }

  window.mountStudio = mountStudio;
  window.mountHomeStage = mountHomeStage;
  window.mountProductViewer = mountProductViewer;
  window.clearStudioPageTheme = clearStudioPageTheme;
})();
