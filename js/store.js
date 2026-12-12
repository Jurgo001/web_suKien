'use strict';

/* ==========================================================================
   EVENTORA V3 — TẦNG DỮ LIỆU LAI (SQLITE + JSON SYNC / LOCALSTORAGE FALLBACK)
   Định dạng, tồn kho khả dụng, so sánh sản phẩm & nghiệp vụ thuê thiết bị
   ========================================================================== */

const DB = (() => {
  const STORAGE_KEY = 'eventora-v1';
  let storeData = null;
  let storageMode = 'local';

  try {
    storeData = JSON.parse(localStorage.getItem(STORAGE_KEY));
  } catch {
    storeData = null;
  }

  if (!storeData || !Array.isArray(storeData.products)) {
    storeData = structuredClone(window.EVENTORA_SEED);
  } else {
    // Bổ sung trường mật khẩu / điều kiện mã giảm giá cho dữ liệu cũ đã lưu trước đó
    (storeData.users || []).forEach((user) => {
      if (!user.password) {
        user.password = '123456';
      }
    });

    const seedCoupons = window.EVENTORA_SEED?.coupons || [];
    if (!Array.isArray(storeData.coupons)) {
      storeData.coupons = [];
    }
    for (const sc of seedCoupons) {
      if (!storeData.coupons.some((c) => c.id === sc.id)) {
        storeData.coupons.push(structuredClone(sc));
      }
    }
    storeData.coupons.forEach((item) => {
      const seedMatch = seedCoupons.find((s) => s.id === item.id);
      if (item.minOrder === undefined) {
        item.minOrder = seedMatch?.minOrder ?? 0;
      }
      if (!item.expires) {
        item.expires = seedMatch?.expires ?? '2028-12-31';
      }
    });
  }

  const save = () => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(storeData));
      return true;
    } catch (error) {
      alert('Không thể lưu dữ liệu cục bộ: ' + error.message);
      return false;
    }
  };

  save();

  async function fetchWithTimeout(url, options = {}, timeoutMs = 1500) {
    if (typeof fetch !== 'function') {
      throw new Error('Fetch API không khả dụng');
    }
    const controller =
      typeof AbortController === 'function' ? new AbortController() : null;
    const timer = controller
      ? setTimeout(() => controller.abort(), timeoutMs)
      : null;

    try {
      return await fetch(url, {
        ...options,
        signal: controller ? controller.signal : undefined,
      });
    } finally {
      if (timer) {
        clearTimeout(timer);
      }
    }
  }

  async function postJson(endpoint, payload, timeoutMs = 4000) {
    const res = await fetchWithTimeout(
      endpoint,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      },
      timeoutMs
    );
    let body = {};
    try {
      body = await res.json();
    } catch {
      body = {};
    }
    if (!res.ok || body.ok === false) {
      const err = new Error(body.error || `Lỗi máy chủ (${res.status}).`);
      err.status = res.status;
      err.field = body.field || '';
      throw err;
    }
    return body;
  }

  async function bootstrapFromServer(timeoutMs = 1500) {
    const protocol =
      typeof location !== 'undefined' ? String(location.protocol || '') : '';
    if (typeof fetch !== 'function' || protocol === 'file:') {
      storageMode = 'local';
      return { online: false, mode: storageMode };
    }

    try {
      const res = await fetchWithTimeout(
        '/api/bootstrap',
        { headers: { Accept: 'application/json' } },
        timeoutMs
      );
      if (!res.ok) {
        throw new Error('Server unavailable');
      }
      const payload = await res.json();
      if (!payload || payload.ok !== true || !Array.isArray(payload.products)) {
        throw new Error('Invalid bootstrap payload');
      }

      storeData.products = payload.products;
      if (Array.isArray(payload.categories) && payload.categories.length) {
        storeData.categories = payload.categories;
      }
      if (Array.isArray(payload.events) && payload.events.length) {
        storeData.events = payload.events;
      }
      if (Array.isArray(payload.packages) && payload.packages.length) {
        storeData.packages = payload.packages;
      }
      if (Array.isArray(payload.users) && payload.users.length) {
        storeData.users = payload.users;
      }
      if (Array.isArray(payload.orders) && payload.orders.length) {
        storeData.orders = payload.orders;
      }
      if (Array.isArray(payload.bookings) && payload.bookings.length) {
        storeData.bookings = payload.bookings;
      }

      storageMode = 'sqlite';
      save();
      return { online: true, mode: storageMode };
    } catch {
      // Fallback mượt mà: đọc các file JSON tĩnh nếu đang chạy static HTTP server,
      // hoặc giữ nguyên dữ liệu LocalStorage + EVENTORA_SEED nếu mở file:///
      storageMode = 'local';
      return { online: false, mode: storageMode };
    }
  }

  return {
    get: () => storeData,
    save,
    getStorageMode: () => storageMode,
    isServerOnline: () => storageMode === 'sqlite',
    getStorageLabel: () =>
      storageMode === 'sqlite'
        ? 'Lưu trữ: SQLite + JSON Sync'
        : 'Lưu trữ: LocalStorage (Offline)',
    bootstrapFromServer,
    api: {
      register: (payload) => postJson('/api/auth/register', payload),
      login: (payload) => postJson('/api/auth/login', payload),
      updateUser: (payload) => postJson('/api/users/update', payload),
      saveOrder: (payload) => postJson('/api/orders', payload),
      submitProductReview: (productId, payload) =>
        postJson(`/api/products/${encodeURIComponent(productId)}/reviews`, payload),
      adminMutate: (entity, action, payload) =>
        postJson('/api/admin/products', {
          entity,
          action,
          ...(action === 'delete' ? { id: payload } : { item: payload }),
        }),
    },
    reset() {
      storeData = structuredClone(window.EVENTORA_SEED);
      save();
    },
    replace(nextData) {
      for (const [key, seedValue] of Object.entries(window.EVENTORA_SEED)) {
        if (Array.isArray(seedValue) && !Array.isArray(nextData[key])) {
          throw Error('Dữ liệu nhập bị thiếu danh mục: ' + key);
        }
      }
      storeData = nextData;
      save();
    },
    uid(prefix = 'X') {
      return (
        prefix +
        Date.now().toString(36) +
        Math.random().toString(36).slice(2, 5)
      );
    },
  };
})();

/* --------------------------------------------------------------------------
   Tiện ích định dạng, truy vấn DOM & thời gian
   -------------------------------------------------------------------------- */

const money = (amount) =>
  new Intl.NumberFormat('vi-VN', {
    style: 'currency',
    currency: 'VND',
  }).format(Number(amount) || 0);

const esc = (value) =>
  String(value ?? '').replace(/[&<>"']/g, (char) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  })[char]);

const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => [...document.querySelectorAll(selector)];
const data = () => DB.get();

/**
 * Lấy ngày hiện tại theo định dạng YYYY-MM-DD (giờ địa phương)
 */
const today = () => {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

/**
 * Kiểm tra chuỗi ngày YYYY-MM-DD có tồn tại thực tế trên lịch hay không
 */
const isValidDate = (dateStr) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(dateStr || ''))) {
    return false;
  }
  const parsed = new Date(dateStr);
  return Number.isFinite(+parsed) && parsed.toISOString().slice(0, 10) === dateStr;
};

/**
 * Tính số ngày chênh lệch giữa hai mốc ngày hợp lệ (trả về 0 nếu không hợp lệ hoặc b <= a)
 */
const dayCount = (startStr, endStr) => {
  if (!isValidDate(startStr) || !isValidDate(endStr)) {
    return 0;
  }
  const start = new Date(startStr);
  const end = new Date(endStr);
  return Math.max(0, Math.round((end - start) / 86400000));
};

/**
 * Tính số ngày thuê thực tế: cho phép thuê trong ngày (end === start -> 1 ngày)
 * hoặc nhiều ngày (end > start -> dayCount ngày). Trả về 0 nếu end < start hoặc sai ngày.
 */
const rentDays = (startStr, endStr) => {
  if (!isValidDate(startStr) || !isValidDate(endStr)) {
    return 0;
  }
  if (endStr < startStr) {
    return 0;
  }
  return startStr === endStr ? 1 : dayCount(startStr, endStr);
};

/* --------------------------------------------------------------------------
   Tra cứu sản phẩm, sự kiện, tồn kho khả dụng & mã giảm giá
   -------------------------------------------------------------------------- */

const product = (id) =>
  data().products.find((item) => String(item.id) === String(id));
const eventBy = (id) =>
  data().events.find((item) => String(item.id) === String(id));

/* --------------------------------------------------------------------------
   Quản lý danh sách So sánh sản phẩm (đồng nhất String ID, tối đa 4 sản phẩm)
   -------------------------------------------------------------------------- */

const MAX_COMPARE = 4;

function getCompareIds() {
  const store = data();
  if (!Array.isArray(store.compare)) {
    store.compare = [];
  }
  const unique = [];
  for (const rawId of store.compare) {
    const sid = String(rawId);
    if (product(sid) && !unique.includes(sid)) {
      unique.push(sid);
    }
  }
  store.compare = unique.slice(0, MAX_COMPARE);
  return store.compare;
}

function addToCompare(rawId) {
  const sid = String(rawId || '').trim();
  const item = product(sid);
  if (!item) {
    return { ok: false, reason: 'Không tìm thấy sản phẩm để so sánh.' };
  }

  const list = getCompareIds();
  if (list.includes(sid)) {
    return {
      ok: false,
      already: true,
      reason: `"${item.name}" đã có trong danh sách so sánh.`,
    };
  }

  if (list.length >= MAX_COMPARE) {
    return {
      ok: false,
      limit: true,
      reason: `Chỉ có thể so sánh tối đa ${MAX_COMPARE} sản phẩm cùng lúc.`,
    };
  }

  list.push(sid);
  DB.save();
  return { ok: true, item, count: list.length };
}

function removeFromCompare(rawId) {
  const sid = String(rawId || '');
  const store = data();
  store.compare = getCompareIds().filter((id) => id !== sid);
  DB.save();
  return store.compare;
}

function clearCompare() {
  data().compare = [];
  DB.save();
}

const lineTotal = (line) =>
  (Number(line.price) || 0) * line.qty * (line.mode === 'rent' ? line.days : 1);

/**
 * Kiểm tra hai khoảng lịch thuê có giao nhau hay không
 */
function rangesOverlap(startA, endA, startB, endB) {
  if (!startA || !endA || !startB || !endB) {
    return false;
  }
  if (startA === endA && startB === endB) {
    return startA === startB;
  }
  if (startA === endA) {
    return startA >= startB && startA < endB;
  }
  if (startB === endB) {
    return startB >= startA && startB < endA;
  }
  return startA < endB && endA > startB;
}

/**
 * Tính tồn kho còn trống của sản phẩm theo khoảng ngày thuê
 */
function available(item, start, end, excludeOrderId) {
  if (!item) {
    return 0;
  }
  if (item.mode !== 'rent') {
    return Math.max(0, Number(item.stock) || 0);
  }

  let reserved = 0;
  for (const order of data().orders) {
    if (
      order.id === excludeOrderId ||
      ['Đã hủy', 'Hoàn thành'].includes(order.status)
    ) {
      continue;
    }
    for (const line of order.items || []) {
      if (
        line.productId === item.id &&
        rangesOverlap(start, end, line.start, line.end)
      ) {
        reserved += Number(line.qty) || 0;
      }
    }
  }

  return Math.max(0, (Number(item.stock) || 0) - reserved);
}

/* --------------------------------------------------------------------------
   Kho phần thưởng Mini Game "Lật Thiệp Mời Nhận Ưu Đãi" & Ví Ưu Đãi
   -------------------------------------------------------------------------- */

const MYSTERY_VOUCHERS = [
  {
    code: 'EVENTORA10',
    title: 'Giảm 10% đơn thuê',
    desc: 'Giảm 10% tổng đơn thuê thiết bị (tối đa 500.000đ).',
    type: 'percent_cap',
    percent: 10,
    maxDiscount: 500000,
    minOrder: 0,
    scope: 'rent',
    expires: '2028-12-31',
  },
  {
    code: 'LUXURY300K',
    title: 'Ưu đãi 300.000đ',
    desc: 'Giảm trực tiếp 300.000đ cho đơn từ 2.000.000đ.',
    type: 'fixed',
    amount: 300000,
    percent: 0,
    minOrder: 2000000,
    expires: '2028-12-31',
  },
  {
    code: 'FREESHIP',
    title: 'Miễn phí vận chuyển',
    desc: 'Miễn phí vận chuyển & lắp đặt tận nơi toàn quốc.',
    type: 'freeship',
    percent: 0,
    minOrder: 0,
    expires: '2028-12-31',
  },
  {
    code: 'STUDIOVIP',
    title: 'VIP Studio 15%',
    desc: 'Giảm 15% gói thiết kế sự kiện trọn gói & đơn hàng.',
    type: 'percent',
    percent: 15,
    minOrder: 0,
    expires: '2028-12-31',
  },
];

function ensureMysteryCoupons() {
  const store = data();
  if (!Array.isArray(store.coupons)) {
    store.coupons = [];
  }
  for (const mv of MYSTERY_VOUCHERS) {
    if (!store.coupons.some((c) => String(c.id).toUpperCase() === mv.code)) {
      store.coupons.push({
        id: mv.code,
        name: mv.code,
        percent: mv.percent || 0,
        amount: mv.amount || 0,
        maxDiscount: mv.maxDiscount || 0,
        type: mv.type,
        scope: mv.scope || 'all',
        minOrder: mv.minOrder || 0,
        expires: mv.expires,
        description: mv.desc,
      });
    }
  }
}

const FREE_SPIN_INTERVAL_MS = 7 * 24 * 60 * 60 * 1000; // 7 ngày (168 giờ)

function activeVoucherStorageKey() {
  const uid =
    typeof sessionStorage !== 'undefined'
      ? sessionStorage.getItem('eventora-user')
      : '';
  return uid ? `eventora-voucher-${uid}` : 'eventora-voucher-device';
}

function activeSpinStorageKey() {
  const uid =
    typeof sessionStorage !== 'undefined'
      ? sessionStorage.getItem('eventora-user')
      : '';
  return uid ? `eventora-spin-${uid}` : 'eventora-spin-device';
}

function getSpinState() {
  const store = data();
  const uid =
    typeof sessionStorage !== 'undefined'
      ? sessionStorage.getItem('eventora-user')
      : '';
  let state = null;
  if (uid) {
    const u = (store.users || []).find((x) => x.id === uid);
    if (u?.spinState && typeof u.spinState === 'object') {
      state = u.spinState;
    }
  }
  if (!state) {
    try {
      const raw = localStorage.getItem(activeSpinStorageKey());
      if (raw) state = JSON.parse(raw);
    } catch {
      // Bỏ qua nếu không đọc được localStorage
    }
  }
  if (!state || typeof state !== 'object') {
    state = { lastFreeSpinAt: 0, bonusSpins: 0, vouchers: [] };
  }
  return {
    lastFreeSpinAt: Number(state.lastFreeSpinAt) || 0,
    bonusSpins: Math.max(0, Number(state.bonusSpins) || 0),
    vouchers: Array.isArray(state.vouchers) ? state.vouchers : [],
  };
}

function formatSpinCountdown(ms) {
  if (ms <= 0) return 'Sẵn sàng';
  const totalHours = Math.ceil(ms / (60 * 60 * 1000));
  const days = Math.floor(totalHours / 24);
  const hours = totalHours % 24;
  if (days > 0) {
    return `${days} ngày ${hours} giờ`;
  }
  const mins = Math.max(1, Math.ceil((ms % (60 * 60 * 1000)) / (60 * 1000)));
  return hours > 0 ? `${hours} giờ ${mins} phút` : `${mins} phút`;
}

function getSpinStatus() {
  const st = getSpinState();
  const now = Date.now();
  const elapsed = st.lastFreeSpinAt ? now - st.lastFreeSpinAt : FREE_SPIN_INTERVAL_MS;
  const hasFreeSpin = !st.lastFreeSpinAt || elapsed >= FREE_SPIN_INTERVAL_MS;
  const freeSpins = hasFreeSpin ? 1 : 0;
  const bonusSpins = st.bonusSpins;
  const totalSpins = freeSpins + bonusSpins;
  const nextFreeInMs = hasFreeSpin ? 0 : Math.max(0, FREE_SPIN_INTERVAL_MS - elapsed);
  return {
    freeSpins,
    bonusSpins,
    totalSpins,
    hasFreeSpin,
    nextFreeInMs,
    countdownText: formatSpinCountdown(nextFreeInMs),
    vouchers: st.vouchers,
  };
}

async function saveSpinState(nextState, latestVoucher = undefined) {
  const store = data();
  const uid =
    typeof sessionStorage !== 'undefined'
      ? sessionStorage.getItem('eventora-user')
      : '';

  try {
    localStorage.setItem(activeSpinStorageKey(), JSON.stringify(nextState));
    if (latestVoucher !== undefined && latestVoucher) {
      localStorage.setItem(activeVoucherStorageKey(), JSON.stringify(latestVoucher));
    }
  } catch {
    // Bỏ qua lỗi quota
  }

  if (latestVoucher !== undefined) {
    store.wonVoucher = latestVoucher;
  }

  if (uid) {
    const u = (store.users || []).find((x) => x.id === uid);
    if (u) {
      u.spinState = nextState;
      if (latestVoucher !== undefined) {
        u.voucher = latestVoucher;
      }
      if (DB.isServerOnline()) {
        try {
          const payload = { id: u.id, email: u.email, spinState: nextState };
          if (latestVoucher !== undefined) payload.voucher = latestVoucher;
          await DB.api.updateUser(payload);
        } catch {
          // Vẫn giữ dữ liệu cục bộ nếu đồng bộ lỗi
        }
      }
    }
  }
  DB.save();
}

async function awardOrderBonusSpin(orderTotal) {
  if (Number(orderTotal) <= 500000) {
    return { awarded: false, status: getSpinStatus() };
  }
  const st = getSpinState();
  st.bonusSpins += 1;
  await saveSpinState(st);
  return { awarded: true, status: getSpinStatus() };
}

function normalizeUserVoucher(raw, fallbackIdx = 0) {
  if (!raw || typeof raw !== 'object' || !raw.code) return null;
  const code = String(raw.code).trim().toUpperCase();
  const receivedAt = raw.receivedAt || raw.claimedAt || today();
  const desc = raw.description || raw.desc || 'Ưu đãi độc quyền EVENTORA.';
  return {
    ...raw,
    id: raw.id || `VCH-${code}-${String(receivedAt).replace(/\D/g, '') || '0'}-${fallbackIdx}`,
    code,
    title: raw.title || `Ưu đãi ${code}`,
    description: desc,
    desc,
    source: raw.source || 'Mystery Card',
    receivedAt,
    claimedAt: receivedAt,
    status: raw.status === 'used' ? 'used' : 'available',
    usedAt: raw.usedAt || '',
    usedOrderId: raw.usedOrderId || '',
  };
}

function getUserVouchers() {
  const store = data();
  const uid =
    typeof sessionStorage !== 'undefined'
      ? sessionStorage.getItem('eventora-user')
      : '';
  const st = getSpinState();
  const list = [];
  const seenIds = new Set();

  const pushItem = (raw, idx) => {
    const v = normalizeUserVoucher(raw, idx);
    if (!v) return;
    if (seenIds.has(v.id)) return;
    seenIds.add(v.id);
    list.push(v);
  };

  (st.vouchers || []).forEach((v, i) => pushItem(v, i));

  // Hợp nhất voucher cũ lưu dạng đơn lẻ (nếu chưa nằm trong mảng vouchers)
  let legacy = null;
  if (uid) {
    const u = (store.users || []).find((x) => x.id === uid);
    if (u?.voucher && u.voucher.code) legacy = u.voucher;
  }
  if (!legacy) {
    try {
      const raw = localStorage.getItem(activeVoucherStorageKey());
      if (raw) legacy = JSON.parse(raw);
    } catch {
      // Bỏ qua khi không đọc được localStorage
    }
  }
  if (!legacy && store.wonVoucher && store.wonVoucher.code) {
    legacy = store.wonVoucher;
  }
  if (legacy && legacy.code) {
    const legacyCode = String(legacy.code).trim().toUpperCase();
    const alreadyExists = list.some(
      (v) => (legacy.id && v.id === legacy.id) || v.code === legacyCode
    );
    if (!alreadyExists) {
      pushItem(legacy, list.length + 1);
    }
  }

  // Sắp xếp: Khả dụng lên trước (mới nhất trước), Đã sử dụng xuống dưới
  return list.sort((a, b) => {
    const aUsed = a.status === 'used' ? 1 : 0;
    const bUsed = b.status === 'used' ? 1 : 0;
    if (aUsed !== bUsed) return aUsed - bUsed;
    return String(b.receivedAt || '').localeCompare(String(a.receivedAt || ''));
  });
}

function getWonVoucher() {
  const all = getUserVouchers();
  if (!all.length) return null;
  return all.find((v) => v.status !== 'used') || all[0];
}

async function markVoucherUsed(code, orderId = '') {
  const clean = String(code || '').trim().toUpperCase();
  if (!clean) return false;
  const st = getSpinState();
  const normalized = getUserVouchers();
  const target = normalized.find((v) => v.code === clean && v.status !== 'used');
  if (!target) return false;

  target.status = 'used';
  target.usedAt = today();
  target.usedOrderId = String(orderId || '');
  st.vouchers = normalized.slice(0, 50);

  const nextAvailable = normalized.find((v) => v.status !== 'used') || target;
  await saveSpinState(st, nextAvailable);
  return true;
}

async function claimMysteryVoucher(cardIndex) {
  const status = getSpinStatus();
  if (status.totalSpins <= 0) {
    return {
      ok: false,
      noSpins: true,
      already: false,
      voucher: getWonVoucher(),
      status,
    };
  }

  ensureMysteryCoupons();
  const poolIndex = Math.floor(Math.random() * MYSTERY_VOUCHERS.length);
  const picked = MYSTERY_VOUCHERS[poolIndex];
  const nowDate = today();
  const voucher = normalizeUserVoucher({
    ...picked,
    id: `VCH-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`,
    description: picked.desc,
    source: 'Mystery Card',
    cardIndex: Number(cardIndex) || 0,
    receivedAt: nowDate,
    claimedAt: nowDate,
    status: 'available',
  });

  const st = getSpinState();
  // Ưu tiên trừ lượt thưởng đơn hàng (>500.000₫) trước; nếu không có thì trừ lượt miễn phí chu kỳ 7 ngày
  if (st.bonusSpins > 0) {
    st.bonusSpins -= 1;
  } else {
    st.lastFreeSpinAt = Date.now();
  }

  // Tích lũy danh sách voucher (KHÔNG ghi đè mất voucher cũ)
  const existingList = getUserVouchers();
  st.vouchers = [voucher, ...existingList].slice(0, 50);

  await saveSpinState(st, voucher);
  return { ok: true, already: false, voucher, status: getSpinStatus() };
}

/* --------------------------------------------------------------------------
   HỆ THỐNG ĐÁNH GIÁ SẢN PHẨM SAU THANH TOÁN (VERIFIED REVIEW & RATING)
   -------------------------------------------------------------------------- */
function getProductReviewCount(item) {
  if (!item) return 12;
  const rc = Number(item.reviewCount);
  if (Number.isFinite(rc) && rc > 0) return rc;
  const digits = String(item.id || '').replace(/\D/g, '');
  const seedNum = digits ? Number(digits) : 7;
  return 12 + ((seedNum * 5) % 17);
}

function getProductReviews(item) {
  if (!item) return [];
  const saved = Array.isArray(item.reviews) ? item.reviews : [];
  if (saved.length) return saved;
  return [
    {
      id: 'RV-SEED-1',
      author: 'Nguyễn Minh Anh',
      stars: 5,
      comment: `${item.name} được bàn giao đúng hẹn, hoàn thiện tinh tế và rất nổi bật dưới ánh sáng tiệc.`,
      date: '2026-09-18',
      verified: true,
    },
    {
      id: 'RV-SEED-2',
      author: 'Trần Quốc Bảo',
      stars: Math.max(4, Math.round(Number(item.rating || 4.8))),
      comment: 'Chất liệu chắc chắn, đội ngũ EVENTORA hỗ trợ lắp đặt nhanh gọn và chuyên nghiệp.',
      date: '2026-08-29',
      verified: true,
    },
  ];
}

function getOrderProductReview(orderId, productId) {
  const store = data();
  const map = store.orderReviews || {};
  const key = `${orderId}:${productId}`;
  if (map[key]) return map[key];
  const p = product(productId);
  const found = (p?.reviews || []).find((r) => String(r.orderId || '') === String(orderId));
  return found || null;
}

async function submitVerifiedProductReview({ orderId, productId, stars, comment, author }) {
  const cleanStars = Math.max(1, Math.min(5, Math.round(Number(stars) || 0)));
  const cleanComment = String(comment || '').trim();
  if (cleanStars < 1 || cleanStars > 5) {
    throw Error('Vui lòng chọn số sao từ 1 đến 5.');
  }
  if (cleanComment.length < 3) {
    throw Error('Vui lòng nhập nội dung nhận xét tối thiểu 3 ký tự.');
  }
  if (orderId && getOrderProductReview(orderId, productId)) {
    throw Error('Bạn đã đánh giá sản phẩm này trong đơn hàng rồi.');
  }

  const p = product(productId);
  if (!p) throw Error('Không tìm thấy sản phẩm.');

  const oldRating = Number(p.rating || 4.8);
  const oldReviewCount = getProductReviewCount(p);
  const newReviewCount = oldReviewCount + 1;
  const newRating = Number((((oldRating * oldReviewCount) + cleanStars) / newReviewCount).toFixed(1));

  const reviewObj = {
    id: DB.uid('RV'),
    orderId: String(orderId || ''),
    author: String(author || 'Khách hàng EVENTORA').trim(),
    stars: cleanStars,
    comment: cleanComment,
    date: today(),
    verified: true,
  };

  if (DB.isServerOnline()) {
    try {
      const res = await DB.api.submitProductReview(productId, reviewObj);
      if (res?.product) {
        p.rating = res.product.rating;
        p.reviewCount = res.product.reviewCount;
        p.reviews = res.product.reviews;
      } else {
        p.rating = newRating;
        p.reviewCount = newReviewCount;
        p.reviews = [reviewObj, ...(Array.isArray(p.reviews) ? p.reviews : [])];
      }
    } catch {
      p.rating = newRating;
      p.reviewCount = newReviewCount;
      p.reviews = [reviewObj, ...(Array.isArray(p.reviews) ? p.reviews : [])];
    }
  } else {
    p.rating = newRating;
    p.reviewCount = newReviewCount;
    p.reviews = [reviewObj, ...(Array.isArray(p.reviews) ? p.reviews : [])];
  }

  const store = data();
  store.orderReviews = store.orderReviews || {};
  if (orderId) {
    store.orderReviews[`${orderId}:${productId}`] = reviewObj;
  }
  DB.save();
  return { product: p, review: reviewObj };
}

/**
 * Kiểm tra mã giảm giá: bỏ khoảng trắng, không phân biệt hoa/thường,
 * kiểm tra tồn tại, hạn sử dụng và giá trị đơn hàng tối thiểu
 */
function validateCoupon(rawCode, subtotal = 0) {
  ensureMysteryCoupons();
  const normalized = String(rawCode || '').trim().toUpperCase();

  if (!normalized) {
    return { valid: false, reason: 'Vui lòng nhập mã giảm giá.' };
  }

  const found = data().coupons.find(
    (item) => String(item.id || item.name).trim().toUpperCase() === normalized
  );

  if (!found) {
    return { valid: false, reason: `Mã "${normalized}" không tồn tại.` };
  }

  if (found.expires && isValidDate(found.expires) && found.expires < today()) {
    return {
      valid: false,
      reason: `Mã ${found.id} đã hết hạn vào ngày ${found.expires}.`,
    };
  }

  const minOrder = Number(found.minOrder) || 0;
  if (minOrder > 0 && subtotal < minOrder) {
    return {
      valid: false,
      reason: `Mã ${found.id} yêu cầu đơn hàng tối thiểu ${money(minOrder)}.`,
    };
  }

  return { valid: true, coupon: found };
}

/**
 * Thêm sản phẩm vào giỏ hàng với ràng buộc số lượng nguyên dương,
 * ngày thuê hợp lệ và giới hạn tồn kho khả dụng
 */
function addCart(item, qty = 1, start = '', end = '') {
  const quantity = Number(qty);

  if (!item || !Number.isInteger(quantity) || quantity < 1) {
    throw Error('Số lượng phải là số nguyên lớn hơn hoặc bằng 1.');
  }

  const days = item.mode === 'rent' ? rentDays(start, end) : 1;

  if (item.mode === 'rent') {
    if (!isValidDate(start) || !isValidDate(end)) {
      throw Error('Vui lòng chọn ngày nhận và ngày trả thiết bị hợp lệ.');
    }
    if (start < today()) {
      throw Error('Ngày nhận thiết bị không được nhỏ hơn hôm nay.');
    }
    if (end < start || !days) {
      throw Error('Ngày trả thiết bị phải lớn hơn hoặc bằng ngày nhận.');
    }
  }

  const existing = data().cart.find(
    (line) =>
      line.productId === item.id && line.start === start && line.end === end
  );
  const maxStock = available(item, start, end);

  if (quantity + (existing?.qty || 0) > maxStock) {
    throw Error(
      `Vượt số lượng khả dụng (còn tối đa ${maxStock} sản phẩm cho lịch này).`
    );
  }

  if (existing) {
    existing.qty += quantity;
  } else {
    data().cart.push({
      id: DB.uid('L'),
      productId: item.id,
      qty: quantity,
      start,
      end,
      days,
      price: item.price,
      mode: item.mode,
      selected: true,
    });
  }

  DB.save();
}
