'use strict';

/* ==========================================================================
   EVENTORA V3 — ỨNG DỤNG GIAO DIỆN, ĐỊNH TUYẾN SPA & VALIDATION CHẶT CHẼ
   Cấu trúc:
     1. Trạng thái toàn cục & danh mục tuyến trang
     2. Bộ biểu tượng SVG & thành phần HTML/Bootstrap 5 dùng chung
     3. Điều khiển Bootstrap Modal, Offcanvas, Toast, Dark Mode & Progress Bar
     4. Bộ kiểm tra dữ liệu (Validation Engine) với .is-invalid / .invalid-feedback
     5. Tìm kiếm tiếng Việt không dấu & Bảng xem nhanh
     6. Các hàm render giao diện (Trang chủ, Cửa hàng, Bộ sưu tập, Thanh toán, Admin...)
     7. Bộ định tuyến SPA (View Transitions API + CSS fallback) & Studio loader
     8. Xử lý sự kiện tập trung (Click, Input, Change, Submit, Hashchange)
   ========================================================================== */

/* --------------------------------------------------------------------------
   1. TRẠNG THÁI TOÀN CỤC & CẤU HÌNH TUYẾN TRANG
   -------------------------------------------------------------------------- */

const app = $('#main');
const modal = $('#modal');

let toastTimer = null;
let heroTimer = null;
let authSlideTimer = null;
let progressTimer = null;
let studioCleanup = null;
let homeStageCleanup = null;
let homeScrollyCleanup = null;
let homeParallaxCleanup = null;
let productViewerCleanup = null;
let voucherGameCleanup = null;
let adminChartInstances = {};
let heroIndex = 0;
let reviewIndex = 0;
let homeMode = 'all';
let eventsFilter = 'all';
let coupon = '';
let sidebarExpanded = false;
let sidebarHovered = false;
let sidebarHoverTimer = null;
let pendingAuthRedirect = null;
let activeSidebarSubmenu = '';
let checkoutPaymentMode = 'vietqr';
let pendingVietQROrder = null;
let authTab = 'login';
let adminKey = 'dashboard';
let adminQuery = '';
let adminPage = 1;
let studioPromise = null;
let currentPrimaryRoute = '';

let shopState = {
  q: '',
  mode: 'all',
  category: '',
  max: '',
  sort: '',
  page: 1,
};

const SHOP_CATEGORY_GROUPS = {
  'Backdrop & Hoa': ['Backdrop', 'Hoa trang trí'],
  'Âm thanh & Ánh sáng': ['Âm thanh', 'Ánh sáng'],
  'Bàn ghế tiệc': ['Bàn ghế'],
  'Phụ kiện lễ hội': ['Halloween', 'Giáng sinh', 'Ngày Tết', 'Bong bóng'],
};

function resolveShopCategory(rawCat) {
  if (!rawCat || rawCat === 'all') return '';
  const sidebarIdMap = {
    C4: 'Backdrop & Hoa',
    C1: 'Âm thanh & Ánh sáng',
    C3: 'Bàn ghế tiệc',
    C11: 'Phụ kiện lễ hội',
  };
  if (sidebarIdMap[rawCat]) return sidebarIdMap[rawCat];
  const found = (data().categories || []).find((c) => c.id === rawCat || c.name === rawCat);
  return found ? found.name : rawCat;
}

const paths = {
  home: '',
  shop: 'Cửa hàng',
  events: 'Bộ sưu tập',
  services: 'Dịch vụ',
  studio: 'Studio 3D',
  packages: 'Gói sự kiện',
  about: 'Giới thiệu',
  contact: 'Liên hệ',
  blog: 'Blog',
  cart: 'Giỏ hàng',
  account: 'Tài khoản',
  admin: 'Quản trị',
  wishlist: 'Yêu thích',
  orders: 'Đơn hàng',
  booking: 'Đặt sự kiện',
  checkout: 'Thanh toán',
  product: 'Chi tiết sản phẩm',
  event: 'Chi tiết sự kiện',
  compare: 'So sánh',
  article: 'Bài viết',
  calendar: 'Lịch sự kiện',
};

const adminNames = {
  dashboard: 'Tổng quan',
  products: 'Sản phẩm',
  categories: 'Danh mục',
  rentals: 'Thiết bị thuê',
  services: 'Dịch vụ',
  events: 'Chủ đề',
  packages: 'Gói sự kiện',
  props: 'Vật dụng 3D',
  orders: 'Đơn hàng',
  bookings: 'Đặt sự kiện',
  users: 'Tài khoản',
  coupons: 'Mã giảm giá',
  blogs: 'Bài viết',
  reviews: 'Đánh giá',
  contacts: 'Liên hệ',
  designs: 'Thiết kế 3D',
};

const schema = {
  products: {
    name: 'text',
    category: 'category',
    mode: 'mode',
    price: 'number',
    oldPrice: 'number',
    stock: 'number',
    rating: 'number',
    icon: 'text',
    image: 'text',
    description: 'textarea',
    size: 'text',
    color: 'text',
  },
  categories: { name: 'text' },
  services: {
    name: 'text',
    price: 'number',
    description: 'textarea',
    image: 'text',
  },
  events: {
    name: 'text',
    title: 'text',
    description: 'textarea',
    wall: 'color',
    accent: 'color',
    secondary: 'color',
    icon: 'text',
    price: 'number',
    image: 'text',
    products: 'json',
  },
  packages: {
    name: 'text',
    tier: 'tier',
    price: 'number',
    guests: 'number',
    event: 'event',
    description: 'textarea',
  },
  props: {
    name: 'text',
    productId: 'product',
    kind: 'text',
    price: 'number',
  },
  orders: {
    name: 'text',
    date: 'date',
    status: 'status',
    total: 'number',
    items: 'json',
  },
  bookings: {
    name: 'text',
    event: 'event',
    date: 'date',
    guests: 'number',
    location: 'text',
    status: 'status',
    total: 'number',
  },
  users: {
    name: 'text',
    email: 'email',
    phone: 'text',
    address: 'text',
    role: 'role',
    avatar: 'text',
  },
  coupons: {
    name: 'text',
    percent: 'number',
    minOrder: 'number',
    expires: 'date',
  },
  blogs: {
    name: 'text',
    description: 'textarea',
    image: 'text',
  },
  reviews: {
    name: 'text',
    rating: 'number',
    description: 'textarea',
  },
  contacts: {
    name: 'text',
    email: 'email',
    phone: 'text',
    event: 'event',
    date: 'date',
    budget: 'number',
    guests: 'number',
    message: 'textarea',
    status: 'status',
  },
  designs: {
    name: 'text',
    theme: 'event',
    objects: 'json',
    wall: 'color',
    floor: 'color',
    light: 'color',
  },
};

const fieldNames = {
  name: 'Tên',
  category: 'Danh mục',
  mode: 'Hình thức',
  price: 'Giá (VNĐ)',
  oldPrice: 'Giá gốc',
  stock: 'Tồn kho',
  rating: 'Đánh giá',
  icon: 'Loại hình',
  image: 'Đường dẫn ảnh',
  description: 'Mô tả',
  size: 'Kích thước',
  color: 'Màu sắc',
  title: 'Tiêu đề',
  wall: 'Màu tường',
  accent: 'Màu chính',
  secondary: 'Màu phụ',
  products: 'Mã sản phẩm (JSON)',
  tier: 'Phân khúc',
  guests: 'Số khách',
  event: 'Chủ đề',
  productId: 'Sản phẩm',
  kind: 'Hình khối',
  date: 'Ngày',
  status: 'Trạng thái',
  total: 'Tổng tiền',
  items: 'Chi tiết (JSON)',
  location: 'Địa điểm',
  email: 'Email',
  role: 'Vai trò',
  address: 'Địa chỉ',
  percent: 'Giảm giá (%)',
  minOrder: 'Đơn tối thiểu (VNĐ)',
  expires: 'Hạn sử dụng',
  phone: 'Điện thoại',
  budget: 'Ngân sách',
  message: 'Yêu cầu',
  objects: 'Vật dụng (JSON)',
  theme: 'Chủ đề',
  floor: 'Màu sàn',
  light: 'Màu đèn',
};

const statusList = [
  'Bản nháp',
  'Chờ xác nhận',
  'Đã xác nhận',
  'Đang chuẩn bị',
  'Đang tổ chức',
  'Hoàn thành',
  'Đã hủy',
];

/* --------------------------------------------------------------------------
   2. BIỂU TƯỢNG SVG & THÀNH PHẦN GIAO DIỆN DÙNG CHUNG
   -------------------------------------------------------------------------- */

const glyph = (name, size = 20) => {
  const icons = {
    search:
      '<circle cx="10.7" cy="10.7" r="6.7"></circle><path d="m16 16 4.5 4.5"></path>',
    heart:
      '<path d="M20.8 8.6c0 4.1-8.8 9.6-8.8 9.6S3.2 12.7 3.2 8.6a4.6 4.6 0 0 1 8.8-1.9 4.6 4.6 0 0 1 8.8 1.9Z"></path>',
    heartFill:
      '<path fill="currentColor" d="M20.8 8.6c0 4.1-8.8 9.6-8.8 9.6S3.2 12.7 3.2 8.6a4.6 4.6 0 0 1 8.8-1.9 4.6 4.6 0 0 1 8.8 1.9Z"></path>',
    bag:
      '<path d="M5 7h14l1 14H4L5 7Z"></path><path d="M9 8V5a3 3 0 0 1 6 0v3"></path>',
    user:
      '<circle cx="12" cy="8" r="3.5"></circle><path d="M5 21v-2a7 7 0 0 1 14 0v2"></path>',
    menu: '<path d="M4 6h16M4 12h16M4 18h16"></path>',
    sun:
      '<circle cx="12" cy="12" r="4"></circle><path d="M12 2v2m0 16v2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4M2 12h2m16 0h2M4.9 19.1l1.4-1.4m11.4-11.4 1.4-1.4"></path>',
    moon: '<path d="M20.5 14.5A8.5 8.5 0 1 1 9.5 3.5a7 7 0 0 0 11 11Z"></path>',
    star:
      '<polygon fill="currentColor" stroke="none" points="12 2 15.1 8.3 22 9.3 17 14.1 18.2 21 12 17.7 5.8 21 7 14.1 2 9.3 8.9 8.3 12 2"></polygon>',
    arrowUpRight:
      '<path d="M7 17 17 7"></path><path d="M8 7h9v9"></path>',
    chevronLeft: '<path d="m15 18-6-6 6-6"></path>',
    chevronRight: '<path d="m9 18 6-6-6-6"></path>',
    trash:
      '<path d="M3 6h18"></path><path d="M8 6V4h8v2"></path><path d="M19 6l-1 14H6L5 6"></path>',
    cube:
      '<path d="M12 2.6 3.5 7.4v9.2L12 21.4l8.5-4.8V7.4L12 2.6Z"></path><path d="M3.5 7.4 12 12.2l8.5-4.8M12 12.2v9.2"></path>',
    compare:
      '<path d="M9 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h4"></path><path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4"></path><path d="M12 2v20"></path>',
    close: '<path d="M18 6 6 18M6 6l12 12"></path>',
    eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z"></path><circle cx="12" cy="12" r="3"></circle>',
    eyeOff: '<path d="M9.9 4.2A10.4 10.4 0 0 1 12 4c6.5 0 10 8 10 8a17.5 17.5 0 0 1-3.2 4.3"></path><path d="M6.6 6.6A17.7 17.7 0 0 0 2 12s3.5 8 10 8a9.8 9.8 0 0 0 5.4-1.6"></path><path d="m2 2 20 20"></path>',
    arrowLeft: '<path d="m12 19-7-7 7-7"></path><path d="M19 12H5"></path>',
    mail: '<rect x="3" y="5" width="18" height="14" rx="2"></rect><path d="m3 7 9 6 9-6"></path>',
    phone: '<rect x="6" y="2" width="12" height="20" rx="2"></rect><path d="M12 18h.01"></path>',
  };

  return `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[name] || ''}</svg>`;
};

const link = (route, text, cls = '') =>
  `<a class="${cls}" href="#${route}">${text}</a>`;

const btn = (text, action, cls = 'ev-btn') =>
  `<button type="button" class="${cls}" data-act="${esc(action)}">${text}</button>`;

const field = (label, name, type = 'text', value = '', extra = '', col = 'col-12 col-md-6') => `
  <div class="${col}">
    <label class="form-label" for="f-${esc(name)}">${label}</label>
    <input
      class="form-control"
      id="f-${esc(name)}"
      name="${esc(name)}"
      type="${type}"
      value="${esc(value)}"
      ${extra}
    >
    <div class="invalid-feedback" data-err-for="${esc(name)}"></div>
  </div>
`;

const select = (label, name, options, value = '', col = 'col-12 col-md-6') => `
  <div class="${col}">
    <label class="form-label" for="f-${esc(name)}">${label}</label>
    <select class="form-select" id="f-${esc(name)}" name="${esc(name)}">
      ${options
        .map((opt) => {
          const [v, text] = Array.isArray(opt) ? opt : [opt, opt];
          const selected = String(v) === String(value) ? 'selected' : '';
          return `<option value="${esc(v)}" ${selected}>${esc(text)}</option>`;
        })
        .join('')}
    </select>
    <div class="invalid-feedback" data-err-for="${esc(name)}"></div>
  </div>
`;

const area = (label, name, value = '', col = 'col-12') => `
  <div class="${col}">
    <label class="form-label" for="f-${esc(name)}">${label}</label>
    <textarea class="form-control" id="f-${esc(name)}" name="${esc(name)}" rows="3">${esc(value)}</textarea>
    <div class="invalid-feedback" data-err-for="${esc(name)}"></div>
  </div>
`;

const empty = (msg = 'Chưa có dữ liệu', route = 'shop', btnText = 'Khám phá cửa hàng') => `
  <div class="ev-empty">
    <h3 class="h5 mb-3">${esc(msg)}</h3>
    ${link(route, btnText, 'ev-btn ev-btn-outline')}
  </div>
`;

const sectionHead = (tag, title, desc = '', action = '') => `
  <div class="ev-section-head d-flex flex-column flex-md-row align-items-md-end justify-content-between gap-3">
    <div>
      <span class="ev-eyebrow">${tag}</span>
      <h2 class="mb-0">${title}</h2>
      ${desc ? `<p>${desc}</p>` : ''}
    </div>
    ${action ? `<div class="flex-shrink-0">${action}</div>` : ''}
  </div>
`;

const pageHead = (title, desc = '') => `
  <section class="ev-pagehead">
    <div class="container">
      <nav aria-label="Breadcrumb">
        <span class="ev-eyebrow mb-2">${link('home', 'EVENTORA')} / ${esc(title)}</span>
      </nav>
      <h1>${esc(title)}</h1>
      ${desc ? `<p>${esc(desc)}</p>` : ''}
    </div>
  </section>
`;

/* --------------------------------------------------------------------------
   3. ĐIỀU KHIỂN BOOTSTRAP 5 (TOAST, MODAL, OFFCANVAS, THEME, PROGRESS BAR)
   -------------------------------------------------------------------------- */

function toast(message, variant = 'info') {
  const toastEl = $('#toast');
  const toastBody = $('#toastBody');

  if (!toastEl) {
    return;
  }

  if (toastBody) {
    toastBody.textContent = message;
  } else {
    toastEl.textContent = message;
  }

  toastEl.classList.remove('ev-toast-info', 'ev-toast-success', 'ev-toast-warning', 'ev-toast-danger');
  toastEl.classList.add('ev-toast-' + variant);

  if (window.bootstrap?.Toast) {
    const instance = window.bootstrap.Toast.getOrCreateInstance(toastEl, {
      delay: 3200,
    });
    instance.show();
  } else {
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('show'), 3000);
  }
}

function openModal(html, title = 'EVENTORA', sizeClass = 'modal-lg') {
  const modalEl = $('#modal');
  const titleEl = $('#modalTitle');
  const bodyEl = $('#modalBody');

  if (!modalEl) {
    return;
  }

  const dialog = modalEl.querySelector?.('.modal-dialog');
  if (dialog) {
    dialog.className = `modal-dialog modal-dialog-centered modal-dialog-scrollable ${sizeClass}`;
  }

  if (titleEl) {
    titleEl.textContent = title;
  }
  if (bodyEl) {
    bodyEl.innerHTML = html;
  } else {
    modalEl.innerHTML = html;
  }

  if (window.bootstrap?.Modal) {
    window.bootstrap.Modal.getOrCreateInstance(modalEl).show();
  } else if (typeof modalEl.showModal === 'function') {
    modalEl.showModal();
  }
}

function closeModal() {
  if (productViewerCleanup) {
    productViewerCleanup();
    productViewerCleanup = null;
  }
  const modalEl = $('#modal');
  if (!modalEl) {
    return;
  }
  if (window.bootstrap?.Modal) {
    window.bootstrap.Modal.getInstance(modalEl)?.hide();
  } else if (modalEl.open && typeof modalEl.close === 'function') {
    modalEl.close();
  }
}

function syncNavbarScroll() {
  const headerEl = $('#header');
  if (!headerEl || !headerEl.classList) {
    return;
  }
  const scrolled = (window.scrollY || 0) > 40;
  if (scrolled) {
    headerEl.classList.add('navbar-scrolled');
  } else {
    headerEl.classList.remove('navbar-scrolled');
  }
}

function renderCompareBar() {
  const bar = $('#compareBar');
  const ids = getCompareIds();
  const items = ids.map(product).filter(Boolean);

  document.body?.classList?.toggle?.('has-compare-bar', items.length > 0);

  if (bar) {
    if (!items.length) {
      bar.classList.remove('is-visible');
      bar.setAttribute?.('aria-hidden', 'true');
      bar.innerHTML = '';
    } else {
      bar.classList.add('is-visible');
      bar.setAttribute?.('aria-hidden', 'false');
      bar.innerHTML = `
        <div class="d-flex flex-wrap align-items-center justify-content-between gap-3">
          <div class="d-flex flex-wrap align-items-center gap-2">
            <span class="small fw-semibold text-uppercase" style="color: #EBD3A5; letter-spacing: 0.08em;">
              So sánh (${items.length}/${MAX_COMPARE})
            </span>
            ${items
              .map(
                (p) => `
                  <div class="ev-compare-chip">
                    <img src="${esc(p.image)}" alt="${esc(p.name)}">
                    <span class="small text-truncate">${esc(p.name)}</span>
                    <button
                      type="button"
                      class="ev-compare-chip-remove"
                      data-act="uncompare:${esc(String(p.id))}"
                      aria-label="Xóa ${esc(p.name)} khỏi so sánh"
                    >×</button>
                  </div>
                `
              )
              .join('')}
          </div>

          <div class="d-flex align-items-center gap-2 ms-auto">
            <button type="button" class="ev-btn ev-btn-light ev-btn-sm" data-act="clear-compare">Xóa tất cả</button>
            <button type="button" class="ev-btn ev-btn-gold ev-btn-sm" data-act="open-compare">
              So sánh ngay (${items.length})
            </button>
          </div>
        </div>
      `;
    }
  }

  syncCompareButtons();
}

function syncCompareButtons() {
  const ids = getCompareIds();
  $$('[data-compare-btn]').forEach((btnEl) => {
    const id = String(btnEl.dataset.compareBtn || '');
    const active = ids.includes(id);
    if (active) {
      btnEl.classList.add('is-comparing');
      btnEl.setAttribute?.('aria-pressed', 'true');
      btnEl.textContent = 'Đã so sánh';
    } else {
      btnEl.classList.remove('is-comparing');
      btnEl.setAttribute?.('aria-pressed', 'false');
      btnEl.textContent = 'So sánh';
    }
  });
}

function renderCompareTableHTML(items) {
  if (!items.length) {
    return empty('Chưa có sản phẩm nào trong danh sách so sánh. Hãy chọn từ 1 đến 4 sản phẩm để đối chiếu.');
  }

  return `
    <div class="table-responsive">
      <table class="table table-bordered align-middle ev-compare-table mb-0">
        <tbody>
          <tr>
            <th>Sản phẩm</th>
            ${items
              .map(
                (p) => `
                  <td class="text-center">
                    <a href="#product/${esc(p.id)}" data-bs-dismiss="modal">
                      <img class="ev-compare-photo mx-auto" src="${esc(p.image)}" alt="${esc(p.name)}">
                      <div class="fw-semibold">${esc(p.name)}</div>
                    </a>
                    <span class="badge rounded-pill mt-1 ${p.mode === 'rent' ? 'ev-badge-rent' : 'ev-badge-buy'}">
                      ${p.mode === 'rent' ? 'Cho thuê' : 'Mua phụ kiện'}
                    </span>
                  </td>
                `
              )
              .join('')}
          </tr>
          <tr>
            <th>Đơn giá</th>
            ${items
              .map(
                (p) => `
                  <td class="text-center">
                    <span class="ev-price fs-5">${money(p.price)}</span>
                    ${p.mode === 'rent' ? '<span class="small ev-muted d-block">/ ngày</span>' : ''}
                    ${p.oldPrice ? `<span class="ev-old-price d-block">${money(p.oldPrice)}</span>` : ''}
                  </td>
                `
              )
              .join('')}
          </tr>
          <tr>
            <th>Danh mục</th>
            ${items.map((p) => `<td class="text-center">${esc(p.category)}</td>`).join('')}
          </tr>
          <tr>
            <th>Kích thước / Màu sắc</th>
            ${items
              .map(
                (p) =>
                  `<td class="text-center">${esc(p.size || 'Tiêu chuẩn')} · ${esc(p.color || 'Theo chủ đề')}</td>`
              )
              .join('')}
          </tr>
          <tr>
            <th>Tồn kho hiện tại</th>
            ${items
              .map(
                (p) =>
                  `<td class="text-center fw-semibold ${p.stock > 0 ? 'text-success' : 'text-danger'}">${p.stock > 0 ? `Còn ${p.stock} sản phẩm` : 'Tạm hết hàng'}</td>`
              )
              .join('')}
          </tr>
          <tr>
            <th>Đánh giá</th>
            ${items
              .map(
                (p) =>
                  `<td class="text-center"><span class="ev-stars">${glyph('star', 14)} ${Number(p.rating || 4.8).toFixed(1)} / 5.0</span></td>`
              )
              .join('')}
          </tr>
          <tr>
            <th>Mô tả ngắn</th>
            ${items.map((p) => `<td class="small ev-muted">${esc(p.description)}</td>`).join('')}
          </tr>
          <tr>
            <th>Thao tác</th>
            ${items
              .map(
                (p) => `
                  <td class="text-center">
                    <div class="d-grid gap-2">
                      <button type="button" class="ev-btn ev-btn-gold ev-btn-sm" data-act="compare-add-cart:${esc(String(p.id))}">
                        ${p.mode === 'rent' ? 'Chọn ngày thuê' : 'Thêm vào giỏ'}
                      </button>
                      <button type="button" class="ev-btn ev-btn-outline ev-btn-sm" data-act="uncompare:${esc(String(p.id))}">
                        Xóa khỏi so sánh
                      </button>
                    </div>
                  </td>
                `
              )
              .join('')}
          </tr>
        </tbody>
      </table>
    </div>
  `;
}

function openCompareModal() {
  const modalEl = $('#compareModal');
  const bodyEl = $('#compareModalBody');
  const items = getCompareIds().map(product).filter(Boolean);

  if (bodyEl) {
    bodyEl.innerHTML = renderCompareTableHTML(items);
  }

  if (modalEl && window.bootstrap?.Modal) {
    window.bootstrap.Modal.getOrCreateInstance(modalEl).show();
  }
}

function openProduct3DModal(item) {
  if (!item) return;
  if (productViewerCleanup) {
    productViewerCleanup();
    productViewerCleanup = null;
  }

  const sid = String(item.id);
  const isWished = data().wishlist.includes(item.id);
  const isComparing = getCompareIds().includes(sid);
  let viewerApi = null;

  openModal(
    `
      <div class="row g-4 align-items-stretch">
        <div class="col-12 col-lg-8">
          <div id="product-3d-host" class="h-100"></div>
        </div>
        <div class="col-12 col-lg-4 d-flex flex-column justify-content-between gap-3">
          <div class="d-flex flex-column gap-3">
            <div class="pb-3 border-bottom">
              <span class="ev-eyebrow mb-1">${esc(item.category)} · ${item.mode === 'rent' ? 'Cho thuê' : 'Mua đứt'}</span>
              <h3 class="h4 font-serif mb-0">${esc(item.name)}</h3>
            </div>

            <div class="d-flex align-items-baseline justify-content-between">
              <span class="ev-price fs-4">${money(item.price)}${item.mode === 'rent' ? ' <span class="small fw-normal ev-muted">/ ngày</span>' : ''}</span>
              <span class="small ev-muted">Còn ${item.stock} sản phẩm</span>
            </div>

            <div>
              <span class="d-block small fw-semibold mb-2">Chất liệu &amp; Sắc độ</span>
              <div class="d-flex flex-wrap gap-2" id="viewer-finish-pills">
                <button type="button" class="ev-btn ev-btn-sm" data-finish="#d4af37:#f4eee4">Vàng champagne</button>
                <button type="button" class="ev-btn ev-btn-outline ev-btn-sm" data-finish="#9e1b24:#ffd27d">Đỏ son lễ hội</button>
                <button type="button" class="ev-btn ev-btn-outline ev-btn-sm" data-finish="#1f4d3a:#e4e2de">Xanh rừng sâu</button>
              </div>
            </div>

            <div class="ev-spec-list">
              <div class="ev-spec-row">
                <span class="ev-muted">Kích thước</span>
                <span class="fw-medium">${esc(item.size || 'Tiêu chuẩn')}</span>
              </div>
              <div class="ev-spec-row">
                <span class="ev-muted">Màu sắc</span>
                <span class="fw-medium">${esc(item.color || 'Theo chủ đề')}</span>
              </div>
              <div class="ev-spec-row">
                <span class="ev-muted">Đánh giá</span>
                <span class="fw-medium">${Number(item.rating || 4.8).toFixed(1)} / 5.0</span>
              </div>
            </div>

            <p class="small ev-muted mb-0">
              Kéo trực tiếp bằng chuột hoặc chạm để xoay 360° và kiểm tra chi tiết sản phẩm trước khi đặt hàng.
            </p>
          </div>

          <div class="d-flex flex-wrap align-items-center gap-2 pt-3 border-top">
            <button type="button" class="ev-btn ev-btn-outline ev-btn-sm ${isComparing ? 'is-comparing' : ''}" data-act="compare:${esc(sid)}" data-compare-btn="${esc(sid)}">${isComparing ? 'Đã so sánh' : 'So sánh'}</button>
            <button type="button" class="ev-btn ev-btn-gold ev-btn-sm flex-grow-1" data-act="add:${esc(sid)}">
              ${item.mode === 'rent' ? 'Chọn ngày thuê' : 'Thêm vào giỏ'}
            </button>
            <button type="button" class="ev-icon-btn ${isWished ? 'is-active' : ''}" data-act="wish:${esc(sid)}" aria-label="Yêu thích ${esc(item.name)}" aria-pressed="${isWished}">
              ${glyph(isWished ? 'heartFill' : 'heart', 17)}
            </button>
          </div>
        </div>
      </div>
    `,
    `Xem 3D tương tác · ${item.name}`,
    'modal-xl'
  );

  syncCompareButtons();
  const mount = () => {
    const host = $('#product-3d-host');
    if (host && typeof window.mountProductViewer === 'function') {
      productViewerCleanup = window.mountProductViewer(host, item, {
        onReady(api) {
          viewerApi = api;
        },
      });
    }
    const pills = $('#viewer-finish-pills');
    if (pills) {
      pills.onclick = (ev) => {
        const btnEl = ev.target.closest?.('[data-finish]');
        if (!btnEl || !viewerApi) return;
        const [accentHex, secHex] = btnEl.dataset.finish.split(':');
        viewerApi.setFinish(accentHex, secHex);
        pills.querySelectorAll('[data-finish]').forEach((b) => {
          b.className =
            b === btnEl ? 'ev-btn ev-btn-sm' : 'ev-btn ev-btn-outline ev-btn-sm';
        });
      };
    }
  };
  setTimeout(mount, 160);
}

function syncMiniGameFab() {
  const giftFab = $('#gift-fab');
  if (!giftFab) return;

  // Kiểm tra trạng thái đăng nhập bền vững (state + sessionStorage + localStorage)
  let user = currentUser();
  if (!user) {
    try {
      const uid =
        sessionStorage.getItem('eventora-user') ||
        localStorage.getItem('eventora-user') ||
        '';
      if (uid) {
        user = (data().users || []).find((u) => u.id === uid) || null;
      }
    } catch {
      // Bỏ qua trên môi trường không hỗ trợ storage
    }
  }

  // Chưa đăng nhập -> ẩn hoàn toàn nút nổi Mini Game
  if (!user) {
    document.body?.classList?.remove('is-logged-in');
    giftFab.style.setProperty?.('display', 'none', 'important');
    if (!giftFab.style.setProperty) giftFab.style.display = 'none';
    giftFab.setAttribute?.('aria-hidden', 'true');
    return;
  }

  // Đã đăng nhập -> hiện nút nổi góc dưới phải & cập nhật số lượt rút
  document.body?.classList?.add('is-logged-in');
  giftFab.style.setProperty?.('display', 'inline-flex', 'important');
  if (!giftFab.style.setProperty) giftFab.style.display = 'inline-flex';
  giftFab.setAttribute?.('aria-hidden', 'false');

  const spinStatus =
    typeof getSpinStatus === 'function' ? getSpinStatus() : { totalSpins: 1 };
  const spins = Math.max(0, Number(spinStatus.totalSpins) || 0);
  const won = typeof getWonVoucher === 'function' ? getWonVoucher() : null;

  giftFab.classList.toggle('has-won', Boolean(won));
  giftFab.querySelector?.('.ev-gift-dot')?.remove?.();

  let badge = giftFab.querySelector?.('.ev-gift-count');
  if (!badge && typeof document.createElement === 'function') {
    badge = document.createElement('span');
    badge.className = 'ev-gift-count';
    giftFab.appendChild?.(badge);
  }
  if (badge) {
    badge.textContent = String(spins);
    badge.classList.toggle('is-zero', spins === 0);
    badge.setAttribute?.('aria-label', `${spins} lượt rút khả dụng`);
  }
}

const syncGiftFab = syncMiniGameFab;
if (typeof window !== 'undefined') {
  window.syncMiniGameFab = syncMiniGameFab;
}

function copyVoucherText(code) {
  if (navigator.clipboard?.writeText) {
    navigator.clipboard.writeText(code).catch(() => {});
  } else if (typeof document.execCommand === 'function') {
    const tmp = document.createElement('textarea');
    tmp.value = code;
    document.body.appendChild(tmp);
    tmp.select?.();
    try {
      document.execCommand('copy');
    } catch {
      // Bỏ qua nếu trình duyệt chặn
    }
    tmp.remove?.();
  }
  toast(`Đã sao chép mã ưu đãi ${code}!`, 'success');
}

function renderVoucherStatusStripHTML() {
  const spinStatus =
    typeof getSpinStatus === 'function'
      ? getSpinStatus()
      : { freeSpins: 1, bonusSpins: 0, totalSpins: 1, hasFreeSpin: true, countdownText: '7 ngày 0 giờ' };

  return `
    <div class="ev-vg-status-strip">
      <span class="ev-vg-spin-pill">
        ✦ <span>Lượt rút khả dụng: <strong>${spinStatus.totalSpins}</strong></span>
      </span>
      <span class="ev-vg-divider" aria-hidden="true"></span>
      <span>Miễn phí (7 ngày/lần): <strong class="text-white">${spinStatus.freeSpins}</strong></span>
      <span class="ev-vg-divider" aria-hidden="true"></span>
      <span>Thưởng đơn &gt; 500.000 ₫: <strong style="color: #E9C080;">+${spinStatus.bonusSpins}</strong></span>
      <span class="ev-vg-divider" aria-hidden="true"></span>
      <span style="color: #E9C080;">
        ${
          !spinStatus.hasFreeSpin
            ? `⏱ Lượt mới sau: ${esc(spinStatus.countdownText)}`
            : '✦ Sẵn sàng rút miễn phí'
        }
      </span>
    </div>
  `;
}

function renderVoucherWalletBarHTML() {
  const won = typeof getWonVoucher === 'function' ? getWonVoucher() : null;
  if (!won) {
    return `
      <footer class="ev-vg-vault-bar">
        <div>
          <div class="fw-semibold text-white mb-1">Kho Voucher cá nhân đang chờ mở</div>
          <div class="small" style="color: #C2C8C3;">Chạm vào 1 trong 3 tấm thiệp ở sân khấu 3D phía trên để nhận mã giảm giá độc quyền.</div>
        </div>
        <div class="d-flex flex-wrap align-items-center gap-2">
          <button type="button" class="ev-vg-btn-copy" data-bs-dismiss="modal">Quay lại cửa hàng</button>
        </div>
      </footer>
    `;
  }
  return `
    <footer class="ev-vg-vault-bar">
      <div>
        <div class="d-flex flex-wrap align-items-center gap-2 mb-1">
          <span class="fw-semibold text-white">Voucher mới nhất trong kho:</span>
          <span class="ev-vg-vault-code">${esc(won.code)}</span>
        </div>
        <div class="small" style="color: #C2C8C3;">${esc(won.desc)}</div>
      </div>
      <div class="d-flex flex-wrap align-items-center gap-2">
        <button type="button" class="ev-vg-btn-copy" data-act="copy-voucher:${esc(won.code)}">Sao chép mã</button>
        <button type="button" class="ev-vg-btn-apply" data-act="apply-voucher:${esc(won.code)}">
          <span>Áp dụng vào giỏ hàng ngay</span>
          <span aria-hidden="true">→</span>
        </button>
      </div>
    </footer>
  `;
}

function renderVoucherGameHTML() {
  const spinStatus =
    typeof getSpinStatus === 'function' ? getSpinStatus() : { totalSpins: 1 };
  const canSpin = spinStatus.totalSpins > 0;
  const won = typeof getWonVoucher === 'function' ? getWonVoucher() : null;
  const stageHint = !canSpin
    ? won
      ? `Đã mở: ${won.code}`
      : 'Hết lượt rút'
    : 'Sẵn sàng mở thiệp';

  return `
    <div class="ev-vg-shell">
      <header class="ev-vg-topbar">
        <div class="ev-vg-eyebrow-pill">
          <span aria-hidden="true">✦</span>
          <span>EVENTORA ATELIER · MYSTERY INVITATION</span>
        </div>
        <button type="button" class="ev-vg-close-btn" data-bs-dismiss="modal" aria-label="Đóng mini game">×</button>
      </header>

      <section class="ev-vg-hero">
        <h2 class="ev-vg-title">Lật thiệp mời nhận ưu đãi</h2>
        <p class="ev-vg-subtitle">
          Di chuyển chuột để cảm nhận ánh kim 3D và chạm vào 1 trong 3 tấm thiệp mời để mở Voucher độc quyền của bạn.
        </p>
        <div id="voucher-status-slot">${renderVoucherStatusStripHTML()}</div>
      </section>

      <section class="ev-vg-stage-box">
        <div id="voucher-3d-stage" class="ev-vg-stage-3d"></div>

        <div class="ev-vg-stage-hud">
          <span class="ev-vg-stage-pill">✦ Three.js WebGL · Chạm hoặc rê chuột lên thiệp</span>
          <span class="ev-vg-stage-pill is-gold" id="vg-stage-hint">${esc(stageHint)}</span>
        </div>

        <div class="ev-vg-stage-actions">
          <button type="button" class="ev-vg-quick-btn" data-act="vg-flip:0" ${!canSpin ? 'disabled' : ''}>Mở Thiệp I · Dạ Tiệc</button>
          <button type="button" class="ev-vg-quick-btn" data-act="vg-flip:1" ${!canSpin ? 'disabled' : ''}>Mở Thiệp II · Ánh Nến</button>
          <button type="button" class="ev-vg-quick-btn" data-act="vg-flip:2" ${!canSpin ? 'disabled' : ''}>Mở Thiệp III · Độc Bản</button>
        </div>
      </section>

      <div id="voucher-wallet-slot">${renderVoucherWalletBarHTML()}</div>
    </div>
  `;
}

function syncVoucherGameViews() {
  const statusSlot = $('#voucher-status-slot');
  if (statusSlot) statusSlot.innerHTML = renderVoucherStatusStripHTML();
  const walletSlot = $('#voucher-wallet-slot');
  if (walletSlot) walletSlot.innerHTML = renderVoucherWalletBarHTML();

  const spinStatus = typeof getSpinStatus === 'function' ? getSpinStatus() : { totalSpins: 0 };
  const won = typeof getWonVoucher === 'function' ? getWonVoucher() : null;
  const hintEl = $('#vg-stage-hint');
  if (hintEl) {
    hintEl.textContent = won
      ? `Đã mở: ${won.code}`
      : spinStatus.totalSpins > 0
      ? 'Sẵn sàng mở thiệp'
      : 'Hết lượt rút';
  }
  $$('.ev-vg-quick-btn').forEach((b) => {
    b.disabled = spinStatus.totalSpins <= 0;
  });
}

function disposeVoucherGame3D() {
  if (voucherGameCleanup) {
    voucherGameCleanup();
    voucherGameCleanup = null;
  }
}

function openVoucherGameModal() {
  disposeVoucherGame3D();
  const modalEl = $('#voucherGameModal');
  const bodyEl = $('#voucherGameModalBody');
  if (bodyEl) {
    bodyEl.innerHTML = renderVoucherGameHTML();
  }

  const mount3D = () => {
    disposeVoucherGame3D();
    const stageHost = $('#voucher-3d-stage');
    if (!stageHost || typeof window.mountVoucherGame3D !== 'function') return;

    const won = typeof getWonVoucher === 'function' ? getWonVoucher() : null;
    const spinStatus = typeof getSpinStatus === 'function' ? getSpinStatus() : { totalSpins: 1 };
    const initialFlippedIdx = spinStatus.totalSpins <= 0 && won ? Number(won.cardIndex ?? 0) : -1;

    voucherGameCleanup = window.mountVoucherGame3D(stageHost, {
      initialVoucher: won,
      initialFlippedIdx,
      async onPickCard(cardIdx) {
        const res = await claimMysteryVoucher(cardIdx);
        if (res.noSpins) {
          syncVoucherGameViews();
          syncMiniGameFab();
          toast(
            `Bạn đã hết lượt rút. Đặt đơn trên 500.000₫ để nhận thêm +1 lượt hoặc quay lại sau ${res.status?.countdownText || '7 ngày'}.`,
            'warning'
          );
          return res;
        }
        syncMiniGameFab();
        return res;
      },
      onRevealComplete(res) {
        syncVoucherGameViews();
        syncMiniGameFab();
        toast(
          `Chúc mừng! Bạn đã nhận mã ưu đãi ${res.voucher.code}. Còn ${res.status?.totalSpins ?? 0} lượt rút.`,
          'success'
        );
        if ((location.hash.slice(1) || 'home').split('/')[0] === 'account') {
          render(false);
        }
      },
    });
  };

  if (modalEl && window.bootstrap?.Modal) {
    const inst = window.bootstrap.Modal.getOrCreateInstance(modalEl);
    modalEl.addEventListener('shown.bs.modal', mount3D, { once: true });
    inst.show();
  } else {
    mount3D();
  }
}

function openOffcanvasById(id) {
  const el = $('#' + id);
  if (el && window.bootstrap?.Offcanvas) {
    document.body?.classList?.add('drawer-active');
    window.bootstrap.Offcanvas.getOrCreateInstance(el).show();
  }
}

function closeAllOffcanvas() {
  document.body?.classList?.remove('drawer-active');
  if (!window.bootstrap?.Offcanvas) {
    return;
  }
  ['mobileNavOffcanvas', 'sideOffcanvas'].forEach((id) => {
    const el = $('#' + id);
    if (el) {
      window.bootstrap.Offcanvas.getInstance(el)?.hide();
    }
  });
}

function syncThemeFab(isDark) {
  const fab = $('#theme-fab');
  if (!fab) return;
  const label = isDark ? 'Sáng' : 'Tối';
  fab.innerHTML = `${glyph(isDark ? 'sun' : 'moon', 18)}<span>${label}</span>`;
  fab.setAttribute?.(
    'aria-label',
    isDark ? 'Chuyển sang chế độ Sáng' : 'Chuyển sang chế độ Tối'
  );
}

function applyTheme(isDark) {
  if (isDark) {
    document.body.classList.add('dark');
  } else {
    document.body.classList.remove('dark');
  }
  document.documentElement?.setAttribute?.('data-bs-theme', isDark ? 'dark' : 'light');
  syncThemeFab(isDark);
  try {
    localStorage.setItem('eventora-dark', isDark ? '1' : '0');
  } catch {
    // Bỏ qua khi không có quyền ghi
  }
}

function triggerRouteProgress() {
  const bar = $('#route-progress');
  if (!bar || !bar.style) {
    return;
  }
  clearTimeout(progressTimer);
  bar.style.transition = 'none';
  bar.style.width = '0%';
  bar.classList.add('active');

  // Kích hoạt transition mượt
  void bar.offsetWidth;
  bar.style.transition = 'width 240ms cubic-bezier(0.22, 1, 0.36, 1), opacity 220ms ease';
  bar.style.width = '78%';

  progressTimer = setTimeout(() => {
    bar.style.width = '100%';
    setTimeout(() => {
      bar.classList.remove('active');
      bar.style.width = '0%';
    }, 220);
  }, 160);
}

function prefersReducedMotion() {
  return Boolean(
    typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

function animateElementEnter(el) {
  if (!el || prefersReducedMotion()) {
    return;
  }
  el.classList.remove('view-enter');
  void el.offsetWidth;
  el.classList.add('view-enter');
}

function runViewTransition(updateFn, animate = true, useCurtain = true) {
  if (animate) {
    triggerRouteProgress();
  }
  if (
    animate &&
    useCurtain &&
    !prefersReducedMotion() &&
    typeof window.triggerCurtainWipe === 'function'
  ) {
    window.triggerCurtainWipe(() => {
      updateFn();
      animateElementEnter(app);
    });
  } else if (
    animate &&
    !prefersReducedMotion() &&
    typeof document.startViewTransition === 'function'
  ) {
    document.startViewTransition(() => {
      updateFn();
    });
  } else {
    updateFn();
    if (animate) {
      animateElementEnter(app);
    }
  }
}

/* --------------------------------------------------------------------------
   4. BỘ KIỂM TRA DỮ LIỆU (VALIDATION ENGINE — BOOTSTRAP .is-invalid)
   -------------------------------------------------------------------------- */

const REGEX_VIET_NAME = /^[A-Za-zÀ-ỹ\s]{2,80}$/u;
const REGEX_VN_PHONE = /^(0|\+84)(3|5|7|8|9)[0-9]{8}$/;
const REGEX_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const cleanPhone = (value) => String(value || '').replace(/[\s.-]/g, '').trim();

function clearFieldError(input) {
  if (!input || !input.classList) {
    return;
  }
  input.classList.remove('is-invalid');
  const form = input.closest?.('form');
  const feedback = form?.querySelector?.(`[data-err-for="${input.name}"]`);
  if (feedback) {
    feedback.textContent = '';
  }
}

function clearFormErrors(form) {
  if (!form || typeof form.querySelectorAll !== 'function') {
    return;
  }
  form.querySelectorAll('.is-invalid').forEach((el) => el.classList.remove('is-invalid'));
  form.querySelectorAll('[data-err-for]').forEach((el) => {
    el.textContent = '';
  });
}

function setFieldError(form, fieldName, message) {
  const input = form?.elements?.[fieldName];
  if (input?.classList) {
    input.classList.add('is-invalid');
  }
  const feedback = form?.querySelector?.(`[data-err-for="${fieldName}"]`);
  if (feedback) {
    feedback.textContent = message;
  }
}

function applyErrors(form, errors) {
  clearFormErrors(form);
  const entries = Object.entries(errors);
  if (!entries.length) {
    return true;
  }

  for (const [name, msg] of entries) {
    setFieldError(form, name, msg);
  }

  const firstInvalid = form.querySelector?.('.is-invalid');
  if (firstInvalid) {
    firstInvalid.focus?.();
    firstInvalid.scrollIntoView?.({ behavior: 'smooth', block: 'center' });
  }
  toast(entries[0][1], 'danger');
  return false;
}

/**
 * Chặn spam click nút submit trong thời gian xử lý
 */
function guardSubmitSpam(form, submitter) {
  if (form.dataset.submitting === '1') {
    return false;
  }
  form.dataset.submitting = '1';
  const targetBtn = submitter || form.querySelector?.('button[type="submit"], button:not([type])');
  if (targetBtn) {
    targetBtn.disabled = true;
  }
  setTimeout(() => {
    delete form.dataset.submitting;
    if (targetBtn && targetBtn.isConnected) {
      targetBtn.disabled = false;
    }
  }, 450);
  return true;
}

function validateFullName(value) {
  const trimmed = String(value || '').trim().replace(/\s+/g, ' ');
  if (!trimmed) {
    return 'Vui lòng nhập họ và tên.';
  }
  if (trimmed.length < 2) {
    return 'Họ tên phải có tối thiểu 2 ký tự.';
  }
  if (!REGEX_VIET_NAME.test(trimmed)) {
    return 'Họ tên chỉ chứa chữ cái và khoảng trắng, không chứa số hoặc ký tự đặc biệt.';
  }
  return '';
}

function validatePhone(value) {
  const phone = cleanPhone(value);
  if (!phone) {
    return 'Vui lòng nhập số điện thoại.';
  }
  if (!REGEX_VN_PHONE.test(phone)) {
    return 'Số điện thoại Việt Nam không hợp lệ (VD: 0901234567 hoặc +84901234567).';
  }
  return '';
}

function validateEmail(value) {
  const email = String(value || '').trim();
  if (!email) {
    return 'Vui lòng nhập địa chỉ email.';
  }
  if (!REGEX_EMAIL.test(email)) {
    return 'Định dạng email không hợp lệ (VD: ten@domain.vn).';
  }
  return '';
}

function validateFutureDate(value, label = 'Ngày') {
  if (!value || !isValidDate(value)) {
    return `Vui lòng chọn ${label.toLowerCase()} hợp lệ.`;
  }
  if (value < today()) {
    return `${label} không được nằm trong quá khứ.`;
  }
  return '';
}

function currentTimeHHMM() {
  const now = new Date();
  return (
    String(now.getHours()).padStart(2, '0') +
    ':' +
    String(now.getMinutes()).padStart(2, '0')
  );
}

/* --------------------------------------------------------------------------
   5. TÌM KIẾM KHÔNG DẤU, HEADER, OFFCANVAS & FOOTER
   -------------------------------------------------------------------------- */

const normalizeSearch = (value) =>
  String(value || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd');

const matchesSearch = (source, query) =>
  normalizeSearch(query)
    .trim()
    .split(/\s+/)
    .every((word) => normalizeSearch(source).includes(word));

function navTool(iconName, label, action, count) {
  const badge =
    count !== undefined
      ? `<span class="badge rounded-pill ev-nav-badge">${count}</span>`
      : '';
  const extraClass = iconName === 'menu' ? 'd-lg-none' : '';
  return `
    <button
      class="ev-nav-action ${extraClass}"
      type="button"
      data-act="${action}"
      aria-label="${label}${count !== undefined ? ` (${count})` : ''}"
      title="${label}"
    >
      ${glyph(iconName, 18)}
      ${badge}
    </button>
  `;
}

function refreshHeader() {
  const route = (location.hash.slice(1) || 'home').split('/')[0];
  const wishCount = data().wishlist.filter(product).length;
  const cartCount = data().cart.reduce((sum, line) => sum + line.qty, 0);
  const user = currentUser();
  const navItems = ['home', 'services', 'shop', 'events', 'studio', 'contact'];

  const headerEl = $('#header');
  if (!headerEl) {
    return;
  }

  const accountControls = user
    ? `
        <button
          class="ev-nav-action"
          type="button"
          data-act="header-account"
          aria-label="Tài khoản ${esc(user.name)}"
          title="Tài khoản: ${esc(user.name)}"
        >
          ${
            user.avatar
              ? `<img class="ev-nav-avatar" src="${esc(user.avatar)}" alt="${esc(user.name)}">`
              : glyph('user', 18)
          }
        </button>
        <button
          class="ev-btn ev-btn-outline ev-btn-sm"
          type="button"
          data-act="logout"
          aria-label="Đăng xuất"
        >
          Đăng xuất
        </button>
      `
    : `
        <button
          class="ev-btn ev-btn-sm"
          type="button"
          data-act="header-account"
          aria-label="Đăng nhập"
        >
          Đăng nhập
        </button>
      `;

  headerEl.innerHTML = `
    <nav class="navbar navbar-expand-lg ev-navbar" aria-label="Điều hướng chính">
      <div class="container">
        <a class="navbar-brand ev-brand" href="#home">
          EVENTORA<span class="ev-brand-mark" aria-hidden="true">✦</span>
        </a>

        <div class="collapse navbar-collapse justify-content-center" id="desktopNav">
          <ul class="navbar-nav gap-lg-4 ev-nav-list">
            ${navItems
              .map(
                (key) => `
                  <li class="nav-item">
                    <a class="nav-link ${key === route ? 'active' : ''}" href="#${key}">
                      ${key === 'home' ? 'Trang chủ' : paths[key]}
                    </a>
                  </li>
                `
              )
              .join('')}
          </ul>
        </div>

        <div class="d-flex align-items-center gap-2 ev-nav-tools">
          ${navTool('search', 'Tìm kiếm', 'search')}
          ${navTool('heart', 'Yêu thích', 'header-wish', wishCount)}
          ${navTool('bag', 'Giỏ hàng', 'header-cart', cartCount)}
          ${accountControls}
          ${navTool('menu', 'Menu', 'menu')}
        </div>
      </div>
    </nav>
  `;
  refreshGlassSidebar();
}

function getSidebarSubmenuSpec(group) {
  const user = currentUser();
  if (group === 'shop') {
    return {
      eyebrow: 'CỬA HÀNG THIẾT BỊ',
      title: 'Danh mục nhanh',
      items: [
        { label: 'Tất cả thiết bị', act: 'sb-subgo:shop:all' },
        { label: 'Backdrop & Hoa', act: 'sb-subgo:shop:C4' },
        { label: 'Âm thanh & Ánh sáng', act: 'sb-subgo:shop:C1' },
        { label: 'Bàn ghế tiệc', act: 'sb-subgo:shop:C3' },
        { label: 'Phụ kiện lễ hội', act: 'sb-subgo:shop:C11' },
      ],
    };
  }
  if (group === 'events') {
    return {
      eyebrow: 'BỘ SƯU TẬP CHỦ ĐỀ',
      title: 'Không gian tiêu biểu',
      items: [
        { label: 'Tất cả 15 chủ đề', act: 'sb-subgo:events:all' },
        { label: 'Đám cưới & Tiệc tối', act: 'sb-subgo:events:wedding' },
        { label: 'Tết & Giáng sinh', act: 'sb-subgo:events:festival' },
        { label: 'Sinh nhật & Kỷ niệm', act: 'sb-subgo:events:birthday' },
        { label: 'Sự kiện Doanh nghiệp', act: 'sb-subgo:events:corporate' },
      ],
    };
  }
  if (group === 'account' && user) {
    const items = [
      { label: 'Hồ sơ & Lịch sử đơn', act: 'sb-subgo:account:profile' },
      { label: 'Đơn hàng của tôi', act: 'sb-subgo:account:orders' },
      { label: 'Ví ưu đãi & Mini Game', act: 'sb-subgo:account:vouchers' },
    ];
    if (user.role === 'admin') {
      items.push({ label: 'Quản trị Admin', act: 'sb-subgo:account:admin' });
    }
    items.push({ label: 'Đăng xuất', act: 'logout', danger: true });
    return {
      eyebrow: user.role === 'admin' ? 'QUẢN TRỊ VIÊN' : 'THÀNH VIÊN EVENTORA',
      title: user.name || 'Tài khoản',
      items,
    };
  }
  return null;
}

function closeSidebarSubmenu() {
  activeSidebarSubmenu = '';
  const pop = $('#ev-sb-submenu');
  if (pop) {
    pop.classList.remove('is-open');
    pop.setAttribute?.('aria-hidden', 'true');
  }
  $('#ev-glass-sidebar')
    ?.querySelectorAll?.('.is-sub-open')
    ?.forEach?.((el) => el.classList.remove('is-sub-open'));
}

function openSidebarSubmenu(group, triggerEl) {
  const pop = $('#ev-sb-submenu');
  const spec = getSidebarSubmenuSpec(group);
  if (!pop || !spec) {
    closeSidebarSubmenu();
    return;
  }

  if (activeSidebarSubmenu === group && pop.classList.contains('is-open')) {
    closeSidebarSubmenu();
    return;
  }

  activeSidebarSubmenu = group;
  $('#ev-glass-sidebar')
    ?.querySelectorAll?.('.is-sub-open')
    ?.forEach?.((el) => el.classList.remove('is-sub-open'));
  triggerEl?.classList?.add?.('is-sub-open');

  pop.innerHTML = `
    <div class="ev-sb-sub-head">
      <span class="ev-sb-sub-eyebrow">${esc(spec.eyebrow)}</span>
      <span class="ev-sb-sub-title">${esc(spec.title)}</span>
    </div>
    <div class="ev-sb-sub-list" id="ev-sb-sub-list">
      <div class="ev-sb-sub-pill" aria-hidden="true"></div>
      ${spec.items
        .map(
          (item, idx) => `
            <button
              type="button"
              class="ev-sb-sub-item ${item.danger ? 'is-danger' : ''}"
              data-act="${esc(item.act)}"
              style="--sb-stagger:${idx};"
              role="menuitem"
            >
              <span>${esc(item.label)}</span>
              <span aria-hidden="true" style="opacity:0.55;font-size:0.74rem;">›</span>
            </button>
          `
        )
        .join('')}
    </div>
  `;

  // Định vị nở bung từ đúng tọa độ tâm nút được bấm
  const sb = $('#ev-glass-sidebar');
  const sbRect = sb?.getBoundingClientRect?.() || { right: 80 };
  const btnRect = triggerEl?.getBoundingClientRect?.() || { top: 200, height: 40 };
  const vh = window.innerHeight || 800;
  const popH = Math.min(340, spec.items.length * 42 + 76);

  const btnCenterY = btnRect.top + btnRect.height / 2;
  let top = btnCenterY - popH / 2;
  top = Math.max(16, Math.min(vh - popH - 16, top));
  const originY = Math.max(16, Math.min(popH - 16, btnCenterY - top));

  pop.style.left = `${Math.round(sbRect.right + 12)}px`;
  pop.style.top = `${Math.round(top)}px`;
  pop.style.setProperty?.('--sb-origin-y', `${Math.round(originY)}px`);
  pop.setAttribute?.('aria-hidden', 'false');
  pop.classList.remove('is-open');
  void pop.offsetWidth;
  pop.classList.add('is-open');

  // Viên nang sáng trượt theo chuột bên trong menu con
  const subList = pop.querySelector?.('#ev-sb-sub-list');
  const subPill = subList?.querySelector?.('.ev-sb-sub-pill');
  if (subList && subPill) {
    subList.querySelectorAll?.('.ev-sb-sub-item')?.forEach?.((btn) => {
      btn.addEventListener?.('mouseenter', () => {
        subPill.style.transform = `translate3d(0, ${btn.offsetTop || 0}px, 0)`;
        subPill.style.height = `${btn.offsetHeight || 36}px`;
        subPill.classList.add('is-visible');
      });
    });
    subList.addEventListener?.('mouseleave', () => {
      subPill.classList.remove('is-visible');
    });
  }
}

function positionSidebarPill(listEl, targetItem) {
  if (!listEl) return;
  const pill = listEl.querySelector?.('.ev-sb-pill');
  if (!pill) return;
  if (!targetItem) {
    pill.classList.remove('is-visible');
    return;
  }
  const top = targetItem.offsetTop || 0;
  const h = targetItem.offsetHeight || 40;
  pill.style.transform = `translate3d(0, ${top}px, 0)`;
  pill.style.height = `${h}px`;
  pill.classList.add('is-visible');
}

function syncGlassSidebarState() {
  const sb = $('#ev-glass-sidebar');
  if (!sb) return;
  const isOpen = sidebarExpanded || sidebarHovered;
  sb.classList.toggle('is-expanded', isOpen);
  sb.classList.toggle('is-pinned', sidebarExpanded);
  const toggleBtn = sb.querySelector?.('.ev-sb-toggle');
  if (toggleBtn) {
    toggleBtn.textContent = sidebarExpanded ? '‹' : '›';
    toggleBtn.setAttribute?.(
      'aria-label',
      sidebarExpanded ? 'Bỏ ghim và thu gọn thanh điều hướng' : 'Ghim mở rộng thanh điều hướng'
    );
    toggleBtn.setAttribute?.(
      'title',
      sidebarExpanded ? 'Bỏ ghim thu gọn' : 'Ghim giữ trạng thái mở'
    );
    toggleBtn.setAttribute?.('aria-pressed', String(sidebarExpanded));
  }
}

function bindGlassSidebarHover() {
  const sb = $('#ev-glass-sidebar');
  const pop = $('#ev-sb-submenu');
  if (!sb || sb.dataset?.hoverBound === '1') return;
  if (sb.dataset) sb.dataset.hoverBound = '1';

  const isDesktopHover = () => (window.innerWidth || 1280) > 768;

  const openOnHover = () => {
    if (!isDesktopHover()) return;
    if (sidebarHoverTimer) {
      clearTimeout(sidebarHoverTimer);
      sidebarHoverTimer = null;
    }
    if (!sidebarHovered) {
      sidebarHovered = true;
      syncGlassSidebarState();
    }
  };

  const scheduleCollapse = () => {
    if (!isDesktopHover() || sidebarExpanded) return;
    if (sidebarHoverTimer) clearTimeout(sidebarHoverTimer);
    sidebarHoverTimer = setTimeout(() => {
      sidebarHoverTimer = null;
      if (sidebarExpanded) return;
      const hoveringSidebar = sb.matches?.(':hover');
      const hoveringSubmenu = pop?.classList?.contains?.('is-open') && pop.matches?.(':hover');
      if (!hoveringSidebar && !hoveringSubmenu) {
        sidebarHovered = false;
        syncGlassSidebarState();
      }
    }, 120);
  };

  sb.addEventListener?.('mouseenter', openOnHover);
  sb.addEventListener?.('mouseleave', scheduleCollapse);
  pop?.addEventListener?.('mouseenter', openOnHover);
  pop?.addEventListener?.('mouseleave', scheduleCollapse);
}

function refreshGlassSidebar() {
  const sb = $('#ev-glass-sidebar');
  if (!sb) return;

  bindGlassSidebarHover();

  const route = (location.hash.slice(1) || 'home').split('/')[0];
  const wishCount = data().wishlist.filter(product).length;
  const cartCount = data().cart.reduce((sum, line) => sum + line.qty, 0);
  const voucherCount =
    typeof getUserVouchers === 'function'
      ? getUserVouchers().filter((v) => v.status !== 'used').length
      : 0;
  const user = currentUser();
  const isDark = document.body?.classList?.contains?.('dark');

  sb.classList.toggle('is-expanded', sidebarExpanded || sidebarHovered);
  sb.classList.toggle('is-pinned', sidebarExpanded);

  const navIcon = (key) => {
    const map = {
      home: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10.5 12 3l9 7.5"></path><path d="M5 9.5V20h14V9.5"></path></svg>',
      services: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l2.6 5.4L20.5 9l-4.3 4.2 1 5.9L12 16.3 6.8 19.1l1-5.9L3.5 9l5.9-.6L12 3z"></path></svg>',
      shop: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z"></path><path d="M3 6h18"></path><path d="M16 10a4 4 0 0 1-8 0"></path></svg>',
      events: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7" rx="1.5"></rect><rect x="14" y="3" width="7" height="7" rx="1.5"></rect><rect x="14" y="14" width="7" height="7" rx="1.5"></rect><rect x="3" y="14" width="7" height="7" rx="1.5"></rect></svg>',
      studio: glyph('cube', 18),
      contact: glyph('mail', 18),
      admin: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M3 3v18h18"></path><path d="M7 14l4-4 3 3 5-6"></path></svg>',
    };
    return map[key] || glyph('cube', 18);
  };

  const mainRoutes = [
    ['home', 'Trang chủ'],
    ['services', 'Dịch vụ'],
    ['shop', 'Cửa hàng'],
    ['events', 'Bộ sưu tập'],
    ['studio', 'Studio 3D'],
    ['contact', 'Liên hệ'],
  ];

  sb.innerHTML = `
    <button
      type="button"
      class="ev-sb-toggle"
      data-act="toggle-sidebar"
      aria-label="${sidebarExpanded ? 'Thu gọn thanh điều hướng' : 'Mở rộng thanh điều hướng'}"
      title="${sidebarExpanded ? 'Thu gọn' : 'Mở rộng'}"
    >${sidebarExpanded ? '‹' : '›'}</button>

    <a href="#home" class="ev-sb-brand" data-act="sb-nav:home" aria-label="EVENTORA Trang chủ">
      <span class="ev-sb-logo-badge">E+</span>
      <span class="ev-sb-brand-text">
        <span class="ev-sb-brand-name">EVENTORA <span style="color:#C9A25D;">+</span></span>
        <span class="ev-sb-brand-sub">Luxury Event Studio</span>
      </span>
    </a>

    <button type="button" class="ev-sb-search-btn" data-act="search" aria-label="Tìm kiếm nhanh">
      <span class="ev-sb-icon">${glyph('search', 17)}</span>
      <span class="ev-sb-label">Tìm kiếm nhanh…</span>
      <span class="ev-sb-tooltip">Tìm kiếm nhanh</span>
    </button>

    <div class="ev-sb-scroll">
      <nav class="ev-sb-nav-list" id="ev-sb-nav-list" aria-label="Danh mục trang">
        <div class="ev-sb-pill" aria-hidden="true"></div>
        ${mainRoutes
          .map(([key, label]) => {
            const hasSub = key === 'shop' || key === 'events';
            if (hasSub) {
              return `
                <button
                  type="button"
                  class="ev-sb-item ${route === key ? 'is-active' : ''} ${activeSidebarSubmenu === key ? 'is-sub-open' : ''}"
                  data-act="sb-submenu:${key}"
                  data-sb-item="1"
                  aria-haspopup="true"
                  aria-expanded="${activeSidebarSubmenu === key}"
                >
                  <span class="ev-sb-icon">${navIcon(key)}</span>
                  <span class="ev-sb-label">${esc(label)}</span>
                  <span class="ev-sb-sub-caret" aria-hidden="true">›</span>
                  <span class="ev-sb-tooltip">${esc(label)}</span>
                </button>
              `;
            }
            return `
              <a
                href="#${key}"
                class="ev-sb-item ${route === key ? 'is-active' : ''}"
                data-act="sb-nav:${key}"
                data-sb-item="1"
              >
                <span class="ev-sb-icon">${navIcon(key)}</span>
                <span class="ev-sb-label">${esc(label)}</span>
                <span class="ev-sb-tooltip">${esc(label)}</span>
              </a>
            `;
          })
          .join('')}

        <div class="ev-sb-divider" aria-hidden="true"></div>
        <span class="ev-sb-section-label">Tiện ích nhanh</span>

        <button type="button" class="ev-sb-item" data-act="header-cart" data-sb-item="1">
          <span class="ev-sb-icon">
            ${glyph('bag', 18)}
            ${cartCount ? `<span class="ev-sb-badge">${cartCount}</span>` : ''}
          </span>
          <span class="ev-sb-label">Giỏ hàng (${cartCount})</span>
          <span class="ev-sb-tooltip">Giỏ hàng (${cartCount})</span>
        </button>

        <button type="button" class="ev-sb-item" data-act="header-wish" data-sb-item="1">
          <span class="ev-sb-icon">
            ${glyph('heart', 18)}
            ${wishCount ? `<span class="ev-sb-badge">${wishCount}</span>` : ''}
          </span>
          <span class="ev-sb-label">Yêu thích (${wishCount})</span>
          <span class="ev-sb-tooltip">Yêu thích (${wishCount})</span>
        </button>

        ${
          user
            ? `
              <button type="button" class="ev-sb-item" data-act="sb-subgo:account:vouchers" data-sb-item="1">
                <span class="ev-sb-icon">
                  <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="8" width="18" height="4" rx="1"></rect><path d="M12 8v13"></path><path d="M19 12v7a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-7"></path><path d="M7.5 8a2.5 2.5 0 0 1 0-5A4.8 8 0 0 1 12 8a4.8 8 0 0 1 4.5-5 2.5 2.5 0 0 1 0 5"></path></svg>
                  ${voucherCount ? `<span class="ev-sb-badge">${voucherCount}</span>` : ''}
                </span>
                <span class="ev-sb-label">Ví ưu đãi (${voucherCount})</span>
                <span class="ev-sb-tooltip">Ví ưu đãi (${voucherCount})</span>
              </button>
            `
            : ''
        }

        ${
          user && user.role === 'admin'
            ? `
              <a href="#admin" class="ev-sb-item ${route === 'admin' ? 'is-active' : ''}" data-sb-item="1">
                <span class="ev-sb-icon">${navIcon('admin')}</span>
                <span class="ev-sb-label">Quản trị Admin</span>
                <span class="ev-sb-tooltip">Quản trị Admin</span>
              </a>
            `
            : ''
        }
      </nav>
    </div>

    <div class="ev-sb-divider" aria-hidden="true"></div>

    <div class="ev-sb-footer">
      <button type="button" class="ev-sb-item" data-act="dark" aria-label="Chuyển chế độ Sáng / Tối">
        <span class="ev-sb-icon">${isDark ? glyph('sun', 17) : glyph('moon', 17)}</span>
        <span class="ev-sb-label">${isDark ? 'Chế độ Sáng' : 'Chế độ Tối'}</span>
        <span class="ev-sb-tooltip">${isDark ? 'Chuyển Chế độ Sáng' : 'Chuyển Chế độ Tối'}</span>
      </button>

      <button
        type="button"
        class="ev-sb-account-btn ${activeSidebarSubmenu === 'account' ? 'is-sub-open' : ''}"
        data-act="${user ? 'sb-submenu:account' : 'header-account'}"
        ${user ? 'aria-haspopup="true"' : ''}
      >
        <span class="ev-sb-avatar">
          ${user ? esc(String(user.name || 'U').trim().charAt(0).toUpperCase()) : glyph('user', 16)}
          ${user ? '<span class="ev-sb-online-dot" aria-hidden="true"></span>' : ''}
        </span>
        <span class="ev-sb-label">
          <strong class="d-block" style="font-size:0.82rem;line-height:1.2;">${user ? esc(user.name) : 'Đăng nhập'}</strong>
          <small style="font-size:0.68rem;color:rgba(233,192,128,0.82);">${user ? (user.role === 'admin' ? 'Quản trị viên' : 'Thành viên') : 'Tài khoản &amp; Ví ưu đãi'}</small>
        </span>
        ${user ? '<span class="ev-sb-sub-caret" aria-hidden="true">›</span>' : ''}
        <span class="ev-sb-tooltip">${user ? esc(user.name) : 'Đăng nhập / Đăng ký'}</span>
      </button>
    </div>
  `;

  // Hiệu ứng Sliding Glass Hover Pill trượt mượt theo vị trí chuột
  const listEl = sb.querySelector?.('#ev-sb-nav-list');
  if (listEl) {
    const activeItem = listEl.querySelector?.('.ev-sb-item.is-active');
    positionSidebarPill(listEl, activeItem);

    listEl.querySelectorAll?.('[data-sb-item]')?.forEach?.((item) => {
      item.addEventListener?.('mouseenter', () => positionSidebarPill(listEl, item));
    });
    listEl.addEventListener?.('mouseleave', () => {
      const curActive = listEl.querySelector?.('.ev-sb-item.is-active');
      positionSidebarPill(listEl, curActive);
    });
  }
}

function openMobileNav() {
  const route = (location.hash.slice(1) || 'home').split('/')[0];
  const body = $('#mobileNavBody');
  const user = currentUser();
  const mainLinks = [
    ['home', 'Trang chủ'],
    ['services', 'Dịch vụ sự kiện'],
    ['shop', 'Cửa hàng mua & thuê', 'shop'],
    ['events', 'Bộ sưu tập chủ đề', 'events'],
    ['studio', 'Studio thiết kế 3D'],
    ['packages', 'Gói tổ chức'],
    ['about', 'Giới thiệu'],
    ['contact', 'Liên hệ tư vấn'],
    ...(user ? [['account', 'Tài khoản của tôi', 'account']] : []),
  ];

  if (body) {
    body.innerHTML = `
      <nav aria-label="Điều hướng di động">
        <ul class="nav flex-column gap-1">
          ${mainLinks
            .map(([key, label, accGroup]) => {
              if (accGroup) {
                const spec = getSidebarSubmenuSpec(accGroup);
                if (spec) {
                  return `
                    <li class="nav-item ev-mob-acc-item" data-mob-acc="${accGroup}">
                      <button type="button" class="ev-mob-acc-btn" data-act="mob-acc:${accGroup}">
                        <span>${esc(label)}</span>
                        <span class="ev-mob-acc-caret" aria-hidden="true">▾</span>
                      </button>
                      <div class="ev-mob-acc-panel">
                        <div class="ev-mob-acc-inner">
                          ${spec.items
                            .map(
                              (sub) =>
                                `<button type="button" class="ev-mob-acc-sub" data-act="${esc(sub.act)}">${esc(sub.label)}</button>`
                            )
                            .join('')}
                        </div>
                      </div>
                    </li>
                  `;
                }
              }
              return `
                <li class="nav-item">
                  <a
                    class="nav-link px-3 py-2 rounded-3 fw-semibold ${key === route ? 'bg-body-tertiary' : ''}"
                    href="#${key}"
                    data-act="sb-nav:${key}"
                  >
                    ${esc(label)}
                  </a>
                </li>
              `;
            })
            .join('')}
        </ul>
      </nav>
      <div class="pt-3 border-top d-grid gap-2">
        <button type="button" class="ev-btn ev-btn-outline ev-btn-sm" data-act="header-wish">Danh sách yêu thích</button>
        ${!user ? btn('Đăng nhập / Đăng ký', 'header-account', 'ev-btn ev-btn-gold ev-btn-sm') : btn('Đăng xuất', 'logout', 'ev-btn ev-btn-outline ev-btn-sm')}
        ${btn('Chuyển chế độ Sáng / Tối', 'dark', 'ev-btn ev-btn-outline ev-btn-sm')}
        ${btn('Tư vấn nhanh', 'chat', 'ev-btn ev-btn-gold ev-btn-sm')}
      </div>
    `;
  }

  openOffcanvasById('mobileNavOffcanvas');
}

function liveSearch(query = '') {
  const search = query.trim();
  const matchedProducts = data()
    .products.filter((p) =>
      matchesSearch(`${p.name} ${p.category} ${p.description}`, search)
    )
    .slice(0, 6);
  const matchedEvents = data()
    .events.filter((e) =>
      matchesSearch(`${e.name} ${e.title} ${e.description}`, search)
    )
    .slice(0, 3);
  const matchedServices = data()
    .services.filter((s) => matchesSearch(`${s.name} ${s.description}`, search))
    .slice(0, 3);

  const renderItem = (img, title, desc, route, productId = '') => `
    <div class="ev-quick-item">
      <a href="#${route}" data-act="close"><img src="${esc(img)}" alt=""></a>
      <a class="min-w-0" href="#${route}" data-act="close">
        <div class="fw-semibold text-truncate">${esc(title)}</div>
        <small class="ev-muted d-block text-truncate">${esc(desc)}</small>
      </a>
      <div class="d-flex align-items-center gap-1">
        ${
          productId
            ? `<button type="button" class="ev-btn ev-btn-outline ev-btn-sm ${getCompareIds().includes(String(productId)) ? 'is-comparing' : ''}" data-act="compare:${esc(String(productId))}" data-compare-btn="${esc(String(productId))}">${getCompareIds().includes(String(productId)) ? 'Đã so sánh' : 'So sánh'}</button>`
            : `<a class="ev-muted" href="#${route}" data-act="close">${glyph('arrowUpRight', 16)}</a>`
        }
      </div>
    </div>
  `;

  if (!matchedProducts.length && !matchedEvents.length && !matchedServices.length) {
    return '<p class="text-center ev-muted py-5 mb-0">Không tìm thấy kết quả phù hợp. Hãy thử từ khóa khác.</p>';
  }

  return `
    ${
      matchedProducts.length
        ? `<h3 class="ev-eyebrow mt-3 mb-2">${search ? 'Sản phẩm' : 'Sản phẩm gợi ý'}</h3>` +
          matchedProducts
            .map((p) =>
              renderItem(
                p.image,
                p.name,
                money(p.price) + (p.mode === 'rent' ? ' / ngày' : ''),
                'product/' + p.id,
                p.id
              )
            )
            .join('')
        : ''
    }
    ${
      matchedEvents.length
        ? `<h3 class="ev-eyebrow mt-4 mb-2">Chủ đề sự kiện</h3>` +
          matchedEvents
            .map((e) => renderItem(e.image, e.title, e.name, 'event/' + e.id))
            .join('')
        : ''
    }
    ${
      matchedServices.length
        ? `<h3 class="ev-eyebrow mt-4 mb-2">Dịch vụ</h3>` +
          matchedServices
            .map((s) =>
              renderItem(s.image, s.name, 'Từ ' + money(s.price), 'services')
            )
            .join('')
        : ''
    }
  `;
}

function headerSearch() {
  openModal(
    `
      <form class="d-flex gap-2 mb-3" data-form="global-search" novalidate>
        <input
          id="header-query"
          name="q"
          type="search"
          class="form-control"
          placeholder="Tìm sản phẩm, đám cưới, Halloween, loa sân khấu..."
          aria-label="Từ khóa tìm kiếm"
          autocomplete="off"
        >
        <button class="ev-btn flex-shrink-0" type="submit">${glyph('search', 17)} Tìm</button>
      </form>
      <div id="live-results">${liveSearch()}</div>
    `,
    'Tìm kiếm nhanh EVENTORA',
    'modal-lg'
  );

  setTimeout(() => $('#header-query')?.focus?.(), 120);
}

function headerPanel(kind, openDrawer = true) {
  const isCart = kind === 'cart';
  const rows = isCart
    ? data().cart
    : data().wishlist.map(product).filter(Boolean);
  const total = data().cart.reduce((sum, line) => sum + lineTotal(line), 0);

  const labelEl = $('#sideOffcanvasLabel');
  const bodyEl = $('#sideOffcanvasBody');

  if (labelEl) {
    labelEl.innerHTML = `${isCart ? 'Giỏ hàng' : 'Danh sách yêu thích'} <span class="badge rounded-pill text-bg-secondary fs-6 align-middle">${rows.length}</span>`;
  }

  if (bodyEl) {
    bodyEl.innerHTML = `
      <div class="flex-grow-1 overflow-auto px-4">
        ${
          rows.length
            ? rows
                .map((row) => {
                  const p = isCart ? product(row.productId) : row;
                  const pid = p?.id || '';
                  return `
                    <div class="ev-quick-item">
                      <a href="#product/${esc(pid)}" data-bs-dismiss="offcanvas">
                        <img src="${esc(p?.image || 'assets/images/wedding.svg')}" alt="${esc(p?.name || '')}">
                      </a>
                      <div class="min-w-0">
                        <a class="fw-semibold d-block text-truncate" href="#product/${esc(pid)}" data-bs-dismiss="offcanvas">
                          ${esc(p?.name || 'Sản phẩm đã xóa')}
                        </a>
                        <small class="ev-muted d-block">
                          ${
                            isCart
                              ? money(lineTotal(row)) +
                                (row.mode === 'rent' ? ` · ${row.days} ngày` : '')
                              : money(p.price) + (p.mode === 'rent' ? ' / ngày' : '')
                          }
                        </small>
                        ${
                          isCart
                            ? `<div class="d-flex align-items-center gap-2 mt-2">
                                ${btn('−', 'mini-qty:' + row.id + ':-1', 'ev-btn ev-btn-outline ev-btn-sm px-2')}
                                <span class="fw-semibold">${row.qty}</span>
                                ${btn('+', 'mini-qty:' + row.id + ':1', 'ev-btn ev-btn-outline ev-btn-sm px-2')}
                              </div>`
                            : `<div class="mt-2">${btn('Xem sản phẩm', 'mini-product:' + pid, 'ev-btn ev-btn-outline ev-btn-sm')}</div>`
                        }
                      </div>
                      ${btn(
                        glyph('close', 16),
                        isCart ? 'mini-remove:' + row.id : 'mini-unwish:' + pid,
                        'ev-icon-btn'
                      )}
                    </div>
                  `;
                })
                .join('')
            : `<p class="text-center ev-muted py-5 mb-0">${
                isCart ? 'Giỏ hàng của bạn đang trống.' : 'Chưa có sản phẩm yêu thích nào.'
              }</p>`
        }
      </div>
      <div class="border-top p-4">
        ${
          isCart
            ? `<div class="ev-summary-line mb-3">
                 <span class="ev-muted">Tạm tính tất cả</span>
                 <strong class="fs-5">${money(total)}</strong>
               </div>`
            : ''
        }
        <a
          class="ev-btn ev-btn-gold w-100"
          href="#${rows.length ? kind : isCart ? 'shop' : 'home'}"
          data-act="drawer-go:${rows.length ? kind : isCart ? 'shop' : 'home'}"
        >
          ${
            rows.length
              ? isCart
                ? 'Xem giỏ hàng & thanh toán'
                : 'Xem toàn bộ yêu thích'
              : 'Khám phá cửa hàng'
          }
        </a>
      </div>
    `;
  }

  if (openDrawer) {
    openOffcanvasById('sideOffcanvas');
  }
}

function storageBadgeHTML(onLightSurface = false) {
  const isOnline = typeof DB.isServerOnline === 'function' && DB.isServerOnline();
  const label =
    typeof DB.getStorageLabel === 'function'
      ? DB.getStorageLabel()
      : 'Lưu trữ: LocalStorage (Offline)';
  return `<span class="ev-storage-badge ${isOnline ? 'is-online' : 'is-offline'} ${onLightSurface ? 'ev-storage-badge-surface' : ''}">${esc(label)}</span>`;
}

function footer() {
  const footerEl = $('#footer');
  if (!footerEl) {
    return;
  }

  footerEl.innerHTML = `
    <footer class="ev-footer">
      <div class="container">
        <div class="row g-4">
          <div class="col-12 col-md-6 col-lg-4">
            <a class="ev-brand text-white" href="#home">EVENTORA<span class="ev-brand-mark" aria-hidden="true">✦</span></a>
            <p class="mt-3 mb-0" style="max-width: 300px;">
              Kiến tạo không gian sự kiện tinh tế, kết hợp cửa hàng thiết bị chuyên nghiệp và Studio thiết kế 3D.
            </p>
          </div>

          <div class="col-6 col-md-3 col-lg-2">
            <h3>Khám phá</h3>
            ${['home', 'packages', 'events', 'studio', 'about', 'blog']
              .map((key) => link(key, key === 'home' ? 'Trang chủ' : paths[key]))
              .join('')}
          </div>

          <div class="col-6 col-md-3 col-lg-2">
            <h3>Hỗ trợ</h3>
            ${['shop', 'cart', 'orders', 'contact', 'admin']
              .map((key) => link(key, paths[key]))
              .join('')}
            <div class="d-flex flex-wrap gap-2 mt-3">
              ${btn('Tư vấn', 'chat', 'ev-btn ev-btn-light ev-btn-sm')}
            </div>
          </div>

          <div class="col-12 col-lg-4">
            <h3>Nhận cảm hứng mới</h3>
            <p class="mb-3">Cập nhật xu hướng trang trí và ưu đãi sự kiện theo mùa.</p>
            <form data-form="newsletter" novalidate>
              <div class="d-flex align-items-center gap-2">
                <input
                  aria-label="Email nhận tin"
                  name="email"
                  type="email"
                  class="form-control"
                  placeholder="Email của bạn"
                >
                <button class="ev-btn ev-btn-champagne flex-shrink-0" type="submit">Đăng ký</button>
              </div>
              <div class="invalid-feedback d-block mt-1" data-err-for="email"></div>
            </form>
            <p class="small mt-3 mb-0 ev-footer-contact-line">
              <a
                class="ev-contact-link ev-contact-link-footer"
                href="https://www.google.com/maps/search/?api=1&query=TP.+H%E1%BB%93+Ch%C3%AD+Minh"
                target="_blank"
                rel="noopener noreferrer"
                title="Xem chỉ đường trên Google Maps"
              >TP. Hồ Chí Minh</a>
              <span class="ev-contact-sep" aria-hidden="true">·</span>
              <span>Hotline: <a class="ev-contact-link ev-contact-link-footer" href="tel:0901234567">0901 234 567</a></span>
              <span class="ev-contact-sep" aria-hidden="true">·</span>
              <a class="ev-contact-link ev-contact-link-footer" href="mailto:hello@eventora.example">hello@eventora.example</a>
            </p>
          </div>
        </div>

        <div class="ev-footer-bottom d-flex flex-wrap justify-content-end align-items-center gap-2 mt-4 pt-3">
          <div class="d-flex flex-wrap align-items-center gap-3">
            <button type="button" class="ev-footer-replay-btn" data-act="replay-intro">Xem lại Intro</button>
          </div>
        </div>
      </div>
    </footer>
  `;
}

/* --------------------------------------------------------------------------
   6. THẺ HIỂN THỊ & CÁC TRANG GIAO DIỆN (BOOTSTRAP 5 GRID)
   -------------------------------------------------------------------------- */

function resolveProductAmbientTheme(item) {
  const hay = normalizeSearch(`${item?.category || ''} ${item?.name || ''}`);
  if (hay.includes('tet') || hay.includes('xuan')) return 'tet';
  if (hay.includes('giang sinh') || hay.includes('noel') || hay.includes('thong')) return 'christmas';
  if (hay.includes('halloween') || hay.includes('bi ngo')) return 'halloween';
  if (hay.includes('cuoi') || hay.includes('cong hoa') || hay.includes('hoa lua')) return 'wedding';
  if (hay.includes('sinh nhat') || hay.includes('bong bay') || hay.includes('banh')) return 'birthday';
  if (hay.includes('valentine') || hay.includes('trai tim')) return 'valentine';
  if (hay.includes('san vuon') || hay.includes('leu') || hay.includes('ngoai troi')) return 'garden';
  if (hay.includes('am thanh') || hay.includes('loa') || hay.includes('micro') || hay.includes('mixer')) return 'music';
  if (hay.includes('trung thu') || hay.includes('den long')) return 'moon';
  if (hay.includes('tot nghiep')) return 'graduation';
  if (hay.includes('hoi nghi') || hay.includes('doanh nghiep')) return 'corporate';
  if (hay.includes('vintage')) return 'vintage';
  if (hay.includes('sakura') || hay.includes('anh dao')) return 'sakura';
  if (hay.includes('boho')) return 'boho';
  if (hay.includes('cyber') || hay.includes('led')) return 'cyber';
  return 'gala';
}

window.getEventoraProductPreview = (pid) => {
  const item = product(pid);
  if (!item) return null;
  const themeKey = resolveProductAmbientTheme(item);
  const evMatch = eventBy(themeKey);
  return {
    id: String(item.id),
    name: item.name,
    category: item.category,
    rating: Number(item.rating || 4.8).toFixed(1),
    reviewCount: typeof getProductReviewCount === 'function' ? getProductReviewCount(item) : 12,
    description: item.description || '',
    size: item.size || 'Tiêu chuẩn',
    material: item.color || 'Cao cấp EVENTORA',
    stock: item.stock,
    priceFormatted: money(item.price),
    mode: item.mode,
    themeKey,
    themeLabel: evMatch ? evMatch.title : 'Gala Luxury',
  };
};

function card(item) {
  const sid = String(item.id);
  const isWished = data().wishlist.includes(item.id);
  const isComparing = getCompareIds().includes(sid);
  const ambientTheme = resolveProductAmbientTheme(item);
  const evMatch = eventBy(ambientTheme);
  const ambientLabel = evMatch ? evMatch.title : 'Gala Luxury';

  return `
    <div class="col">
      <article
        class="card ev-card h-100 d-flex flex-column"
        data-product-id="${esc(sid)}"
        data-ambient-theme="${esc(ambientTheme)}"
        data-ambient-label="${esc(ambientLabel)}"
      >
        <div class="ev-card-media ev-product-media" data-preview-product="${esc(sid)}">
          <a href="#product/${esc(sid)}" class="d-block w-100 h-100">
            <img loading="lazy" src="${esc(item.image)}" alt="${esc(item.name)}">
          </a>
          <span class="badge rounded-pill ev-card-float-tag ev-glass-badge">${esc(item.category)}</span>
          <button
            type="button"
            class="ev-icon-btn ev-card-float-wish ${isWished ? 'is-active' : ''}"
            data-act="wish:${esc(sid)}"
            aria-label="Yêu thích ${esc(item.name)}"
            aria-pressed="${isWished}"
          >
            ${glyph(isWished ? 'heartFill' : 'heart', 15)}
          </button>

          <!-- Floating Glass Dock gọn gàng (So sánh) -->
          <div class="ev-card-dock ev-card-dock--compact" role="group" aria-label="Thao tác nhanh">
            <button
              type="button"
              class="ev-dock-btn ${isComparing ? 'is-comparing' : ''}"
              data-act="compare:${esc(sid)}"
              data-compare-btn="${esc(sid)}"
              aria-pressed="${isComparing}"
              title="So sánh sản phẩm"
            >
              ${glyph('compare', 13)} <span>${isComparing ? 'Đã chọn so sánh' : 'So sánh'}</span>
            </button>
          </div>
        </div>

        <div class="card-body d-flex flex-column gap-2 p-3 flex-grow-1">
          <a href="#product/${esc(sid)}" class="text-decoration-none">
            <h3 class="ev-product-title font-serif fw-semibold mb-0">${esc(item.name)}</h3>
          </a>

          <div class="ev-stars">
            ${glyph('star', 13)}
            <span>${Number(item.rating || 4.8).toFixed(1)}</span>
            <span class="ev-muted fw-normal">(${typeof getProductReviewCount === 'function' ? getProductReviewCount(item) : 12} đánh giá) · Còn ${item.stock}</span>
          </div>

          <div class="d-flex align-items-baseline gap-2 mt-1 mb-2">
            <span class="ev-price fs-6">
              ${money(item.price)}${item.mode === 'rent' ? '<span class="small fw-normal ev-muted"> / ngày</span>' : ''}
            </span>
            ${item.oldPrice ? `<span class="ev-old-price">${money(item.oldPrice)}</span>` : ''}
          </div>

          <div class="mt-auto">
            ${btn(
              item.mode === 'rent' ? 'Chọn ngày thuê' : 'Thêm vào giỏ',
              'add:' + sid,
              'ev-btn w-100'
            )}
          </div>
        </div>
      </article>
    </div>
  `;
}

function resolveEventStyleGroup(ev) {
  const id = String((ev && ev.id) || '').toLowerCase();
  if (['wedding', 'valentine', 'vintage', 'boho', 'sakura'].includes(id)) return 'wedding';
  if (['garden', 'corporate', 'graduation'].includes(id)) return 'corporate';
  return 'festival';
}

function eventStyleGroupLabel(group) {
  if (group === 'wedding') return 'Tiệc cưới';
  if (group === 'corporate') return 'Doanh nghiệp & Ngoài trời';
  return 'Lễ hội & Mùa';
}

function lookbookEventCard(ev) {
  const group = resolveEventStyleGroup(ev);
  return `
    <div class="col" data-event-group="${esc(group)}">
      <article
        class="ev-lookbook-card h-100"
        data-ambient-theme="${esc(ev.id)}"
        data-ambient-label="${esc(ev.title)}"
      >
        <img class="ev-lookbook-media" loading="lazy" src="${esc(ev.image)}" alt="${esc(ev.name)}">
        <div class="ev-lookbook-scrim"></div>
        <span class="ev-lookbook-tag">${esc(eventStyleGroupLabel(group))}</span>
        <div class="ev-lookbook-body">
          <span class="ev-lookbook-eyebrow">${esc(ev.name)} · Từ ${money(ev.price)}</span>
          <h3 class="ev-lookbook-title">${esc(ev.title)}</h3>
          <p class="ev-lookbook-desc">${esc(ev.description)}</p>
          <div class="ev-lookbook-actions">
            ${link('studio/' + ev.id, 'Khám phá 3D ' + glyph('arrowUpRight', 14), 'ev-btn ev-btn-champagne ev-btn-sm')}
            ${link('event/' + ev.id, 'Chi tiết', 'ev-btn ev-btn-glass ev-btn-sm')}
          </div>
        </div>
      </article>
    </div>
  `;
}

function eventsCollectionPage(store) {
  const allEvents = Array.isArray(store.events) ? store.events : [];
  const filteredEvents =
    eventsFilter === 'all'
      ? allEvents
      : allEvents.filter((ev) => resolveEventStyleGroup(ev) === eventsFilter);

  const filterTabs = [
    ['all', `Tất cả (${allEvents.length})`],
    ['wedding', 'Tiệc cưới'],
    ['festival', 'Lễ hội & Mùa'],
    ['corporate', 'Doanh nghiệp & Ngoài trời'],
  ];

  const featuredReviews = [
    {
      initials: 'MN',
      name: 'Minh Ngọc',
      city: 'TP. Hồ Chí Minh',
      themeTag: 'Tiệc cưới Eternal Love',
      quote:
        '“Thiết kế trên Studio 3D trước rồi mới chốt lắp đặt giúp buổi tiệc cưới của tụi mình chuẩn xác đến từng vị trí chân nến và sắc hoa hồng phấn. Đội ngũ thi công cực kỳ đúng giờ.”',
      studioId: 'wedding',
    },
    {
      initials: 'QA',
      name: 'Quốc Anh',
      city: 'Hà Nội',
      themeTag: 'Hội nghị & Gala Doanh nghiệp',
      quote:
        '“Ánh sáng sân khấu và hệ thống âm thanh Line Array vượt xa kỳ vọng cho buổi Year End Party 350 khách của công ty. Báo giá minh bạch, không phát sinh chi phí.”',
      studioId: 'corporate',
    },
    {
      initials: 'TL',
      name: 'Thảo Linh',
      city: 'Đà Nẵng',
      themeTag: 'Giáng sinh Winter Wonderland',
      quote:
        '“Không gian Giáng sinh tại sảnh resort năm nay nhận được vô số lời khen từ khách lưu trú. Cây thông 4m và dải đèn pha lê lên hình buổi tối thực sự choáng ngợp.”',
      studioId: 'christmas',
    },
  ];

  return `
    <section class="ev-events-hero">
      <div class="container">
        <nav class="ev-events-breadcrumb" aria-label="Breadcrumb">
          <a href="#home">Trang chủ</a>
          <span aria-hidden="true">/</span>
          <span>Bộ sưu tập sự kiện</span>
        </nav>
        <div class="d-flex flex-column flex-lg-row align-items-lg-end justify-content-between gap-4">
          <div>
            <h1 class="ev-events-title">Bộ sưu tập sự kiện</h1>
            <p class="ev-events-subtitle">
              ${allEvents.length} ý tưởng không gian đa phong cách dạng thẻ dọc Lookbook — sẵn sàng tùy biến trực tiếp trên Studio 3D.
            </p>
          </div>
          <div class="ev-theme-filter-bar" role="tablist" aria-label="Lọc theo phong cách sự kiện">
            ${filterTabs
              .map(
                ([key, label]) => `
                  <button
                    type="button"
                    class="ev-theme-filter-btn ${eventsFilter === key ? 'is-active' : ''}"
                    data-act="events-filter:${esc(key)}"
                    aria-pressed="${eventsFilter === key}"
                  >${esc(label)}</button>
                `
              )
              .join('')}
          </div>
        </div>
      </div>
    </section>

    <section class="ev-content">
      <div class="container">
        <div class="row row-cols-1 row-cols-md-2 row-cols-lg-3 g-4">
          ${filteredEvents.map(lookbookEventCard).join('')}
        </div>
      </div>
    </section>

    <section class="ev-events-reviews">
      <div class="container">
        <div class="d-flex flex-column flex-md-row align-items-md-end justify-content-between gap-3 mb-4">
          <div>
            <span class="ev-eyebrow d-block mb-1">Đánh giá thực tế</span>
            <h2 class="ev-events-reviews-title">Khách hàng nói gì về không gian EVENTORA.</h2>
          </div>
          <div class="ev-rating-summary-pill">
            <span class="ev-star" aria-hidden="true">★</span>
            <span>4.9 / 5.0</span>
            <span class="ev-muted fw-normal">(128 sự kiện)</span>
          </div>
        </div>
        <div class="d-flex flex-column gap-3">
          ${featuredReviews
            .map(
              (rv) => `
                <article class="ev-review-row">
                  <div class="ev-review-author">
                    <div class="ev-review-avatar" aria-hidden="true">${esc(rv.initials)}</div>
                    <div>
                      <div class="ev-review-name">${esc(rv.name)}</div>
                      <div class="ev-review-city">${esc(rv.city)}</div>
                    </div>
                  </div>
                  <div class="ev-review-content">
                    <div class="ev-review-meta">
                      <span class="ev-review-stars" aria-label="5 trên 5 sao">★★★★★</span>
                      <span class="ev-review-theme-tag">${esc(rv.themeTag)}</span>
                    </div>
                    <p class="ev-review-quote">${esc(rv.quote)}</p>
                  </div>
                  <div class="ev-review-cta">
                    ${link('studio/' + rv.studioId, 'Xem mẫu 3D →', 'ev-btn ev-btn-outline ev-btn-sm')}
                  </div>
                </article>
              `
            )
            .join('')}
        </div>
      </div>
    </section>
  `;
}

function homeThemeCard(ev) {
  return `
    <article
      class="card ev-card h-100 d-flex flex-column"
      data-ambient-theme="${esc(ev.id)}"
      data-ambient-label="${esc(ev.title)}"
    >
      <div class="ev-card-media ev-product-media">
        <a href="#event/${esc(ev.id)}" class="d-block w-100 h-100">
          <img loading="lazy" src="${esc(ev.image)}" alt="${esc(ev.name)}">
        </a>
        <span class="badge rounded-pill ev-card-float-tag ev-glass-badge">${esc(ev.name)}</span>
      </div>

      <div class="card-body d-flex flex-column gap-2 p-3 flex-grow-1">
        <a href="#event/${esc(ev.id)}" class="text-decoration-none">
          <h3 class="ev-product-title font-serif fw-semibold mb-0">${esc(ev.title)}</h3>
        </a>

        <p class="small ev-muted mb-0" style="display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;">
          ${esc(ev.description)}
        </p>

        <div class="mt-auto pt-1">
          <div class="d-flex align-items-baseline gap-2 mb-2">
            <span class="small ev-muted">Từ</span>
            <span class="ev-price">${money(ev.price)}</span>
          </div>
          <div class="d-grid gap-2" style="grid-template-columns: 1fr auto;">
            ${link('studio/' + ev.id, 'Khám phá 3D ' + glyph('arrowUpRight', 14), 'ev-btn ev-btn-sm justify-content-center')}
            ${link('event/' + ev.id, 'Chi tiết', 'ev-btn ev-btn-outline ev-btn-sm')}
          </div>
        </div>
      </div>
    </article>
  `;
}

function eventCard(ev) {
  return `
    <div class="col">
      <article
        class="ev-event-tile h-100 d-flex flex-column"
        data-ambient-theme="${esc(ev.id)}"
        data-ambient-label="${esc(ev.title)}"
      >
        <img loading="lazy" src="${esc(ev.image)}" alt="${esc(ev.name)}">
        <div class="ev-event-inside">
          <span class="ev-eyebrow mb-1" style="color: #FED392;">
            ${esc(ev.name)} · Từ ${money(ev.price)}
          </span>
          <h3>${esc(ev.title)}</h3>
          <p>${esc(ev.description)}</p>
          <div class="d-flex flex-wrap gap-2">
            ${link('studio/' + ev.id, 'Khám phá 3D ' + glyph('arrowUpRight', 14), 'ev-btn ev-btn-champagne ev-btn-sm')}
            ${link('event/' + ev.id, 'Chi tiết', 'ev-btn ev-btn-light ev-btn-sm')}
          </div>
        </div>
      </article>
    </div>
  `;
}

function packageCard(pkg) {
  const isFeatured = String(pkg.tier || '').toLowerCase() === 'premium';
  const tierIdx = pkg.tier === 'Luxury' ? 2 : pkg.tier === 'Premium' ? 1 : 0;
  const tierLabel =
    pkg.tier === 'Premium'
      ? 'Được chọn nhiều nhất'
      : pkg.tier === 'Luxury'
      ? 'Độc bản'
      : 'Tiêu chuẩn';
  const ev = data().events.find((e) => e.id === pkg.event);
  const pkgImg =
    pkg.image ||
    (Array.isArray(ev?.gallery) && ev.gallery[tierIdx]) ||
    ev?.image ||
    'assets/images/wedding.svg';

  return `
    <div class="col">
      <article class="ev-package-card h-100 d-flex flex-column ${isFeatured ? 'is-featured' : ''}">
        <div class="ev-card-media rounded-4" style="aspect-ratio: 16 / 10;">
          <img loading="lazy" src="${esc(pkgImg)}" alt="${esc(pkg.name)}">
        </div>
        <header class="flex-grow-1">
          <span class="ev-eyebrow mb-1">${tierLabel}</span>
          <h3 class="h4 font-serif mb-2">${esc(pkg.name)}</h3>
          <p class="small ev-muted mb-0">${esc(pkg.description)} · Quy mô tối đa ${esc(pkg.guests)} khách.</p>
        </header>
        <div class="ev-package-price">${money(pkg.price)}</div>
        <footer class="mt-auto">
          ${link(
            'booking/' + pkg.event + '/' + pkg.id,
            'Đặt gói ' + esc(pkg.tier),
            isFeatured ? 'ev-btn ev-btn-champagne w-100' : 'ev-btn ev-btn-outline w-100'
          )}
        </footer>
      </article>
    </div>
  `;
}

function blogCard(post) {
  return `
    <div class="col">
      <article class="card ev-card h-100">
        <div class="ev-card-media" style="aspect-ratio: 16 / 10;">
          <a href="#article/${esc(post.id)}" class="d-block w-100 h-100">
            <img loading="lazy" src="${esc(post.image)}" alt="${esc(post.name)}">
          </a>
        </div>
        <div class="card-body d-flex flex-column p-4">
          <span class="ev-eyebrow mb-2">Event Journal</span>
          <h3 class="h5 mb-2">${esc(post.name)}</h3>
          <p class="ev-muted small flex-grow-1">${esc(post.description)}</p>
          ${link('article/' + post.id, 'Đọc bài viết ' + glyph('arrowUpRight', 14), 'ev-btn ev-btn-outline ev-btn-sm align-self-start')}
        </div>
      </article>
    </div>
  `;
}

function reviewCards(start) {
  return Array.from({ length: 3 }, (_, idx) => data().reviews[(start + idx) % data().reviews.length])
    .filter(Boolean)
    .map(
      (review) => `
        <div class="col">
          <div class="ev-panel h-100 d-flex flex-column">
            <div class="ev-stars mb-3">
              ${Array.from({ length: Math.max(1, Math.min(5, Math.round(review.rating || 5))) })
                .map(() => glyph('star', 14))
                .join('')}
            </div>
            <p class="flex-grow-1 mb-3">“${esc(review.description)}”</p>
            <div>
              <strong>${esc(review.name)}</strong>
              <div class="small ev-muted">Khách hàng trải nghiệm</div>
            </div>
          </div>
        </div>
      `
    )
    .join('');
}

function renderCoverflowCarousel(id, itemsHtml, extraStageClass = '', ariaLabel = 'Băng chuyền 3D', itemIds = []) {
  const slides = itemsHtml
    .map((inner, idx) => {
      const pidAttr = itemIds[idx] ? ` data-product-id="${esc(String(itemIds[idx]))}"` : '';
      return `<div class="ev-cf-slide" data-cf-index="${idx}"${pidAttr} ondragstart="return false">${inner}</div>`;
    })
    .join('');

  const dots = itemsHtml
    .map(
      (_, idx) =>
        `<button type="button" class="ev-cf-dot ${idx === 0 ? 'is-active' : ''}" data-cf-dot="${idx}" aria-label="Xem mục ${idx + 1}"></button>`
    )
    .join('');

  return `
    <div class="ev-coverflow-wrap" id="${esc(id)}" data-coverflow role="region" aria-label="${esc(ariaLabel)}">
      <div class="coverflow-stage ${extraStageClass}" ondragstart="return false">
        ${slides}
      </div>
      <button type="button" class="ev-cf-nav ev-cf-prev" data-cf-dir="-1" aria-label="Thẻ trước">‹</button>
      <button type="button" class="ev-cf-nav ev-cf-next" data-cf-dir="1" aria-label="Thẻ tiếp theo">›</button>
      <div class="ev-cf-dots" role="tablist" aria-label="Chọn thẻ hiển thị">${dots}</div>
    </div>
  `;
}

function unwrapCol(html) {
  return html.replace(/^\s*<div class="col">\s*/, '').replace(/\s*<\/div>\s*$/, '');
}

const homeProducts = () =>
  homeMode === 'all'
    ? ['P013', 'P001', 'P029', 'P010', 'P041', 'P045', 'P007', 'P025']
        .map(product)
        .filter(Boolean)
    : data()
        .products.filter((p) => p.mode === homeMode)
        .slice(0, 8);

const homeEvents = () =>
  ['wedding', 'christmas', 'halloween', 'tet', 'birthday', 'garden']
    .map(eventBy)
    .filter(Boolean);

function home() {
  const featured = eventBy('wedding') || data().events[0];
  const stats = [
    [data().events.length + '+', 'Chủ đề sáng tạo'],
    [data().products.length, 'Thiết bị & vật dụng'],
    [data().packages.length, 'Gói tổ chức trọn gói'],
    ['360°', 'Mô phỏng không gian 3D'],
  ];
  const quickCategories = [
    ['P013', 'Backdrop & Hoa'],
    ['P001', 'Âm thanh'],
    ['P006', 'Ánh sáng'],
    ['P010', 'Bàn ghế tiệc'],
    ['P041', 'Giáng sinh'],
    ['P045', 'Ngày Tết'],
  ];

  return `
    <!-- 3D Scrollytelling Camera Journey (Cartier / Watches & Wonders Inspired) -->
    <section id="home-scrollytelling" class="ev-scrolly-section" aria-label="Hành trình triển lãm không gian 3D EVENTORA">
      <div class="ev-scrolly-sticky">
        <canvas id="home-scrolly-canvas" class="ev-scrolly-canvas" aria-hidden="true"></canvas>
        <div class="ev-scrolly-scrim" aria-hidden="true"></div>

        <div class="ev-scrolly-stage-ui">
          <div class="container">
            <div class="ev-scrolly-acts">
              <div class="ev-scrolly-act is-active" data-scrolly-act="0">
                <span class="ev-scrolly-eyebrow">01 · SẢNH KHỞI NGUYÊN</span>
                <h1 class="ev-scrolly-title">EVENTORA ATELIER ·<br><em>Kiến tạo không gian sự kiện độc bản.</em></h1>
                <p class="ev-scrolly-desc">
                  Bước vào hành trình triển lãm kiến trúc 3D sang trọng — nơi mọi ý tưởng tiệc cưới, gala và lễ hội được phác họa sống động trước khi thi công.
                </p>
                <div class="ev-scrolly-hint">
                  <span class="ev-scrolly-hint-dot" aria-hidden="true"></span>
                  <span>Cuộn nhẹ để khám phá 4 chặng không gian ↓</span>
                </div>
              </div>

              <div class="ev-scrolly-act" data-scrolly-act="1">
                <span class="ev-scrolly-eyebrow">02 · NGHỆ THUẬT ÁNH SÁNG</span>
                <h2 class="ev-scrolly-title">Tỉ mỉ trong từng đường nét &amp; ánh sáng.</h2>
                <p class="ev-scrolly-desc">
                  Cụm sân khấu ánh kim vàng champagne, hệ thống đèn chiếu điểm điện ảnh và chất liệu chọn lọc hòa quyện tạo nên chiều sâu cảm xúc khó quên.
                </p>
              </div>

              <div class="ev-scrolly-act" data-scrolly-act="2">
                <span class="ev-scrolly-eyebrow">03 · KHÔNG GIAN TRÌNH DIỄN</span>
                <h2 class="ev-scrolly-title">Trải nghiệm trước không gian 3D trực quan.</h2>
                <p class="ev-scrolly-desc">
                  Tự do sắp đặt cổng vòm hoa, bàn tiệc, âm thanh và ánh sáng theo đúng tỷ lệ thực tế — minh bạch dự toán và tồn kho theo từng ngày thuê.
                </p>
              </div>

              <div class="ev-scrolly-act" data-scrolly-act="3">
                <span class="ev-scrolly-eyebrow">04 · STUDIO 3D &amp; BỘ SƯU TẬP</span>
                <h2 class="ev-scrolly-title">Mỗi khoảnh khắc, <em>một câu chuyện.</em></h2>
                <p class="ev-scrolly-desc">
                  Mở không gian sáng tạo 3D của riêng bạn hoặc khám phá 15 bộ sưu tập chủ đề tinh tuyển từ đội ngũ EVENTORA Atelier.
                </p>
                <div class="d-flex flex-wrap align-items-center gap-3">
                  ${link('studio/' + featured.id, glyph('cube', 16) + ' Khám phá Studio 3D', 'ev-btn ev-btn-gold')}
                  ${link('events', 'Xem Bộ sưu tập', 'ev-btn ev-btn-light')}
                  ${link('shop', 'Cửa hàng thiết bị', 'ev-btn ev-btn-light')}
                </div>
              </div>
            </div>
          </div>
        </div>

        <aside class="ev-scrolly-rail" aria-label="Tiến độ hành trình 3D">
          <span class="ev-scrolly-counter">01 / 04</span>
          <div class="ev-scrolly-track" aria-hidden="true">
            <div class="ev-scrolly-fill"></div>
          </div>
          <div class="ev-scrolly-dots">
            <button type="button" class="ev-scrolly-dot is-active" aria-label="Chặng 1: Sảnh khởi nguyên"></button>
            <button type="button" class="ev-scrolly-dot" aria-label="Chặng 2: Nghệ thuật ánh sáng"></button>
            <button type="button" class="ev-scrolly-dot" aria-label="Chặng 3: Không gian trình diễn"></button>
            <button type="button" class="ev-scrolly-dot" aria-label="Chặng 4: Studio 3D & Bộ sưu tập"></button>
          </div>
        </aside>
      </div>
    </section>

    <!-- Architectural Metrics Strip -->
    <section class="ev-stats-wrap" aria-label="Thống kê nổi bật">
      <div class="container">
        <div class="row row-cols-2 row-cols-md-4 g-0">
          ${stats
            .map(
              ([num, label]) => `
                <div class="col">
                  <div class="ev-stat-item">
                    <strong>${num}</strong>
                    <span>${label}</span>
                  </div>
                </div>
              `
            )
            .join('')}
        </div>
      </div>
    </section>

    <!-- Brand Manifesto Split -->
    <section class="ev-section">
      <div class="container">
        <div class="row g-4 g-lg-5 align-items-center">
          <div class="col-12 col-lg-7">
            <div class="ev-manifesto-photo">
              <img src="assets/images/garden.svg" alt="Không gian tiệc sân vườn EVENTORA">
            </div>
          </div>
          <div class="col-12 col-lg-5">
            <span class="ev-eyebrow">Triết lý thiết kế</span>
            <h2 class="mb-3">Mỗi sự kiện là một tác phẩm.</h2>
            <p class="ev-muted mb-4">
              EVENTORA kết nối ý tưởng thẩm mỹ, thiết bị tổ chức và trải nghiệm mô phỏng 3D trong một nền tảng thống nhất, giúp bạn làm chủ từng chi tiết trước ngày diễn ra.
            </p>
            <div class="ev-feature-list mb-4">
              ${[
                'Thiết kế không gian mang dấu ấn cá nhân',
                'Mua phụ kiện & thuê thiết bị linh hoạt theo ngày',
                'Dựng bố cục trực quan trên Studio 3D WebGL',
              ]
                .map(
                  (text) => `
                    <div class="ev-feature-line">
                      <span class="fw-semibold">${text}</span>
                      <span class="ev-feature-arrow" aria-hidden="true">${glyph('arrowUpRight', 16)}</span>
                    </div>
                  `
                )
                .join('')}
            </div>
            ${link('about', 'Tìm hiểu EVENTORA ' + glyph('arrowUpRight', 15), 'ev-btn ev-btn-outline')}
          </div>
        </div>
      </div>
    </section>

    <!-- Curated Equipment Grid -->
    <section class="ev-section ev-section-alt">
      <div class="container">
        ${sectionHead(
          'Kho thiết bị chọn lọc',
          'Chi tiết tạo nên khác biệt.',
          'Thiết bị âm thanh, ánh sáng và phụ kiện trang trí đồng bộ cho mọi phong cách sự kiện.',
          link('shop', `Xem tất cả ${data().products.length} sản phẩm ` + glyph('arrowUpRight', 15), 'ev-btn ev-btn-outline')
        )}

        <div class="row row-cols-2 row-cols-sm-3 row-cols-lg-6 g-3 mb-4">
          ${quickCategories
            .map(([id, label]) => {
              const p = product(id);
              return p
                ? `
                  <div class="col">
                    <button type="button" class="ev-category-tile" data-act="shop-category:${esc(p.category)}">
                      <div class="ev-category-thumb">
                        <img loading="lazy" src="${esc(p.image)}" alt="${esc(label)}">
                      </div>
                      <span>${esc(label)}</span>
                    </button>
                  </div>
                `
                : '';
            })
            .join('')}
        </div>

        <div class="nav nav-pills ev-tabs gap-2 mb-4" id="home-tabs" role="tablist">
          ${[
            ['all', 'Nổi bật'],
            ['buy', 'Mua phụ kiện'],
            ['rent', 'Cho thuê thiết bị'],
          ]
            .map(
              ([val, text]) =>
                `<button type="button" class="nav-link ${homeMode === val ? 'active' : ''}" data-act="home-mode:${val}">${text}</button>`
            )
            .join('')}
        </div>

        ${(() => {
          const list = homeProducts();
          return renderCoverflowCarousel(
            'home-products',
            list.map((p) => unwrapCol(card(p))),
            '',
            'Sản phẩm nổi bật 3D',
            list.map((p) => p.id)
          );
        })()}
      </div>
    </section>

    <!-- Theme Lookbook -->
    <section class="ev-section" id="themes">
      <div class="container">
        ${sectionHead(
          'Bộ sưu tập chủ đề',
          'Một thế giới, nhiều chủ đề.',
          'Mỗi bộ sưu tập là một không gian hoàn chỉnh về ánh sáng, chất liệu và bảng màu, sẵn sàng tùy biến trong Studio 3D.',
          link('events', `Xem ${data().events.length} chủ đề ` + glyph('arrowUpRight', 15), 'ev-btn ev-btn-outline')
        )}
        ${renderCoverflowCarousel(
          'home-themes',
          homeEvents().map((ev) => homeThemeCard(ev)),
          '',
          'Bộ sưu tập chủ đề 3D'
        )}
      </div>
    </section>

    <!-- Interactive Studio 3D Showcase -->
    <section class="ev-studio-showcase" id="studio-3d">
      <div class="container">
        <div id="home-stage-3d" class="ev-banner">
          <div class="row g-4 align-items-center">
            <div class="col-12 col-lg-7">
              <img class="w-100 rounded-3" src="assets/images/wedding.svg" alt="Không gian tiệc cưới Studio 3D">
            </div>
            <div class="col-12 col-lg-5">
              <span class="ev-eyebrow" style="color: #FED392;">EVENT STUDIO 3D</span>
              <h2 class="mb-3">Nhìn thấy ý tưởng trước khi tổ chức.</h2>
              <p class="mb-4">
                Xoay góc nhìn 360°, sắp đặt cổng hoa, phối màu tường vách và điều chỉnh ánh sáng sân khấu ngay trên trình duyệt.
              </p>
              ${link('studio/wedding', 'Mở toàn bộ Studio 3D', 'ev-btn ev-btn-champagne')}
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- Service Packages -->
    <section class="ev-section" id="services-preview">
      <div class="container">
        ${sectionHead(
          'Gói dịch vụ',
          'Tổ chức theo cách của bạn.',
          'Lựa chọn gói giải pháp minh bạch theo ngân sách và quy mô khách mời.',
          link('packages', 'Xem tất cả gói', 'ev-btn ev-btn-outline')
        )}
        <div class="row row-cols-1 row-cols-md-3 g-4">
          ${data().packages.slice(0, 3).map(packageCard).join('')}
        </div>
      </div>
    </section>

    <!-- Featured Spaces Gallery -->
    <section class="ev-section ev-section-alt">
      <div class="container">
        ${sectionHead(
          'Không gian tiêu biểu',
          'Những khoảnh khắc đáng nhớ.',
          'Khám phá các ý tưởng dàn dựng ánh sáng và trang trí đa phong cách.'
        )}
        <div class="row row-cols-1 row-cols-md-2 row-cols-lg-3 g-4">
          ${data()
            .events.slice(4, 10)
            .map(
              (ev) => `
                <div class="col">
                  <article class="card ev-card h-100">
                    <div class="ev-card-media" style="aspect-ratio: 16 / 10;">
                      <a href="#event/${esc(ev.id)}" class="d-block w-100 h-100">
                        <img loading="lazy" src="${esc(ev.image)}" alt="${esc(ev.name)}">
                      </a>
                    </div>
                    <div class="card-body d-flex align-items-center justify-content-between gap-2 p-3">
                      <h3 class="h6 mb-0">${esc(ev.title)}</h3>
                      ${btn('Xem ảnh', 'gallery:' + ev.id, 'ev-btn ev-btn-outline ev-btn-sm')}
                    </div>
                  </article>
                </div>
              `
            )
            .join('')}
        </div>
      </div>
    </section>

    <!-- Testimonials -->
    <section class="ev-section">
      <div class="container">
        ${sectionHead(
          'Góc nhìn khách hàng',
          'Lời kể từ những khoảnh khắc.',
          'Trải nghiệm thực tế từ các khách hàng sử dụng dịch vụ và thiết bị EVENTORA.'
        )}
        <div id="reviews" class="row row-cols-1 row-cols-md-3 g-4">
          ${reviewCards(0)}
        </div>
        <div class="mt-4">
          ${btn('Xem thêm nhận xét', 'reviews', 'ev-btn ev-btn-outline')}
        </div>
      </div>
    </section>

    <!-- Event Journal -->
    <section class="ev-section ev-section-alt">
      <div class="container">
        ${sectionHead(
          'Event Journal',
          'Cảm hứng tổ chức sự kiện.',
          'Gợi ý bảng màu, bố cục ánh sáng và kinh nghiệm chuẩn bị cho từng dịp lễ.',
          link('blog', 'Xem toàn bộ blog', 'ev-btn ev-btn-outline')
        )}
        <div class="row row-cols-1 row-cols-md-3 g-4">
          ${data().blogs.slice(0, 3).map(blogCard).join('')}
        </div>
      </div>
    </section>

    <!-- Consultation Form Split -->
    <section class="ev-section" id="contact-quick">
      <div class="container">
        <div class="row g-5 align-items-start">
          <div class="col-12 col-lg-5">
            ${sectionHead(
              'Liên hệ tư vấn',
              'Bắt đầu câu chuyện của bạn.',
              'Chia sẻ ngày tổ chức, chủ đề yêu thích và ngân sách dự kiến. Đội ngũ EVENTORA sẽ phản hồi cùng phương án bố trí không gian trong 24 giờ.'
            )}
          </div>
          <div class="col-12 col-lg-7">
            <div class="ev-panel">${contactForm()}</div>
          </div>
        </div>
      </div>
    </section>
  `;
}

function shop() {
  return `
    <section class="ev-pagehead">
      <div class="container">
        <div class="d-flex flex-column flex-md-row align-items-md-end justify-content-between gap-3">
          <div>
            <span class="ev-eyebrow mb-1">EVENTORA · DANH MỤC THIẾT BỊ</span>
            <h1 class="mb-1">Cửa hàng sự kiện</h1>
            <p>Mua phụ kiện trang trí và thuê thiết bị âm thanh, ánh sáng chuyên nghiệp theo ngày.</p>
          </div>
          <button type="button" class="ev-btn ev-btn-outline align-self-start align-self-md-auto" data-act="open-compare">
            ${glyph('compare', 16)} So sánh (${getCompareIds().length})
          </button>
        </div>
      </div>
    </section>

    <section class="ev-content">
      <div class="container">
        <div class="row g-4 align-items-start">
          <aside class="col-12 col-lg-3">
            <div class="ev-panel-subtle ev-filter-sticky">
              <div class="d-flex align-items-center justify-content-between pb-3 mb-3 border-bottom">
                <h2 class="h5 mb-0">Bộ lọc</h2>
                <button type="button" class="btn btn-link btn-sm p-0 text-decoration-none fw-medium" style="color: var(--ev-accent-text);" data-act="clear-filter">Đặt lại</button>
              </div>
              <form id="shop-filter" data-form="shop-filter" class="row g-3" novalidate>
                <div class="col-12">
                  <label class="form-label" for="f-q">Tìm kiếm</label>
                  <div class="ev-search-icon-wrap">
                    <span class="ev-input-icon" aria-hidden="true">${glyph('search', 16)}</span>
                    <input class="form-control" id="f-q" name="q" type="search" value="${esc(shopState.q)}" placeholder="Tên thiết bị...">
                  </div>
                </div>
                ${select(
                  'Hình thức',
                  'mode',
                  [
                    ['all', 'Tất cả'],
                    ['rent', 'Cho thuê'],
                    ['buy', 'Mua đứt'],
                  ],
                  shopState.mode,
                  'col-12'
                )}
                ${select(
                  'Danh mục',
                  'category',
                  [
                    ['', 'Tất cả danh mục'],
                    ...Object.keys(SHOP_CATEGORY_GROUPS),
                    ...data().categories.map((c) => c.name),
                  ],
                  shopState.category,
                  'col-12'
                )}
                ${field('Giá tối đa / ngày (VNĐ)', 'max', 'number', shopState.max, 'min="0" step="50000" placeholder="500000"', 'col-12')}
                ${select(
                  'Sắp xếp',
                  'sort',
                  [
                    ['', 'Phổ biến nhất'],
                    ['asc', 'Giá: Thấp đến cao'],
                    ['desc', 'Giá: Cao đến thấp'],
                    ['rating', 'Đánh giá cao'],
                    ['sale', 'Đang khuyến mãi'],
                  ],
                  shopState.sort,
                  'col-12'
                )}
                <div class="col-12 d-grid gap-2 pt-1">
                  <button class="ev-btn w-100" type="submit">Áp dụng bộ lọc</button>
                </div>
              </form>
            </div>
          </aside>

          <section class="col-12 col-lg-9" id="shop-results">
            ${shopResults()}
          </section>
        </div>
      </div>
    </section>
  `;
}

function shopResults() {
  let list = data().products.filter(
    (p) =>
      (!shopState.q ||
        matchesSearch(`${p.name} ${p.category} ${p.description}`, shopState.q)) &&
      (shopState.mode === 'all' || shopState.mode === p.mode) &&
      (!shopState.category ||
        (SHOP_CATEGORY_GROUPS[shopState.category]
          ? SHOP_CATEGORY_GROUPS[shopState.category].includes(p.category)
          : p.category === shopState.category)) &&
      (!shopState.max || p.price <= Number(shopState.max))
  );

  if (shopState.sort === 'asc') list.sort((a, b) => a.price - b.price);
  if (shopState.sort === 'desc') list.sort((a, b) => b.price - a.price);
  if (shopState.sort === 'rating') list.sort((a, b) => b.rating - a.rating);
  if (shopState.sort === 'sale') list = list.filter((p) => p.oldPrice > p.price);

  const totalPages = Math.max(1, Math.ceil(list.length / 12));
  shopState.page = Math.min(shopState.page, totalPages);
  const pageItems = list.slice((shopState.page - 1) * 12, shopState.page * 12);

  const chips = [];
  if (shopState.category) {
    chips.push(
      `<span class="ev-active-chip">${esc(shopState.category)}<button type="button" data-act="shop-rm:category" aria-label="Xóa lọc danh mục">×</button></span>`
    );
  }
  if (shopState.mode !== 'all') {
    chips.push(
      `<span class="ev-active-chip">${shopState.mode === 'rent' ? 'Cho thuê' : 'Mua đứt'}<button type="button" data-act="shop-rm:mode" aria-label="Xóa lọc hình thức">×</button></span>`
    );
  }
  if (shopState.q) {
    chips.push(
      `<span class="ev-active-chip">“${esc(shopState.q)}”<button type="button" data-act="shop-rm:q" aria-label="Xóa từ khóa">×</button></span>`
    );
  }

  return `
    <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-4">
      <div class="d-flex flex-wrap align-items-center gap-2">
        <span class="ev-muted fw-medium">Hiển thị <strong>${list.length}</strong> sản phẩm</span>
        ${chips.join('')}
      </div>
      <button type="button" class="ev-btn ev-btn-outline ev-btn-sm" data-act="open-compare">
        ${glyph('compare', 15)} So sánh đã chọn (${getCompareIds().length})
      </button>
    </div>

    ${
      pageItems.length
        ? `<div class="row row-cols-1 row-cols-sm-2 row-cols-xl-3 g-4">${pageItems.map(card).join('')}</div>`
        : empty('Không tìm thấy sản phẩm phù hợp với bộ lọc')
    }

    ${
      totalPages > 1
        ? `
          <nav aria-label="Phân trang cửa hàng" class="mt-4">
            <ul class="pagination justify-content-center ev-pagination">
              ${Array.from({ length: totalPages }, (_, idx) => {
                const pageNum = idx + 1;
                return `
                  <li class="page-item ${pageNum === shopState.page ? 'active' : ''}">
                    <button type="button" class="page-link" data-act="shop-page:${pageNum}">${pageNum}</button>
                  </li>
                `;
              }).join('')}
            </ul>
          </nav>
        `
        : ''
    }
  `;
}

function getRelatedProducts(item, limit = 4) {
  if (!item) return [];
  const norm = (val) => String(val || '').trim().toLowerCase();
  const targetId = String(item.id);
  const targetCat = norm(item.category);
  const targetTheme = norm(item.theme);
  const seen = new Set([targetId]);
  const sameCategory = [];
  const sameTheme = [];

  for (const candidate of data().products || []) {
    if (!candidate) continue;
    const cid = String(candidate.id);
    if (seen.has(cid)) continue;
    if (targetCat && norm(candidate.category) === targetCat) {
      seen.add(cid);
      sameCategory.push(candidate);
    } else if (targetTheme && norm(candidate.theme) === targetTheme) {
      seen.add(cid);
      sameTheme.push(candidate);
    }
  }

  return [...sameCategory, ...sameTheme].slice(0, limit);
}

function requireAuthForAction(message, redirectSpec = null) {
  if (currentUser()) return true;
  pendingAuthRedirect = redirectSpec;
  authTab = 'login';
  const compareModalEl = $('#compareModal');
  if (compareModalEl && window.bootstrap?.Modal) {
    window.bootstrap.Modal.getInstance(compareModalEl)?.hide();
  }
  closeModal();
  closeAllOffcanvas();
  closeSidebarSubmenu();
  toast(message || 'Vui lòng đăng nhập để tiếp tục.', 'warning');
  navigate('account');
  return false;
}

function handlePostAuthRedirect(loggedInUser, welcomeMessage) {
  const nextRedirect = pendingAuthRedirect;
  pendingAuthRedirect = null;
  closeModal();
  syncMiniGameFab();

  if (nextRedirect && nextRedirect.target === 'checkout') {
    if (nextRedirect.productId) {
      const targetProd = product(nextRedirect.productId);
      if (targetProd) {
        try {
          const isRent = targetProd.mode === 'rent';
          const s = isRent ? nextRedirect.start || today() : '';
          const e = isRent ? nextRedirect.end || s : '';
          addCart(targetProd, nextRedirect.qty || 1, s, e);
        } catch {}
      }
    }
    refreshHeader();
    navigate('checkout');
    toast(
      'Đăng nhập thành công! Vui lòng kiểm tra địa chỉ, áp mã ưu đãi và bấm Xác nhận đặt hàng.',
      'success'
    );
    return;
  }

  render(false);
  toast(welcomeMessage || ('Chào mừng trở lại, ' + loggedInUser.name + '!'), 'success');
}

function productDetail(item) {
  if (!item) {
    return empty('Sản phẩm không tồn tại');
  }

  const sid = String(item.id);
  const isWished = data().wishlist.includes(item.id);
  const isComparing = getCompareIds().includes(sid);
  const galleryImages = Array.isArray(item.gallery) && item.gallery.length
    ? Array.from(new Set([item.image, ...item.gallery].filter(Boolean)))
    : [item.image];

  return `
    <div class="row g-4 g-lg-5 align-items-start">
      <div class="col-12 col-lg-7">
        <div class="ev-detail-frame mb-3">
          <img
            id="detail-main-img"
            class="ev-detail-img"
            src="${esc(item.image)}"
            alt="${esc(item.name)}"
            data-act="zoom:${esc(sid)}"
          >
        </div>

        ${
          galleryImages.length > 1
            ? `
              <div class="row row-cols-3 g-3">
                ${galleryImages
                  .map(
                    (imgSrc, idx) => `
                      <div class="col">
                        <div class="ev-detail-thumb ${idx === 0 ? 'is-active' : ''}" data-act="detail-thumb:${esc(imgSrc)}">
                          <img src="${esc(imgSrc)}" alt="${esc(item.name)}">
                        </div>
                      </div>
                    `
                  )
                  .join('')}
              </div>
            `
            : ''
        }
      </div>

      <div class="col-12 col-lg-5 d-flex flex-column gap-3">
        <div class="pb-3 border-bottom">
          <span class="ev-eyebrow mb-1">${esc(item.category)} · ${item.mode === 'rent' ? 'Cho thuê' : 'Mua đứt'}</span>
          <h2 class="mb-2">${esc(item.name)}</h2>
          <div class="ev-stars">
            ${glyph('star', 14)}
            <span>${Number(item.rating || 4.8).toFixed(1)}</span>
            <span class="ev-muted fw-normal">· Còn ${item.stock} sản phẩm sẵn sàng</span>
          </div>
        </div>

        <div class="d-flex align-items-baseline gap-2">
          <span class="ev-price fs-2 font-serif">${money(item.price)}</span>
          ${item.mode === 'rent' ? '<span class="ev-muted">/ ngày thuê</span>' : ''}
          ${item.oldPrice ? `<span class="ev-old-price fs-6">${money(item.oldPrice)}</span>` : ''}
        </div>

        <p class="ev-muted mb-0">${esc(item.description)}</p>

        <form data-form="product" data-id="${esc(sid)}" class="d-flex flex-column gap-3" novalidate>
          <div class="ev-panel-subtle">
            <div class="row g-3">
              ${field('Số lượng', 'qty', 'number', 1, `min="1" max="${Math.max(1, item.stock)}" step="1"`, 'col-12 col-sm-6')}
              ${
                item.mode === 'rent'
                  ? `
                    ${field('Ngày nhận thiết bị', 'start', 'date', today(), `min="${today()}"`, 'col-12 col-sm-6')}
                    ${field('Ngày trả thiết bị', 'end', 'date', today(), `min="${today()}"`, 'col-12')}
                  `
                  : ''
              }
            </div>
            <div class="d-flex justify-content-between align-items-center pt-3 mt-3 border-top">
              <span class="ev-muted">Ước tính chi phí</span>
              <span class="ev-price fs-5" data-product-total>${money(item.price)}</span>
            </div>
          </div>

          <div class="d-flex flex-wrap align-items-center gap-2">
            <button class="ev-btn flex-grow-1" type="submit" ${item.stock < 1 ? 'disabled' : ''}>Thêm vào giỏ</button>
            <button class="ev-btn ev-btn-gold flex-grow-1" type="submit" name="buyNow" value="1" ${item.stock < 1 ? 'disabled' : ''}>${item.mode === 'rent' ? 'Đặt thuê ngay' : 'Mua ngay'}</button>
            <button
              type="button"
              class="ev-btn ev-btn-outline ev-btn-sm ${isComparing ? 'is-comparing' : ''}"
              data-act="compare:${esc(sid)}"
              data-compare-btn="${esc(sid)}"
              aria-pressed="${isComparing}"
            >
              ${isComparing ? 'Đã so sánh' : 'So sánh'}
            </button>
            <button
              type="button"
              class="ev-icon-btn ${isWished ? 'is-active' : ''}"
              data-act="wish:${esc(sid)}"
              aria-label="Yêu thích ${esc(item.name)}"
              aria-pressed="${isWished}"
            >
              ${glyph(isWished ? 'heartFill' : 'heart', 17)}
            </button>
          </div>
        </form>

        <div class="ev-spec-list mt-1">
          <div class="ev-spec-row">
            <span class="ev-muted">Kích thước</span>
            <span class="fw-medium">${esc(item.size || 'Tiêu chuẩn')}</span>
          </div>
          <div class="ev-spec-row">
            <span class="ev-muted">Màu sắc</span>
            <span class="fw-medium">${esc(item.color || 'Theo chủ đề')}</span>
          </div>
          <div class="ev-spec-row">
            <span class="ev-muted">Đánh giá</span>
            <span class="fw-medium">★ ${Number(item.rating || 4.8).toFixed(1)} (${typeof getProductReviewCount === 'function' ? getProductReviewCount(item) : 12} đánh giá)</span>
          </div>
          <div class="ev-spec-row">
            <span class="ev-muted">Vận chuyển &amp; lắp đặt</span>
            <span class="fw-medium">Hỗ trợ kỹ thuật tận nơi</span>
          </div>
        </div>
      </div>
    </div>

    <div class="ev-panel mt-4" id="product-reviews-section">
      <div class="d-flex flex-wrap align-items-center justify-content-between gap-2 pb-3 mb-3 border-bottom">
        <div>
          <span class="ev-eyebrow mb-1">Đánh giá đã xác thực</span>
          <h2 class="h5 font-serif mb-0">
            Nhận xét từ khách hàng · ★ ${Number(item.rating || 4.8).toFixed(1)} (${typeof getProductReviewCount === 'function' ? getProductReviewCount(item) : 12} đánh giá)
          </h2>
        </div>
      </div>
      <div class="d-grid gap-3">
        ${(typeof getProductReviews === 'function' ? getProductReviews(item) : [])
          .map(
            (rv) => `
              <article class="ev-review-item">
                <div class="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-1">
                  <div class="d-flex align-items-center gap-2">
                    <strong class="small">${esc(rv.author)}</strong>
                    ${rv.verified ? '<span class="badge rounded-pill ev-badge-buy">Đã xác thực</span>' : ''}
                  </div>
                  <span class="small ev-muted">${esc(rv.date || '')}</span>
                </div>
                <div class="ev-review-stars mb-1" aria-label="${rv.stars} trên 5 sao">
                  ${'★'.repeat(Math.max(1, Math.min(5, Number(rv.stars) || 5)))}${'☆'.repeat(5 - Math.max(1, Math.min(5, Number(rv.stars) || 5)))}
                </div>
                <p class="small mb-0">${esc(rv.comment)}</p>
              </article>
            `
          )
          .join('')}
      </div>
    </div>
  `;
}

function eventDetail(ev) {
  if (!ev) {
    return empty('Không tìm thấy chủ đề sự kiện');
  }

  return (
    pageHead(ev.title, ev.description) +
    `
      <section class="ev-content">
        <div class="container">
          <div class="row g-4 g-lg-5 align-items-center">
            <div class="col-12 col-lg-6">
              <img class="ev-detail-img" src="${esc(ev.image)}" alt="${esc(ev.name)}">
            </div>
            <div class="col-12 col-lg-6">
              <span class="ev-eyebrow">${esc(ev.name)}</span>
              <h2 class="mb-3">${esc(ev.title)}</h2>
              <p class="ev-muted mb-3">${esc(ev.description)}</p>
              <div class="d-flex align-items-center gap-2 mb-3">
                <span class="small ev-muted me-1">Bảng màu chủ đề:</span>
                ${[ev.wall, ev.accent, ev.secondary]
                  .map(
                    (hex) =>
                      `<span class="ev-swatch" style="background:${esc(hex)}" title="${esc(hex)}"></span>`
                  )
                  .join('')}
              </div>
              <p class="ev-price fs-3 mb-4">Từ ${money(ev.price)}</p>
              <div class="d-flex flex-wrap gap-3">
                ${link('studio/' + ev.id, 'Khám phá Studio 3D', 'ev-btn')}
                ${link('booking/' + ev.id, 'Đặt sự kiện này', 'ev-btn ev-btn-gold')}
              </div>
            </div>
          </div>

          <div class="mt-5 pt-4">
            ${sectionHead('Phối hợp đồng bộ', 'Vật dụng gợi ý cho chủ đề')}
            <div class="row row-cols-1 row-cols-sm-2 row-cols-lg-4 g-4">
              ${(ev.products || []).map(product).filter(Boolean).map(card).join('')}
            </div>
          </div>
        </div>
      </section>
    `
  );
}

function contactForm() {
  return `
    <form data-form="contact" class="row g-3" novalidate>
      ${field('Họ và tên *', 'name', 'text', '', 'placeholder="VD: Nguyễn Minh Anh"')}
      ${field('Email *', 'email', 'email', '', 'placeholder="VD: minhanh@gmail.com"')}
      ${field('Số điện thoại (VN) *', 'phone', 'tel', '', 'placeholder="VD: 0901234567"')}
      ${select('Chủ đề quan tâm', 'event', data().events.map((e) => [e.id, e.name]))}
      ${field('Ngày dự kiến *', 'date', 'date', '', `min="${today()}"`)}
      ${field('Ngân sách dự kiến (VNĐ) *', 'budget', 'number', '', 'min="0" step="100000" placeholder="VD: 15000000"')}
      ${field('Số lượng khách *', 'guests', 'number', 30, 'min="1" step="1"')}
      ${area('Nội dung yêu cầu', 'message', '')}
      <div class="col-12">
        <button class="ev-btn ev-btn-gold" type="submit">Gửi yêu cầu tư vấn</button>
        <p class="small ev-muted mt-2 mb-0">Thông tin được xác thực tức thì và lưu cục bộ trên trình duyệt.</p>
      </div>
    </form>
  `;
}

function cartSummary() {
  const lines = data().cart.filter((line) => line.selected);
  const rentSub = lines
    .filter((line) => line.mode === 'rent')
    .reduce((sum, line) => sum + lineTotal(line), 0);
  const buySub = lines
    .filter((line) => line.mode !== 'rent')
    .reduce((sum, line) => sum + lineTotal(line), 0);
  const sub = rentSub + buySub;
  const check = coupon ? validateCoupon(coupon, sub) : { valid: false };
  const activeCoupon = check.valid ? check.coupon : null;

  let discount = 0;
  let shipping = sub > 0 ? 50000 : 0;

  if (activeCoupon) {
    if (activeCoupon.type === 'freeship') {
      shipping = 0;
      discount = 0;
    } else if (activeCoupon.type === 'fixed') {
      discount = Math.min(sub, Number(activeCoupon.amount) || 0);
    } else if (activeCoupon.type === 'percent_cap') {
      const base =
        activeCoupon.scope === 'rent' && rentSub > 0 ? rentSub : sub;
      const rawDiscount = Math.round(
        (base * (Number(activeCoupon.percent) || 0)) / 100
      );
      const cap = Number(activeCoupon.maxDiscount) || rawDiscount;
      discount = Math.min(cap, rawDiscount);
    } else {
      discount = Math.round((sub * (Number(activeCoupon.percent) || 0)) / 100);
    }
  }

  return {
    lines,
    rentSub,
    buySub,
    sub,
    discount,
    shipping,
    total: Math.max(0, sub - discount + shipping),
    couponValid: check.valid,
    couponReason: check.reason || '',
    activeCoupon,
  };
}

function summaryHTML(summary) {
  return `
    <div class="ev-summary-line">
      <span class="ev-muted">Thiết bị thuê</span>
      <strong>${money(summary.rentSub)}</strong>
    </div>
    <div class="ev-summary-line">
      <span class="ev-muted">Sản phẩm mua đứt</span>
      <strong>${money(summary.buySub)}</strong>
    </div>
    <div class="ev-summary-line">
      <span class="ev-muted">Vận chuyển &amp; lắp đặt</span>
      <strong>${summary.shipping === 0 && summary.sub > 0 ? '<span class="text-success">Miễn phí</span>' : money(summary.shipping)}</strong>
    </div>
    <div class="ev-summary-line">
      <span class="ev-muted">Giảm giá${summary.activeCoupon ? ` (${esc(summary.activeCoupon.id)})` : ''}</span>
      <strong class="text-success">−${money(summary.discount)}</strong>
    </div>
    <div class="ev-summary-line ev-summary-total">
      <span>Tổng thanh toán</span>
      <span>${money(summary.total)}</span>
    </div>
  `;
}

function isOrderPaidForReview(order) {
  if (!order) return false;
  const st = String(order.status || '').toLowerCase();
  return (
    st.includes('đã thanh toán') ||
    st.includes('đã đặt cọc') ||
    st.includes('vietqr') ||
    st.includes('hoàn tất') ||
    st.includes('đã xác nhận')
  );
}

function renderOrderReviewActionHTML(order, productId) {
  if (!isOrderPaidForReview(order)) return '';
  const existing =
    typeof getOrderProductReview === 'function'
      ? getOrderProductReview(order.id, productId)
      : null;
  if (existing) {
    return `<span class="ev-reviewed-badge">✓ Đã đánh giá (★ ${existing.stars})</span>`;
  }
  return `<button type="button" class="ev-btn ev-btn-gold ev-btn-sm" data-act="open-review:${esc(order.id)}:${esc(productId)}">Đánh giá sản phẩm</button>`;
}

function openProductReviewModal(orderId, productId) {
  const prod = product(productId);
  if (!prod) {
    toast('Không tìm thấy sản phẩm để đánh giá.', 'warning');
    return;
  }
  const existing =
    typeof getOrderProductReview === 'function'
      ? getOrderProductReview(orderId, productId)
      : null;
  if (existing) {
    toast(`Bạn đã đánh giá sản phẩm này (${existing.stars} ★).`, 'info');
    return;
  }

  const html = `
    <form data-form="product-review" class="d-grid gap-3" novalidate>
      <input type="hidden" name="orderId" value="${esc(orderId)}">
      <input type="hidden" name="productId" value="${esc(productId)}">
      <input type="hidden" name="stars" id="review-stars-input" value="5">

      <div class="d-flex align-items-center gap-3 p-3 rounded-3 border" style="background: rgba(201, 162, 93, 0.08); border-color: rgba(201, 162, 93, 0.35) !important;">
        <img src="${esc(prod.image)}" alt="${esc(prod.name)}" style="width: 64px; height: 64px; object-fit: cover; border-radius: 10px;">
        <div>
          <div class="ev-eyebrow mb-0">${esc(prod.category)}</div>
          <div class="fw-semibold font-serif fs-5">${esc(prod.name)}</div>
          <div class="small ev-muted">Đơn hàng #${esc(orderId)}</div>
        </div>
      </div>

      <div>
        <label class="form-label fw-semibold d-block mb-2">Mức độ hài lòng của bạn *</label>
        <div class="ev-star-picker" id="ev-star-picker" role="radiogroup" aria-label="Chọn số sao từ 1 đến 5">
          ${[1, 2, 3, 4, 5]
            .map(
              (n) => `
                <button
                  type="button"
                  class="ev-star-btn is-selected"
                  data-act="pick-star:${n}"
                  data-star-val="${n}"
                  aria-label="${n} sao"
                >★</button>
              `
            )
            .join('')}
          <span class="small ev-muted ms-2" id="ev-star-label">5 / 5 · Tuyệt vời</span>
        </div>
      </div>

      <div>
        <label class="form-label fw-semibold" for="f-review-comment">Nhận xét chi tiết *</label>
        <textarea
          id="f-review-comment"
          name="comment"
          rows="3"
          class="form-control"
          placeholder="Chia sẻ cảm nhận về chất lượng thiết bị, thẩm mỹ và dịch vụ lắp đặt của EVENTORA..."
          required
        ></textarea>
      </div>

      <div class="d-flex justify-content-end gap-2 pt-2">
        <button type="button" class="ev-btn ev-btn-outline" data-act="close">Để sau</button>
        <button type="submit" class="ev-btn ev-btn-gold">Gửi đánh giá</button>
      </div>
    </form>
  `;

  openModal(html, 'Đánh giá sản phẩm đã thuê / mua', 'modal-md');
}

function openCheckoutSuccessModal(newOrder, bonusAwarded) {
  const uniqueProductIds = [...new Set((newOrder.items || []).map((l) => l.productId))].filter(Boolean);
  const canReview = isOrderPaidForReview(newOrder) && uniqueProductIds.length > 0;

  const reviewRows = canReview
    ? `
      <div class="text-start mt-3 pt-3 border-top">
        <div class="small fw-semibold mb-2">Đánh giá nhanh sản phẩm trong đơn hàng:</div>
        <div class="d-grid gap-2">
          ${uniqueProductIds
            .map((pid) => {
              const p = product(pid);
              if (!p) return '';
              return `
                <div class="d-flex align-items-center justify-content-between gap-2 p-2 rounded-3 border">
                  <div class="d-flex align-items-center gap-2 min-w-0">
                    <img src="${esc(p.image)}" alt="" style="width: 40px; height: 40px; object-fit: cover; border-radius: 8px;">
                    <span class="small fw-medium text-truncate">${esc(p.name)}</span>
                  </div>
                  ${renderOrderReviewActionHTML(newOrder, pid)}
                </div>
              `;
            })
            .join('')}
        </div>
      </div>
    `
    : '';

  openModal(
    `
      <div class="text-center">
        <div class="mb-2" style="font-size: 2rem; color: #C9A25D;">✦</div>
        <h3 class="h4 font-serif mb-1">Thanh toán thành công!</h3>
        <p class="small ev-muted mb-2">
          Đơn hàng <strong>${esc(newOrder.id)}</strong> · Trạng thái: <strong>${esc(newOrder.status)}</strong>
        </p>
        ${
          bonusAwarded
            ? `<div class="p-2 rounded-3 small fw-semibold mb-2" style="background: rgba(201, 162, 93, 0.14); color: #785923;">
                 🎁 Chúc mừng! Bạn được cộng thêm +1 lượt rút thẻ Mini Game nhận Voucher.
               </div>`
            : ''
        }
        ${reviewRows}
        <div class="d-flex justify-content-center gap-2 mt-4">
          <button type="button" class="ev-btn ev-btn-outline" data-act="close">Xem lịch sử đơn hàng</button>
        </div>
      </div>
    `,
    'Hoàn tất đơn hàng ' + newOrder.id,
    'modal-md'
  );
}

async function finalizeCheckoutOrder({ newOrder, summary }) {
  const store = data();
  for (const line of summary.lines) {
    if (line.mode === 'buy') {
      const p = product(line.productId);
      if (p) p.stock = Math.max(0, p.stock - line.qty);
    }
  }

  if (DB.isServerOnline()) {
    const saved = await DB.api.saveOrder(newOrder);
    store.orders.unshift(saved.order || newOrder);
  } else {
    store.orders.unshift(newOrder);
  }

  const appliedCouponCode = String(newOrder.coupon || coupon || '').trim().toUpperCase();
  store.cart = store.cart.filter((l) => !l.selected);
  coupon = '';
  DB.save();

  if (appliedCouponCode && typeof markVoucherUsed === 'function') {
    await markVoucherUsed(appliedCouponCode, newOrder.id);
  }

  let bonusAwarded = false;
  let bonusMsg = '';
  if (typeof awardOrderBonusSpin === 'function' && Number(newOrder.total) > 500000) {
    const bonusRes = await awardOrderBonusSpin(newOrder.total);
    if (bonusRes?.awarded) {
      bonusAwarded = true;
      bonusMsg = ' (+1 lượt rút thẻ nhận Voucher!)';
      syncMiniGameFab();
    }
  }

  navigate('orders');
  toast('Đặt hàng thành công! Mã đơn: ' + newOrder.id + bonusMsg, 'success');
  if (isOrderPaidForReview(newOrder)) {
    setTimeout(() => openCheckoutSuccessModal(newOrder, bonusAwarded), 260);
  }
}

function cart(focusCheckout = false) {
  const summary = cartSummary();
  const user = currentUser();
  const wonVoucher = typeof getWonVoucher === 'function' ? getWonVoucher() : null;
  const allChecked =
    data().cart.length > 0 && data().cart.every((line) => line.selected);
  const depositAmount = Math.round(summary.total * 0.3);
  const ctaAmount =
    checkoutPaymentMode === 'deposit' ? depositAmount : summary.total;

  return `
    <section class="ev-pagehead">
      <div class="container">
        <nav aria-label="Breadcrumb" class="ev-eyebrow mb-2">
          ${link('home', 'Trang chủ')} &nbsp;/&nbsp; ${link('shop', 'Cửa hàng')} &nbsp;/&nbsp; <span class="text-body">Giỏ hàng &amp; Thanh toán</span>
        </nav>
        <div class="d-flex flex-column flex-md-row align-items-md-end justify-content-between gap-3">
          <div>
            <h1 class="mb-1">Giỏ hàng &amp; Thanh toán</h1>
            <p>Kiểm tra danh sách thiết bị thuê theo ngày, sản phẩm mua đứt và hoàn tất lịch giao lắp đặt sự kiện.</p>
          </div>
          ${link('shop', glyph('arrowLeft', 15) + ' Chọn thêm thiết bị', 'ev-btn ev-btn-outline align-self-start align-self-md-auto')}
        </div>
      </div>
    </section>

    <section class="ev-content">
      <div class="container">
        <div class="row g-4 align-items-start">
          <!-- Left: Cart Items + Delivery + Payment -->
          <div class="col-12 col-lg-7 d-flex flex-column gap-4">
            <!-- Cart Items List -->
            <div class="ev-panel">
              <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 pb-3 border-bottom mb-3">
                <label class="form-check-label d-flex align-items-center gap-2 fw-semibold">
                  <input class="form-check-input mt-0" type="checkbox" data-change="all-cart" ${allChecked ? 'checked' : ''}>
                  Thiết bị &amp; Sản phẩm đã chọn (${data().cart.length} mục)
                </label>
                ${
                  data().cart.length
                    ? btn('Xóa mục đã chọn', 'delete-selected', 'ev-btn ev-btn-outline ev-btn-sm')
                    : ''
                }
              </div>

              ${
                data().cart.length
                  ? data()
                      .cart.map((line) => {
                        const p = product(line.productId);
                        const maxStock = available(p, line.start, line.end);
                        return `
                          <div class="row g-3 align-items-center py-3 border-bottom">
                            <div class="col-auto">
                              <input
                                class="form-check-input"
                                aria-label="Chọn ${esc(p?.name)}"
                                type="checkbox"
                                data-change="cart-select:${esc(line.id)}"
                                ${line.selected ? 'checked' : ''}
                              >
                            </div>
                            <div class="col-auto">
                              <a href="#product/${esc(line.productId)}">
                                <img class="ev-cart-thumb" src="${esc(p?.image || 'assets/images/wedding.svg')}" alt="${esc(p?.name || '')}">
                              </a>
                            </div>
                            <div class="col">
                              <span class="ev-product-category d-block">
                                ${esc(p?.category || 'Sự kiện')} · ${
                                  line.mode === 'rent' ? `Thuê ${line.days} ngày` : 'Mua đứt'
                                }
                              </span>
                              <a href="#product/${esc(line.productId)}" class="fw-semibold d-block">${esc(p?.name || 'Sản phẩm đã xóa')}</a>
                              <small class="ev-muted d-block">
                                ${
                                  line.mode === 'rent'
                                    ? `${esc(line.start)} → ${esc(line.end)} · `
                                    : ''
                                }${money(line.price)} · Khả dụng: ${maxStock}
                              </small>
                            </div>
                            <div class="col-auto">
                              <div class="d-inline-flex align-items-center border rounded-pill px-1">
                                <button type="button" class="btn btn-sm border-0 px-2" data-act="mini-qty:${esc(line.id)}:-1" aria-label="Giảm số lượng">−</button>
                                <input
                                  class="form-control form-control-sm border-0 text-center px-1"
                                  style="width: 44px; background: transparent;"
                                  aria-label="Số lượng"
                                  type="number"
                                  min="1"
                                  max="${Math.max(1, maxStock)}"
                                  step="1"
                                  value="${line.qty}"
                                  data-change="cart-qty:${esc(line.id)}"
                                >
                                <button type="button" class="btn btn-sm border-0 px-2" data-act="mini-qty:${esc(line.id)}:1" aria-label="Tăng số lượng">+</button>
                              </div>
                            </div>
                            <div class="col-auto text-end">
                              <span class="ev-price d-block">${money(lineTotal(line))}</span>
                            </div>
                            <div class="col-auto text-end">
                              ${btn(glyph('trash', 16), 'remove-cart:' + line.id, 'ev-icon-btn')}
                            </div>
                          </div>
                        `;
                      })
                      .join('')
                  : empty('Giỏ hàng của bạn đang trống', 'shop', 'Khám phá cửa hàng')
              }
            </div>

            <!-- Delivery & Event Schedule Form -->
            <div class="ev-panel" id="checkout-section">
              <h2 class="h5 font-serif mb-3">Thông tin giao nhận &amp; Lịch sự kiện</h2>
              <form id="checkout-form" data-form="checkout" class="row g-3" novalidate>
                ${field('Họ và tên người nhận *', 'name', 'text', user?.name || '', 'placeholder="VD: Nguyễn Minh Anh"')}
                ${field('Email *', 'email', 'email', user?.email || '', 'placeholder="VD: minhanh@studio.vn"')}
                ${field('Số điện thoại (VN) *', 'phone', 'tel', user?.phone || '', 'placeholder="VD: 0901234567"')}
                ${select(
                  'Phương thức giao nhận *',
                  'delivery',
                  [
                    ['delivery', 'Giao & lắp đặt tận nơi'],
                    ['pickup', 'Nhận trực tiếp tại Studio'],
                  ],
                  'delivery'
                )}
                ${field('Địa điểm tổ chức / Giao lắp đặt *', 'address', 'text', user?.address || '', 'placeholder="Số nhà, đường, quận/huyện, TP..."', 'col-12')}
                ${field('Ngày giao & lắp đặt *', 'date', 'date', today(), `min="${today()}"`)}
                ${select('Khung giờ lắp đặt', 'timeSlot', [
                  '08:00 – 10:00 (Sáng)',
                  '13:30 – 15:30 (Chiều)',
                  '18:00 – 20:00 (Tối)',
                ])}
                ${area('Ghi chú kỹ thuật & thang vận chuyển', 'note')}

                <div class="col-12 pt-2">
                  <h3 class="h6 mb-2">Phương thức thanh toán</h3>
                  <div class="row g-3">
                    ${[
                      ['vietqr', 'Chuyển khoản VietQR', 'Xác nhận tự động trong 1 phút'],
                      ['card', 'Thẻ quốc tế / Napas', 'Visa, Mastercard, JCB'],
                      ['deposit', 'Đặt cọc 30% hợp đồng', 'Thanh toán phần còn lại sau lắp đặt'],
                    ]
                      .map(([val, title, desc]) => {
                        const active = checkoutPaymentMode === val;
                        return `
                          <div class="col-12 col-sm-4">
                            <label class="ev-payment-card ${active ? 'is-selected' : ''}" data-act="payment-mode:${val}">
                              <div class="d-flex justify-content-between align-items-center">
                                <span class="fw-semibold small">${esc(title)}</span>
                                <input class="form-check-input mt-0" type="radio" name="payment" value="${esc(title)}" ${active ? 'checked' : ''}>
                              </div>
                              <span class="small ev-muted">${esc(desc)}</span>
                            </label>
                          </div>
                        `;
                      })
                      .join('')}
                  </div>

                  ${
                    checkoutPaymentMode === 'card'
                      ? `
                        <div class="mt-3 p-3 rounded-3 border bg-body-tertiary">
                          <div class="d-flex justify-content-between align-items-center mb-2">
                            <span class="small fw-semibold">Thông tin thẻ Visa / Mastercard / Napas</span>
                            <span class="badge rounded-pill text-bg-dark">VISA · MC · JCB</span>
                          </div>
                          <div class="row g-2">
                            <div class="col-12">
                              <input type="text" name="cardNumber" class="form-control form-control-sm" placeholder="Số thẻ (VD: 4532 •••• •••• 8910)" maxlength="19" autocomplete="cc-number">
                            </div>
                            <div class="col-12 col-sm-6">
                              <input type="text" name="cardHolder" class="form-control form-control-sm" placeholder="Tên in trên thẻ (IN HOA)" autocomplete="cc-name">
                            </div>
                            <div class="col-6 col-sm-3">
                              <input type="text" name="cardExp" class="form-control form-control-sm" placeholder="MM/YY" maxlength="5" autocomplete="cc-exp">
                            </div>
                            <div class="col-6 col-sm-3">
                              <input type="password" name="cardCvv" class="form-control form-control-sm" placeholder="CVV" maxlength="4" autocomplete="cc-csc">
                            </div>
                          </div>
                        </div>
                      `
                      : checkoutPaymentMode === 'deposit' && summary.total > 0
                      ? `
                        <div class="mt-3 p-3 rounded-3 border" style="border-color: rgba(201, 162, 93, 0.45) !important; background: rgba(201, 162, 93, 0.08);">
                          <div class="small fw-semibold" style="color: var(--ev-accent-text);">
                            Số tiền đặt cọc 30% hợp đồng: <strong>${money(depositAmount)}</strong>
                          </div>
                          <div class="small ev-muted mt-1">
                            Phần còn lại (${money(Math.max(0, summary.total - depositAmount))}) thanh toán trực tiếp sau khi đội ngũ EVENTORA hoàn tất lắp đặt.
                          </div>
                        </div>
                      `
                      : `
                        <div class="mt-3 small ev-muted">
                          Mã QR thanh toán <strong>MB Bank (0333820793 · EVENTORA ATELIER)</strong> sẽ hiển thị trong hộp thoại sau khi bạn bấm <strong>Xác nhận &amp; Thanh toán</strong>.
                        </div>
                      `
                  }
                </div>
              </form>
            </div>
          </div>

          <!-- Right: Sticky Order Summary -->
          <aside class="col-12 col-lg-5">
            <div class="ev-panel ev-filter-sticky">
              <div class="d-flex justify-content-between align-items-center pb-3 mb-3 border-bottom">
                <h2 class="h5 font-serif mb-0">Tóm tắt đơn hàng</h2>
                <span class="ev-eyebrow mb-0">${summary.lines.length} mục đã chọn</span>
              </div>

              <form data-form="coupon" class="mb-3" novalidate>
                <label class="form-label" for="f-code">Mã ưu đãi</label>
                <div class="d-flex gap-2">
                  <input
                    id="f-code"
                    name="code"
                    class="form-control"
                    value="${esc(coupon)}"
                    placeholder="Nhập mã ưu đãi của bạn..."
                  >
                  <button class="ev-btn ev-btn-outline flex-shrink-0" type="submit">Áp dụng</button>
                </div>
                <div class="invalid-feedback d-block" data-err-for="code"></div>
                ${
                  wonVoucher && coupon !== wonVoucher.code
                    ? `<div class="mt-2">
                        <button type="button" class="ev-btn ev-btn-outline ev-btn-sm" data-act="apply-voucher:${esc(wonVoucher.code)}">
                          Dùng mã trúng thưởng: ${esc(wonVoucher.code)}
                        </button>
                      </div>`
                    : ''
                }
              </form>

              <div class="py-2 border-top border-bottom mb-3">
                ${summaryHTML(summary)}
              </div>

              ${
                checkoutPaymentMode === 'deposit' && summary.total > 0
                  ? `<p class="small fw-semibold mb-3" style="color: var(--ev-accent-text);">
                      Thanh toán trước 30%: ${money(depositAmount)} (còn lại thanh toán sau khi lắp đặt).
                    </p>`
                  : ''
              }

              <button
                type="submit"
                form="checkout-form"
                class="ev-btn w-100 py-2"
                ${!summary.lines.length ? 'disabled' : ''}
              >
                ${
                  summary.lines.length
                    ? (checkoutPaymentMode === 'deposit'
                        ? 'Đặt cọc 30% · '
                        : 'Xác nhận & Thanh toán ') + money(ctaAmount)
                    : 'Chưa có sản phẩm được chọn'
                }
              </button>

              <div class="pt-3 mt-3 border-top small ev-muted d-grid gap-1">
                <div>✓ Kiểm tra thiết bị hoạt động trước khi bàn giao</div>
                <div>✓ Hỗ trợ kỹ thuật viên trực tiếp trong suốt sự kiện</div>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </section>
  `;
}

function checkout() {
  return cart(true);
}

function booking(eventId, packageOrDraftId) {
  const draft = data().bookings.find(
    (b) => b.id === packageOrDraftId && b.status === 'Bản nháp'
  );
  const ev = eventBy(draft?.event || eventId) || data().events[0];
  const pkg = data().packages.find(
    (p) => p.id === (draft?.package || packageOrDraftId)
  );
  const user = currentUser();

  const extras = [
    ['Âm thanh', 2000000],
    ['Ánh sáng', 1500000],
    ['MC', 1800000],
    ['Chụp ảnh', 2500000],
    ['Quay phim', 3000000],
    ['Bàn ghế', 1500000],
    ['Thực đơn', 3500000],
    ['Trang trí bổ sung', 1000000],
  ];

  return (
    pageHead('Đặt lịch sự kiện', 'Thiết kế gói dịch vụ theo chủ đề và dự toán chi phí ngay lập tức.') +
    `
      <section class="ev-content">
        <div class="container">
          <div class="row g-4 align-items-start">
            <div class="col-12 col-lg-8">
              <div class="ev-panel">
                <h2 class="h5 mb-3">Thông tin đặt lịch</h2>
                <form data-form="booking" data-draft="${esc(draft?.id || '')}" class="row g-3" novalidate>
                  ${field('Họ và tên *', 'name', 'text', draft?.name || user?.name || '', 'placeholder="VD: Trần Minh Châu"')}
                  ${field('Email *', 'email', 'email', draft?.email || user?.email || '', 'placeholder="VD: chau@gmail.com"')}
                  ${field('Số điện thoại (VN) *', 'phone', 'tel', draft?.phone || '', 'placeholder="VD: 0912345678"')}
                  ${select('Chủ đề sự kiện', 'event', data().events.map((x) => [x.id, x.name]), ev.id)}
                  ${select('Gói tổ chức', 'package', [['', 'Tự thiết kế theo chủ đề'], ...data().packages.map((x) => [x.id, x.name])], pkg?.id || '')}
                  ${field('Ngày tổ chức *', 'date', 'date', draft?.date || '', `min="${today()}"`)}
                  ${field('Giờ bắt đầu *', 'time', 'time', draft?.time || '18:00')}
                  ${field('Địa điểm tổ chức *', 'location', 'text', draft?.location || '', 'placeholder="VD: Trung tâm hội nghị Quận 1"')}
                  ${field('Số lượng khách *', 'guests', 'number', draft?.guests || 50, 'min="1" step="1"')}
                  ${field('Ngân sách dự kiến (VNĐ)', 'budget', 'number', draft?.budget || '', 'min="0" step="500000"')}
                  ${area('Yêu cầu bổ sung', 'note', draft?.note || '')}

                  <div class="col-12 pt-2">
                    <h3 class="h6 mb-2">Dịch vụ bổ sung</h3>
                    <div class="row row-cols-1 row-cols-sm-2 g-2">
                      ${extras
                        .map(
                          ([name, price]) => `
                            <div class="col">
                              <label class="ev-summary-line border rounded-3 px-3 py-2 w-100">
                                <span class="d-flex align-items-center gap-2">
                                  <input
                                    class="form-check-input mt-0"
                                    name="extras"
                                    type="checkbox"
                                    value="${name}"
                                    data-price="${price}"
                                    ${draft?.extras?.includes(name) ? 'checked' : ''}
                                  >
                                  ${name}
                                </span>
                                <span class="small fw-semibold">${money(price)}</span>
                              </label>
                            </div>
                          `
                        )
                        .join('')}
                    </div>
                  </div>

                  <div class="col-12 d-flex flex-wrap gap-2 pt-2">
                    <button class="ev-btn ev-btn-gold" type="submit">Gửi yêu cầu đặt sự kiện</button>
                    <button class="ev-btn ev-btn-outline" type="submit" name="draft" value="1">Lưu bản nháp</button>
                  </div>
                </form>
              </div>
            </div>

            <aside class="col-12 col-lg-4">
              <div class="ev-panel ev-filter-sticky">
                <img class="w-100 rounded-3 mb-3" style="aspect-ratio: 16 / 10;" src="${esc(ev.image)}" alt="${esc(ev.name)}">
                <h2 class="h5 mb-2">Dự toán chi phí</h2>
                <div class="ev-summary-line ev-summary-total">
                  <span>Tổng tạm tính</span>
                  <strong id="booking-total">${money(draft?.total || pkg?.price || ev.price)}</strong>
                </div>
                <p class="small ev-muted mt-2 mb-0">
                  Mức giá thay đổi tự động theo chủ đề, gói dịch vụ và tiện ích bổ sung bạn chọn.
                </p>
              </div>
            </aside>
          </div>
        </div>
      </section>
    `
  );
}

function currentUser() {
  return data().users.find(
    (user) => user.id === sessionStorage.getItem('eventora-user')
  );
}

function account(tabParam = '') {
  const user = currentUser();
  if (tabParam === 'register' || tabParam === 'login') {
    authTab = tabParam;
  }

  if (user) {
    return (
      pageHead('Tài khoản cá nhân', 'Quản lý thông tin thành viên, bảo mật và lịch sử giao dịch của bạn.') +
      `
        <section class="ev-content">
          <div class="container">
            <div class="row g-4">
              <div class="col-12 col-lg-7">
                <div class="ev-panel">
                  <div class="d-flex flex-wrap justify-content-between align-items-start gap-2 mb-3">
                    <div>
                      <span class="ev-eyebrow mb-1">${esc(user.role)}</span>
                      <h2 class="h4 mb-1">${esc(user.name)}</h2>
                      <p class="ev-muted mb-0">${esc(user.email)}</p>
                    </div>
                    ${storageBadgeHTML(true)}
                  </div>
                  <form data-form="profile" class="row g-3" novalidate>
                    ${field('Họ và tên *', 'name', 'text', user.name, '', 'col-12 col-sm-6')}
                    ${field('Số điện thoại', 'phone', 'tel', user.phone || '', 'placeholder="VD: 0901234567"', 'col-12 col-sm-6')}
                    ${field('Địa chỉ mặc định', 'address', 'text', user.address || '', '', 'col-12')}
                    ${field('Ảnh đại diện (URL)', 'avatar', 'text', user.avatar || '', '', 'col-12')}
                    <div class="col-12 pt-2 border-top">
                      <h3 class="h6 mb-1">Đổi mật khẩu (tùy chọn)</h3>
                      <p class="small ev-muted mb-0">Để trống nếu bạn chỉ muốn cập nhật thông tin hồ sơ.</p>
                    </div>
                    ${field('Mật khẩu hiện tại', 'currentPassword', 'password', '', 'autocomplete="current-password"', 'col-12 col-sm-6')}
                    ${field('Mật khẩu mới (>= 6 ký tự)', 'newPassword', 'password', '', 'autocomplete="new-password"', 'col-12 col-sm-6')}
                    <div class="col-12 d-flex flex-wrap gap-2 pt-1">
                      <button class="ev-btn" type="submit">Cập nhật hồ sơ</button>
                      ${btn('Đăng xuất', 'logout', 'ev-btn ev-btn-outline')}
                    </div>
                  </form>
                </div>
              </div>

              <div class="col-12 col-lg-5 d-flex flex-column gap-4">
                <div class="ev-panel d-grid gap-2">
                  <h3 class="h5 mb-2">Lối tắt tài khoản</h3>
                  ${link('orders', 'Lịch sử đơn hàng & đặt sự kiện', 'ev-btn ev-btn-outline')}
                  ${link('wishlist', 'Danh sách sản phẩm yêu thích', 'ev-btn ev-btn-outline')}
                  ${link('studio/wedding', 'Thiết kế 3D đã lưu', 'ev-btn ev-btn-outline')}
                  <button type="button" class="ev-btn ev-btn-outline" data-act="open-voucher-game">Mở Mini Game Lật Thiệp</button>
                  ${user.role === 'admin' ? link('admin', 'Mở trang Quản trị Admin', 'ev-btn ev-btn-gold') : ''}
                </div>
              </div>

              <div class="col-12" id="account-voucher-wallet">
                ${(() => {
                  const vouchers = typeof getUserVouchers === 'function' ? getUserVouchers() : [];
                  const availableCount = vouchers.filter((v) => v.status !== 'used').length;
                  return `
                    <div class="ev-panel">
                      <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3 pb-2 border-bottom">
                        <div>
                          <span class="ev-eyebrow d-block mb-1">MYSTERY CARD · VOUCHER CỦA BẠN</span>
                          <h3 class="h5 mb-0">
                            Ví ưu đãi (${vouchers.length})
                            ${
                              vouchers.length
                                ? `<span class="small fw-normal ev-muted ms-2">${availableCount} khả dụng · ${vouchers.length - availableCount} đã sử dụng</span>`
                                : ''
                            }
                          </h3>
                        </div>
                        <button type="button" class="ev-btn ev-btn-outline ev-btn-sm" data-act="open-voucher-game">
                          ✦ Rút thêm ưu đãi
                        </button>
                      </div>
                      ${
                        !vouchers.length
                          ? `
                            <div class="ev-wallet-empty text-center py-4">
                              <p class="ev-muted mb-3">Bạn chưa có mã ưu đãi nào trong ví. Hãy mở Mini Game Lật Thiệp để nhận voucher độc quyền đầu tiên!</p>
                              <button type="button" class="ev-btn ev-btn-gold ev-btn-sm" data-act="open-voucher-game">Mở thiệp nhận ưu đãi</button>
                            </div>
                          `
                          : `
                            <div class="ev-voucher-wallet-grid">
                              ${vouchers
                                .map((v) => {
                                  const isUsed = v.status === 'used';
                                  return `
                                    <article class="ev-wallet-card ${isUsed ? 'is-used' : ''}">
                                      <div class="d-flex justify-content-between align-items-start gap-2 mb-1">
                                        <div>
                                          <strong class="d-block">${esc(v.title)}</strong>
                                          <span class="small ev-muted">${esc(v.source || 'Mystery Card')} · Nhận ngày ${esc(v.receivedAt || '')}</span>
                                        </div>
                                        <span class="ev-voucher-status-pill ${isUsed ? 'is-used' : 'is-available'}">
                                          ${isUsed ? 'Đã sử dụng' : 'Khả dụng'}
                                        </span>
                                      </div>
                                      <p class="small ev-muted mb-2 mt-1">${esc(v.description || v.desc || '')}</p>
                                      <div class="ev-voucher-code-box text-center mb-3">${esc(v.code)}</div>
                                      <div class="d-flex gap-2 mt-auto">
                                        <button
                                          type="button"
                                          class="ev-btn ev-btn-outline ev-btn-sm flex-fill"
                                          data-act="copy-voucher:${esc(v.code)}"
                                        >Sao chép</button>
                                        <button
                                          type="button"
                                          class="ev-btn ev-btn-gold ev-btn-sm flex-fill"
                                          data-act="apply-voucher:${esc(v.code)}"
                                          ${isUsed ? 'disabled aria-disabled="true"' : ''}
                                        >${isUsed ? 'Đã sử dụng' : 'Áp dụng ngay'}</button>
                                      </div>
                                    </article>
                                  `;
                                })
                                .join('')}
                            </div>
                          `
                      }
                    </div>
                  `;
                })()}
              </div>
            </div>
          </div>
        </section>
      `
    );
  }

  const isRegister = authTab === 'register';
  const escalatorIds = ['wedding', 'corporate', 'christmas', 'tet', 'garden'];

  return `
    <section class="ev-auth-shell">
      <div class="row g-0">
        <!-- Left Editorial 3D Perspective Escalator / Depth Conveyor -->
        <aside class="col-12 col-lg-6 ev-auth-visual">
          <div id="auth-esc-stage" class="ev-auth-esc-stage" aria-hidden="true">
            ${escalatorIds
              .map((eid, idx) => {
                const ev = eventBy(eid);
                const src = ev?.image || `assets/images/${eid}.svg`;
                const cls = idx === 0 ? 'is-active' : idx === 1 ? 'is-next' : 'is-idle';
                return `
                  <div class="ev-auth-esc-layer ${cls}" data-esc-idx="${idx}">
                    <img src="${esc(src)}" alt="" loading="eager" draggable="false">
                  </div>
                `;
              })
              .join('')}
          </div>

          <div class="ev-auth-visual-top d-flex align-items-center justify-content-between gap-2">
            <a href="#home" class="ev-brand text-white">
              EVENTORA<span class="ev-brand-mark" aria-hidden="true">✦</span>
            </a>
            <a href="#home" class="ev-btn ev-btn-light ev-btn-sm">
              ${glyph('arrowLeft', 15)} Về trang chủ
            </a>
          </div>

          <div id="auth-visual-copy" class="ev-auth-visual-copy py-4">
            ${renderAuthVisualCopyHTML(isRegister)}
          </div>
        </aside>

        <!-- Right Auth Form Panel (Stitch Tabs: Đăng nhập / Đăng ký) -->
        <div class="col-12 col-lg-6 ev-auth-panel">
          <div id="auth-card-host" class="ev-auth-card d-flex flex-column gap-4">
            ${renderAuthCardInnerHTML(isRegister)}
          </div>
        </div>
      </div>
    </section>
  `;
}

function startAuthEscalator3D() {
  clearInterval(authSlideTimer);
  const stage = $('#auth-esc-stage');
  if (!stage) return;
  const layers = Array.from(stage.querySelectorAll?.('.ev-auth-esc-layer') || []);
  if (layers.length < 3) return;

  let activeIdx = 0;
  authSlideTimer = setInterval(() => {
    if (!stage.isConnected) {
      clearInterval(authSlideTimer);
      authSlideTimer = null;
      return;
    }

    const total = layers.length;
    const exitIdx = activeIdx;
    activeIdx = (activeIdx + 1) % total;
    const nextIdx = (activeIdx + 1) % total;

    layers.forEach((layer, i) => {
      if (i !== exitIdx && i !== activeIdx && i !== nextIdx) {
        layer.classList.remove('is-active', 'is-next', 'is-exit');
        layer.classList.add('is-idle');
      }
    });

    const exitLayer = layers[exitIdx];
    const activeLayer = layers[activeIdx];
    const nextLayer = layers[nextIdx];

    // Ảnh cũ thoát sang mép trái & lùi sâu
    exitLayer.classList.remove('is-active', 'is-next', 'is-idle');
    exitLayer.classList.add('is-exit');

    // Ảnh ở tầng chờ cuốn tiến thẳng lên chính diện & nở tràn khung
    activeLayer.classList.remove('is-next', 'is-exit', 'is-idle');
    activeLayer.classList.add('is-active');

    // Ảnh kế tiếp đặt sẵn ở góc phối cảnh xa rồi xuất hiện mượt ở tầng chờ
    nextLayer.classList.remove('is-active', 'is-exit', 'is-next');
    nextLayer.classList.add('is-idle');
    void nextLayer.offsetWidth;
    nextLayer.classList.remove('is-idle');
    nextLayer.classList.add('is-next');
  }, 4600);
}

function renderAuthVisualCopyHTML(isRegister) {
  return `
    <span class="ev-eyebrow" style="color: #FED392;">
      ${isRegister ? 'EVENTORA ATELIER · ĐĂNG KÝ THÀNH VIÊN' : 'EVENTORA ATELIER · THÀNH VIÊN'}
    </span>
    <h1 class="mb-3">
      ${
        isRegister
          ? 'Khởi tạo không gian sự kiện mang dấu ấn riêng của bạn.'
          : 'Lưu giữ bản thiết kế 3D và lịch sử đặt thuê của riêng bạn.'
      }
    </h1>
    <p class="mb-0">
      ${
        isRegister
          ? 'Đăng ký tài khoản để lưu trữ không giới hạn các bản phối cảnh Studio 3D, nhận báo giá thiết bị nhanh và theo dõi lịch giao lắp đặt.'
          : 'Đồng bộ giỏ thiết bị, quản lý dự toán sự kiện theo ngày và nhận tư vấn ưu tiên từ đội ngũ thiết kế không gian EVENTORA.'
      }
    </p>
  `;
}

function renderAuthCardInnerHTML(isRegister) {
  return `
            <div role="tablist" aria-label="Tài khoản EVENTORA" class="ev-auth-tabs">
              <button
                id="tab-login"
                role="tab"
                type="button"
                aria-selected="${!isRegister}"
                aria-controls="panel-login"
                data-act="auth-tab:login"
                class="ev-auth-tab ${!isRegister ? 'is-active' : ''}"
              >
                Đăng nhập
              </button>
              <button
                id="tab-register"
                role="tab"
                type="button"
                aria-selected="${isRegister}"
                aria-controls="panel-register"
                data-act="auth-tab:register"
                class="ev-auth-tab ${isRegister ? 'is-active' : ''}"
              >
                Đăng ký
              </button>
            </div>

            ${
              !isRegister
                ? `
                  <!-- Login Form -->
                  <form id="panel-login" role="tabpanel" aria-labelledby="tab-login" data-form="login" class="d-flex flex-column gap-3" novalidate>
                    <div>
                      <h2 class="h3 font-serif mb-1">Chào mừng trở lại</h2>
                      <p class="ev-muted mb-0">Đăng nhập để tiếp tục tùy biến không gian trong Studio 3D.</p>
                    </div>

                    <div>
                      <label class="form-label" for="login-email">Email</label>
                      <input id="login-email" name="email" type="email" class="form-control" value="demo@eventora.vn" placeholder="minhanh@studio.vn" autocomplete="email">
                      <div class="invalid-feedback" data-err-for="email"></div>
                    </div>

                    <div>
                      <div class="d-flex align-items-center justify-content-between mb-1">
                        <label class="form-label mb-0" for="login-password">Mật khẩu</label>
                        <button type="button" class="btn btn-link btn-sm p-0 text-decoration-none" style="color: var(--ev-accent-text);" data-act="auth-forgot">Quên mật khẩu?</button>
                      </div>
                      <div class="ev-pass-wrap">
                        <input id="login-password" name="password" type="password" class="form-control" value="123456" placeholder="••••••••" autocomplete="current-password">
                        <button type="button" class="ev-pass-toggle" data-act="toggle-pass:login-password" aria-label="Hiện mật khẩu">
                          ${glyph('eye', 18)}
                        </button>
                      </div>
                      <div class="invalid-feedback d-block" data-err-for="password"></div>
                    </div>

                    <button type="submit" class="ev-btn w-100 py-2">Đăng nhập vào EVENTORA</button>

                    <div class="ev-auth-divider my-1">Hoặc tiếp tục với</div>

                    <div class="row g-2">
                      <div class="col-6">
                        <button type="button" class="ev-btn ev-btn-outline w-100" data-act="auth-social:Google">
                          ${glyph('mail', 16)} Google
                        </button>
                      </div>
                      <div class="col-6">
                        <button type="button" class="ev-btn ev-btn-outline w-100" data-act="auth-social:Số điện thoại">
                          ${glyph('phone', 16)} Số điện thoại
                        </button>
                      </div>
                    </div>

                    <div class="ev-panel-subtle p-3 small">
                      <div class="fw-semibold mb-1">Tài khoản trải nghiệm nhanh (nhấn để điền):</div>
                      <div class="d-flex flex-wrap gap-2 mt-2">
                        <button type="button" class="ev-btn ev-btn-outline ev-btn-sm" data-act="auth-demo:demo@eventora.vn">Khách: demo@eventora.vn</button>
                        <button type="button" class="ev-btn ev-btn-outline ev-btn-sm" data-act="auth-demo:admin@eventora.vn">Admin: admin@eventora.vn</button>
                      </div>
                    </div>
                  </form>
                `
                : `
                  <!-- Registration Form -->
                  <form id="panel-register" role="tabpanel" aria-labelledby="tab-register" data-form="register" class="d-flex flex-column gap-3" novalidate>
                    <div>
                      <h2 class="h3 font-serif mb-1">Tạo tài khoản mới</h2>
                      <p class="ev-muted mb-0">Trải nghiệm thiết kế không gian 3D và đặt thuê thiết bị nhanh chóng.</p>
                    </div>

                    <div>
                      <label class="form-label" for="reg-name">Họ và tên</label>
                      <input id="reg-name" name="name" type="text" class="form-control" placeholder="Nguyễn Minh Anh">
                      <div class="invalid-feedback" data-err-for="name"></div>
                    </div>

                    <div class="row g-3">
                      <div class="col-12 col-sm-6">
                        <label class="form-label" for="reg-email">Email</label>
                        <input id="reg-email" name="email" type="email" class="form-control" placeholder="minhanh@studio.vn" autocomplete="email">
                        <div class="invalid-feedback" data-err-for="email"></div>
                      </div>
                      <div class="col-12 col-sm-6">
                        <label class="form-label" for="reg-phone">Số điện thoại</label>
                        <input id="reg-phone" name="phone" type="tel" class="form-control" placeholder="0901 234 567">
                        <div class="invalid-feedback" data-err-for="phone"></div>
                      </div>
                    </div>

                    <div>
                      <label class="form-label" for="reg-address">Địa chỉ giao / lắp đặt thiết bị <span class="text-danger">*</span></label>
                      <input id="reg-address" name="address" type="text" class="form-control" placeholder="Số nhà, đường, phường/xã, quận/huyện, TP..." required autocomplete="street-address">
                      <div class="invalid-feedback" data-err-for="address"></div>
                    </div>

                    <div>
                      <label class="form-label" for="reg-password">Mật khẩu</label>
                      <div class="ev-pass-wrap">
                        <input id="reg-password" name="password" type="password" class="form-control" placeholder="Tối thiểu 6 ký tự" autocomplete="new-password">
                        <button type="button" class="ev-pass-toggle" data-act="toggle-pass:reg-password" aria-label="Hiện mật khẩu">
                          ${glyph('eye', 18)}
                        </button>
                      </div>
                      <div class="invalid-feedback d-block" data-err-for="password"></div>
                    </div>

                    <div>
                      <label class="form-label" for="reg-password-confirm">Xác nhận mật khẩu</label>
                      <div class="ev-pass-wrap">
                        <input id="reg-password-confirm" name="confirmPassword" type="password" class="form-control" placeholder="Nhập lại mật khẩu" autocomplete="new-password">
                        <button type="button" class="ev-pass-toggle" data-act="toggle-pass:reg-password-confirm" aria-label="Hiện mật khẩu">
                          ${glyph('eye', 18)}
                        </button>
                      </div>
                      <div class="invalid-feedback d-block" data-err-for="confirmPassword"></div>
                    </div>

                    <div>
                      <div class="form-check">
                        <input class="form-check-input" type="checkbox" id="reg-terms" name="terms" checked>
                        <label class="form-check-label small ev-muted" for="reg-terms">
                          Tôi đồng ý với <a href="#about" style="color: var(--ev-accent-text);">Điều khoản dịch vụ</a> và <a href="#about" style="color: var(--ev-accent-text);">Chính sách bảo mật</a> của EVENTORA.
                        </label>
                      </div>
                      <div class="invalid-feedback d-block" data-err-for="terms"></div>
                    </div>

                    <button type="submit" class="ev-btn ev-btn-gold w-100 py-2">Hoàn tất đăng ký tài khoản</button>

                    <div class="ev-auth-divider my-1">Hoặc đăng ký nhanh</div>

                    <div class="row g-2">
                      <div class="col-6">
                        <button type="button" class="ev-btn ev-btn-outline w-100" data-act="auth-social:Google">
                          ${glyph('mail', 16)} Google
                        </button>
                      </div>
                      <div class="col-6">
                        <button type="button" class="ev-btn ev-btn-outline w-100" data-act="auth-social:Số điện thoại">
                          ${glyph('phone', 16)} Số điện thoại
                        </button>
                      </div>
                    </div>
                  </form>
                `
            }
  `;
}

function orders() {
  return (
    pageHead('Lịch sử giao dịch', 'Theo dõi các đơn mua phụ kiện, thuê thiết bị và lịch đặt sự kiện.') +
    `
      <section class="ev-content">
        <div class="container d-grid gap-4">
          <div class="ev-panel">
            <h2 class="h5 mb-3">Đơn hàng mua / thuê</h2>
            <div class="table-responsive">
              <table class="table ev-table align-middle mb-0">
                <thead>
                  <tr>
                    <th>Mã</th>
                    <th>Ngày</th>
                    <th>Khách hàng</th>
                    <th>Tổng cộng</th>
                    <th>Trạng thái</th>
                    <th class="text-end">Thao tác</th>
                  </tr>
                </thead>
                <tbody>
                  ${data()
                    .orders.map(
                      (order) => `
                        <tr>
                          <td class="fw-semibold">${esc(order.id)}</td>
                          <td>${esc(order.date)}</td>
                          <td>${esc(order.name)}</td>
                          <td class="ev-price">
                            <div>${money(order.total)}</div>
                            ${
                              Number(order.remainingAmount) > 0
                                ? `<div class="small ev-muted fw-normal">Đã cọc: ${money(order.paidAmount)} · Còn lại: ${money(order.remainingAmount)}</div>`
                                : ''
                            }
                          </td>
                          <td><span class="badge rounded-pill text-bg-secondary">${esc(order.status)}</span></td>
                          <td class="text-end">
                            <div class="d-inline-flex flex-wrap justify-content-end gap-1">
                              ${
                                isOrderPaidForReview(order) && (order.items || []).length
                                  ? renderOrderReviewActionHTML(order, order.items[0].productId)
                                  : ''
                              }
                              ${btn('Chi tiết', 'order:' + order.id, 'ev-btn ev-btn-outline ev-btn-sm')}
                              ${order.status === 'Chờ xác nhận' ? btn('Hủy', 'cancel:orders:' + order.id, 'ev-btn ev-btn-outline ev-btn-sm') : ''}
                            </div>
                          </td>
                        </tr>
                      `
                    )
                    .join('')}
                </tbody>
              </table>
            </div>
          </div>

          <div class="ev-panel">
            <h2 class="h5 mb-3">Đơn đặt sự kiện</h2>
            <div class="table-responsive">
              <table class="table ev-table align-middle mb-0">
                <thead>
                  <tr>
                    <th>Mã</th>
                    <th>Chủ đề</th>
                    <th>Ngày</th>
                    <th>Chi phí</th>
                    <th>Trạng thái</th>
                    <th class="text-end">Thao tác</th>
                  </tr>
                </thead>
                <tbody>
                  ${data()
                    .bookings.map(
                      (item) => `
                        <tr>
                          <td class="fw-semibold">${esc(item.id)}</td>
                          <td>${esc(eventBy(item.event)?.name || item.event)}</td>
                          <td>${esc(item.date)}</td>
                          <td class="ev-price">${money(item.total)}</td>
                          <td><span class="badge rounded-pill text-bg-secondary">${esc(item.status)}</span></td>
                          <td class="text-end">
                            <div class="d-inline-flex gap-1">
                              ${btn('Chi tiết', 'booking-detail:' + item.id, 'ev-btn ev-btn-outline ev-btn-sm')}
                              ${item.status === 'Bản nháp' ? link('booking/' + item.event + '/' + item.id, 'Sửa nháp', 'ev-btn ev-btn-outline ev-btn-sm') : ''}
                              ${['Chờ xác nhận', 'Bản nháp'].includes(item.status) ? btn('Hủy', 'cancel:bookings:' + item.id, 'ev-btn ev-btn-outline ev-btn-sm') : ''}
                            </div>
                          </td>
                        </tr>
                      `
                    )
                    .join('')}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </section>
    `
  );
}

/* --------------------------------------------------------------------------
   ADMIN DASHBOARD & CRUD
   -------------------------------------------------------------------------- */

function admin() {
  return `
    <section class="ev-pagehead">
      <div class="container">
        <div class="d-flex flex-column flex-md-row align-items-md-end justify-content-between gap-3">
          <div>
            <nav aria-label="Breadcrumb">
              <span class="ev-eyebrow mb-2">${link('home', 'EVENTORA')} / Quản trị</span>
            </nav>
            <h1>Admin Dashboard</h1>
            <p>Quản trị sản phẩm, gói dịch vụ, danh mục, lịch thuê, đơn hàng và tài khoản.</p>
          </div>
          <div>${storageBadgeHTML(true)}</div>
        </div>
      </div>
    </section>
    <section class="ev-content">
      <div class="container">
        <div class="row g-4 align-items-start">
          <aside class="col-12 col-lg-3">
            <div class="ev-panel ev-admin-menu">
              <div class="nav flex-column gap-1">
                ${Object.entries(adminNames)
                  .map(
                    ([key, label]) =>
                      `<button type="button" class="nav-link ${key === adminKey ? 'active' : ''}" data-act="admin-tab:${key}">${label}</button>`
                  )
                  .join('')}
              </div>
              <hr>
              <div class="d-grid gap-2">
                ${btn('Xuất bản sao JSON', 'export', 'ev-btn ev-btn-outline ev-btn-sm')}
                <label class="ev-btn ev-btn-outline ev-btn-sm mb-0">
                  Nhập dữ liệu JSON
                  <input id="import-file" type="file" accept=".json" class="d-none">
                </label>
                ${btn('Khôi phục dữ liệu mẫu', 'reset-db', 'ev-btn ev-btn-outline ev-btn-sm')}
              </div>
            </div>
          </aside>

          <section class="col-12 col-lg-9" id="admin-content">
            ${adminContent()}
          </section>
        </div>
      </div>
    </section>
  `;
}

function destroyAdminCharts() {
  Object.keys(adminChartInstances).forEach((key) => {
    try {
      adminChartInstances[key]?.destroy?.();
    } catch {}
    delete adminChartInstances[key];
  });
}

function getOrderRealizedRevenue(order) {
  if (!order || order.status === 'Đã hủy') return 0;
  if (order.paidAmount !== undefined && order.paidAmount !== null && Number.isFinite(Number(order.paidAmount))) {
    return Math.max(0, Number(order.paidAmount));
  }
  const statusStr = String(order.status || '');
  const total = Math.max(0, Number(order.total) || 0);
  if (statusStr.includes('30%') || order.paymentMethod === 'deposit30') {
    return Math.round(total * 0.3);
  }
  if (
    statusStr === 'Hoàn thành' ||
    statusStr === 'Đã thanh toán' ||
    statusStr === 'Đang giao' ||
    statusStr === 'Đã xác nhận'
  ) {
    return total;
  }
  return 0;
}

function computeAdminAnalytics() {
  const store = data();
  const orderList = Array.isArray(store.orders) ? store.orders : [];
  const productsList = Array.isArray(store.products) ? store.products : [];
  const categoriesList = Array.isArray(store.categories) ? store.categories : [];
  const catNameById = Object.fromEntries(categoriesList.map((c) => [c.id, c.name]));

  const activeOrders = orderList.filter((o) => o.status !== 'Đã hủy');
  const realizedRevenue = orderList.reduce((sum, o) => sum + getOrderRealizedRevenue(o), 0);
  const grossOrderValue = activeOrders.reduce((sum, o) => sum + (Number(o.total) || 0), 0);
  const avgOrderValue = activeOrders.length ? Math.round(grossOrderValue / activeOrders.length) : 0;

  // Điểm đánh giá trung bình toàn sàn (có trọng số reviewCount)
  let ratingWeightedSum = 0;
  let totalReviews = 0;
  productsList.forEach((p) => {
    const cnt = Number(p.reviewCount) || 0;
    const rt = Number(p.rating) || 0;
    if (cnt > 0 && rt > 0) {
      ratingWeightedSum += rt * cnt;
      totalReviews += cnt;
    }
  });
  const avgRating = totalReviews > 0 ? (ratingWeightedSum / totalReviews).toFixed(1) : '4.8';

  // 1. Doanh thu thực thu theo 12 tháng (tính cả 100% và cọc 30%)
  const monthlyRevenue = Array.from({ length: 12 }, (_, idx) =>
    orderList
      .filter((o) => Number(String(o.date || '').slice(5, 7)) === idx + 1)
      .reduce((sum, o) => sum + getOrderRealizedRevenue(o), 0)
  );

  // 2. Cơ cấu đơn hàng theo Danh mục / Chủ đề
  const categoryMap = {};
  activeOrders.forEach((o) => {
    const items = Array.isArray(o.items) ? o.items : [];
    if (!items.length) {
      categoryMap['Gói sự kiện'] = (categoryMap['Gói sự kiện'] || 0) + 1;
      return;
    }
    items.forEach((line) => {
      const prod = product(line.productId);
      const label = (prod && (catNameById[prod.category] || prod.category)) || 'Khác';
      categoryMap[label] = (categoryMap[label] || 0) + Math.max(1, Number(line.qty) || 1);
    });
  });
  const categoryEntries = Object.entries(categoryMap)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6);

  // 3. Thống kê Trạng thái đơn hàng
  const statusMap = {};
  orderList.forEach((o) => {
    const st = o.status || 'Chờ xác nhận';
    statusMap[st] = (statusMap[st] || 0) + 1;
  });
  const statusEntries = Object.entries(statusMap);

  // 4. Top 5 sản phẩm được thuê / mua nhiều nhất
  const productCounts = {};
  activeOrders.forEach((o) => {
    (o.items || []).forEach((line) => {
      productCounts[line.productId] = (productCounts[line.productId] || 0) + Math.max(1, Number(line.qty) || 1);
    });
  });
  const topProducts = Object.entries(productCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([pid, qty]) => ({
      id: pid,
      name: product(pid)?.name || pid,
      qty,
    }));

  return {
    orderList,
    realizedRevenue,
    totalOrders: orderList.length,
    avgOrderValue,
    avgRating,
    totalReviews,
    monthlyRevenue,
    categoryEntries,
    statusEntries,
    topProducts,
  };
}

function mountAdminCharts() {
  destroyAdminCharts();
  const user = currentUser();
  if (!user || user.role !== 'admin' || adminKey !== 'dashboard') return;

  const revCanvas = $('#admin-chart-revenue');
  const catCanvas = $('#admin-chart-category');
  const statusCanvas = $('#admin-chart-status');
  const topCanvas = $('#admin-chart-top');
  if (!revCanvas || !catCanvas || !statusCanvas || !topCanvas) return;

  if (typeof window.Chart !== 'function') {
    [revCanvas, catCanvas, statusCanvas, topCanvas].forEach((cv) => {
      const box = cv.parentElement;
      if (box) {
        box.innerHTML =
          '<div class="ev-admin-chart-fallback">Biểu đồ trực quan tạm ẩn ở chế độ Offline (chưa tải được Chart.js). Dữ liệu KPI vẫn được cập nhật đầy đủ.</div>';
      }
    });
    return;
  }

  const stats = computeAdminAnalytics();
  const isDark =
    document.body.classList.contains('dark') ||
    document.documentElement.getAttribute('data-bs-theme') === 'dark';

  const inkColor = isDark ? '#FAF7F2' : '#162620';
  const mutedColor = isDark ? '#C5D1CA' : '#4A5952';
  const gridColor = isDark ? 'rgba(250, 247, 242, 0.12)' : 'rgba(22, 38, 32, 0.09)';
  const tooltipBg = isDark ? 'rgba(13, 24, 19, 0.96)' : 'rgba(22, 38, 32, 0.95)';

  // Bảng 6 màu sáng độ tương phản cao cho Doughnut Chart
  const doughnutPalette = ['#E0B458', '#2E8B6E', '#3B82F6', '#E76F51', '#A855F7', '#F4A261'];
  // Dải 5 màu phân cấp từ Top 1 đến Top 5 sản phẩm
  const top5Palette = ['#D4A345', '#2E8B6E', '#3A9B8F', '#E07A5F', '#5C80BC'];

  const resolveStatusColor = (label) => {
    const s = String(label || '').toLowerCase();
    if (s.includes('30%') || s.includes('cọc')) return '#3B82F6';
    if (s.includes('đã thanh toán')) return '#2E8B6E';
    if (s.includes('hoàn thành')) return '#1F6E58';
    if (s.includes('chờ')) return '#E5A93C';
    if (s.includes('hủy')) return '#E05A47';
    return '#3A9B8F';
  };

  // Plugin gọn nhẹ vẽ trực tiếp con số thống kê trên đỉnh mỗi cột Bar Chart
  const barTopLabelPlugin = {
    id: 'evBarTopLabels',
    afterDatasetsDraw(chart) {
      const { ctx } = chart;
      if (!ctx) return;
      ctx.save();
      ctx.font = '600 12px "Recursive", system-ui, sans-serif';
      ctx.fillStyle = inkColor;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      chart.data.datasets.forEach((dataset, dsIdx) => {
        const meta = chart.getDatasetMeta(dsIdx);
        if (!meta || meta.hidden) return;
        meta.data.forEach((bar, idx) => {
          const val = dataset.data[idx];
          if (val === undefined || val === null) return;
          ctx.fillText(String(val), bar.x, bar.y - 6);
        });
      });
      ctx.restore();
    },
  };

  const commonTooltip = {
    backgroundColor: tooltipBg,
    titleColor: '#FED392',
    bodyColor: '#FAF7F2',
    borderColor: 'rgba(224, 180, 88, 0.55)',
    borderWidth: 1,
    padding: 11,
    cornerRadius: 8,
  };

  // Biểu đồ 1: Line / Area Chart — Tăng trưởng doanh thu thực thu theo tháng
  try {
    const ctx1 = revCanvas.getContext('2d');
    const grad = ctx1.createLinearGradient(0, 0, 0, 260);
    grad.addColorStop(0, 'rgba(224, 180, 88, 0.32)');
    grad.addColorStop(1, 'rgba(224, 180, 88, 0.02)');

    adminChartInstances.revenue = new window.Chart(ctx1, {
      type: 'line',
      data: {
        labels: ['T1', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'T8', 'T9', 'T10', 'T11', 'T12'],
        datasets: [
          {
            label: 'Doanh thu thực thu',
            data: stats.monthlyRevenue,
            borderColor: '#D4A03E',
            backgroundColor: grad,
            borderWidth: 3.5,
            fill: true,
            tension: 0.36,
            pointRadius: 5,
            pointHoverRadius: 7,
            pointBackgroundColor: '#162620',
            pointBorderColor: '#E0B458',
            pointBorderWidth: 2.5,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            ...commonTooltip,
            callbacks: {
              label: (ctx) => ` Thực thu: ${money(ctx.parsed.y || 0)}`,
            },
          },
        },
        scales: {
          x: {
            grid: { display: false },
            ticks: { color: mutedColor, font: { size: 11, weight: '500' } },
          },
          y: {
            beginAtZero: true,
            grid: { color: gridColor },
            ticks: {
              color: mutedColor,
              font: { size: 11 },
              callback: (v) => (v >= 1e6 ? `${(v / 1e6).toFixed(1)}tr` : v >= 1e3 ? `${Math.round(v / 1e3)}k` : v),
            },
          },
        },
      },
    });
  } catch {}

  // Biểu đồ 2: Doughnut Chart — Cơ cấu đơn hàng theo Danh mục (6 màu sáng tương phản cao)
  try {
    const catLabels = stats.categoryEntries.length ? stats.categoryEntries.map((x) => x[0]) : ['Chưa có dữ liệu'];
    const catValues = stats.categoryEntries.length ? stats.categoryEntries.map((x) => x[1]) : [1];
    adminChartInstances.category = new window.Chart(catCanvas.getContext('2d'), {
      type: 'doughnut',
      data: {
        labels: catLabels,
        datasets: [
          {
            data: catValues,
            backgroundColor: catLabels.map((_, idx) => doughnutPalette[idx % doughnutPalette.length]),
            borderColor: isDark ? '#182A23' : '#FFFFFF',
            borderWidth: 3,
            hoverOffset: 10,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: '60%',
        plugins: {
          legend: {
            position: 'bottom',
            labels: {
              color: inkColor,
              boxWidth: 11,
              boxHeight: 11,
              usePointStyle: true,
              padding: 12,
              font: { size: 11.5, weight: '500' },
            },
          },
          tooltip: {
            ...commonTooltip,
            callbacks: {
              label: (ctx) => ` ${ctx.label}: ${ctx.parsed} lượt`,
            },
          },
        },
      },
    });
  } catch {}

  // Biểu đồ 3A: Bar Chart — Trạng thái đơn hàng (màu trực quan theo trạng thái)
  try {
    const stLabels = stats.statusEntries.length ? stats.statusEntries.map((x) => x[0]) : ['Chưa có đơn'];
    const stValues = stats.statusEntries.length ? stats.statusEntries.map((x) => x[1]) : [0];
    adminChartInstances.status = new window.Chart(statusCanvas.getContext('2d'), {
      type: 'bar',
      data: {
        labels: stLabels,
        datasets: [
          {
            label: 'Số đơn hàng',
            data: stValues,
            backgroundColor: stLabels.map(resolveStatusColor),
            borderRadius: 8,
            maxBarThickness: 44,
          },
        ],
      },
      plugins: [barTopLabelPlugin],
      options: {
        responsive: true,
        maintainAspectRatio: false,
        layout: { padding: { top: 20 } },
        plugins: {
          legend: { display: false },
          tooltip: {
            ...commonTooltip,
            callbacks: {
              label: (ctx) => ` ${ctx.parsed.y} đơn hàng`,
            },
          },
        },
        scales: {
          x: {
            grid: { display: false },
            ticks: { color: mutedColor, font: { size: 11, weight: '500' } },
          },
          y: {
            beginAtZero: true,
            grid: { color: gridColor },
            ticks: { color: mutedColor, stepSize: 1, precision: 0, font: { size: 11 } },
          },
        },
      },
    });
  } catch {}

  // Biểu đồ 3B: Bar Chart — Top 5 sản phẩm thuê/mua nhiều nhất (5 màu phân cấp + số trên đỉnh cột)
  try {
    const topLabels = stats.topProducts.length
      ? stats.topProducts.map((p) => (p.name.length > 22 ? p.name.slice(0, 21) + '…' : p.name))
      : ['Chưa có dữ liệu'];
    const topValues = stats.topProducts.length ? stats.topProducts.map((p) => p.qty) : [0];
    adminChartInstances.top = new window.Chart(topCanvas.getContext('2d'), {
      type: 'bar',
      data: {
        labels: topLabels,
        datasets: [
          {
            label: 'Số lượt thuê / mua',
            data: topValues,
            backgroundColor: topLabels.map((_, idx) => top5Palette[idx % top5Palette.length]),
            hoverBackgroundColor: '#E0B458',
            borderRadius: 8,
            maxBarThickness: 40,
          },
        ],
      },
      plugins: [barTopLabelPlugin],
      options: {
        responsive: true,
        maintainAspectRatio: false,
        layout: { padding: { top: 20 } },
        plugins: {
          legend: { display: false },
          tooltip: {
            ...commonTooltip,
            callbacks: {
              label: (ctx) => ` ${ctx.parsed.y} lượt đặt`,
            },
          },
        },
        scales: {
          x: {
            grid: { display: false },
            ticks: { color: mutedColor, font: { size: 11 } },
          },
          y: {
            beginAtZero: true,
            grid: { color: gridColor },
            ticks: { color: mutedColor, stepSize: 1, precision: 0, font: { size: 11 } },
          },
        },
      },
    });
  } catch {}
}

function adminContent() {
  if (adminKey === 'dashboard') {
    const stats = computeAdminAnalytics();
    const orderList = stats.orderList;

    return `
      <div class="row row-cols-1 row-cols-sm-2 row-cols-xl-4 g-3 mb-4">
        ${[
          ['Tổng doanh thu thực thu', money(stats.realizedRevenue), 'Tính cả 100% & cọc 30%'],
          ['Tổng số đơn hàng', stats.totalOrders, `${data().bookings.length} lịch đặt sự kiện`],
          ['Giá trị trung bình / đơn', money(stats.avgOrderValue), 'Trên các đơn hợp lệ'],
          ['Đánh giá trung bình sàn', `★ ${stats.avgRating} / 5.0`, `${stats.totalReviews} lượt đánh giá`],
        ]
          .map(
            ([label, value, sub]) => `
              <div class="col">
                <div class="ev-panel ev-admin-kpi-card h-100">
                  <span class="ev-admin-kpi-label">${label}</span>
                  <strong class="ev-admin-kpi-value">${value}</strong>
                  <span class="ev-admin-kpi-sub">${sub}</span>
                </div>
              </div>
            `
          )
          .join('')}
      </div>

      <div class="row g-4 mb-4">
        <div class="col-12 col-lg-8">
          <div class="ev-panel ev-admin-chart-card">
            <div class="ev-admin-chart-head">
              <div>
                <span class="ev-eyebrow d-block mb-1">Biểu đồ tăng trưởng</span>
                <h3 class="ev-admin-chart-title">Doanh thu thực thu theo tháng</h3>
              </div>
              <span class="ev-admin-chart-badge">VNĐ · 100% &amp; Cọc 30%</span>
            </div>
            <div class="ev-admin-chart-box">
              <canvas id="admin-chart-revenue" aria-label="Biểu đồ doanh thu theo tháng"></canvas>
            </div>
          </div>
        </div>

        <div class="col-12 col-lg-4">
          <div class="ev-panel ev-admin-chart-card">
            <div class="ev-admin-chart-head">
              <div>
                <span class="ev-eyebrow d-block mb-1">Phân bổ nhu cầu</span>
                <h3 class="ev-admin-chart-title">Cơ cấu theo danh mục</h3>
              </div>
            </div>
            <div class="ev-admin-chart-box">
              <canvas id="admin-chart-category" aria-label="Biểu đồ cơ cấu đơn hàng theo danh mục"></canvas>
            </div>
          </div>
        </div>
      </div>

      <div class="row g-4 mb-4">
        <div class="col-12 col-lg-5">
          <div class="ev-panel ev-admin-chart-card">
            <div class="ev-admin-chart-head">
              <div>
                <span class="ev-eyebrow d-block mb-1">Vận hành đơn hàng</span>
                <h3 class="ev-admin-chart-title">Trạng thái đơn hàng</h3>
              </div>
            </div>
            <div class="ev-admin-chart-box ev-admin-chart-box-sm">
              <canvas id="admin-chart-status" aria-label="Biểu đồ trạng thái đơn hàng"></canvas>
            </div>
          </div>
        </div>

        <div class="col-12 col-lg-7">
          <div class="ev-panel ev-admin-chart-card">
            <div class="ev-admin-chart-head">
              <div>
                <span class="ev-eyebrow d-block mb-1">Hiệu suất danh mục</span>
                <h3 class="ev-admin-chart-title">Top 5 sản phẩm thuê &amp; mua nhiều nhất</h3>
              </div>
            </div>
            <div class="ev-admin-chart-box ev-admin-chart-box-sm">
              <canvas id="admin-chart-top" aria-label="Biểu đồ top 5 sản phẩm phổ biến"></canvas>
            </div>
          </div>
        </div>
      </div>

      <div class="ev-panel">
        <h3 class="h6 mb-2">Lịch thuê thiết bị đang hoạt động</h3>
        ${
          orderList
            .flatMap((o) =>
              (o.items || [])
                .filter((l) => l.mode === 'rent' && l.start)
                .map(
                  (l) =>
                    `<p class="small ev-muted mb-1">${esc(product(l.productId)?.name)}: ${esc(l.start)} → ${esc(l.end)} · <strong>${esc(o.status)}</strong></p>`
                )
            )
            .join('') || '<p class="small ev-muted mb-0">Chưa có lịch thuê có ngày cụ thể.</p>'
        }
      </div>
    `;
  }

  const key = adminKey === 'rentals' ? 'products' : adminKey;
  const list = data()[key].filter(
    (item) =>
      (adminKey !== 'rentals' || item.mode === 'rent') &&
      JSON.stringify(item).toLowerCase().includes(adminQuery.toLowerCase())
  );

  const visibleFields = Object.keys(schema[key]).slice(0, 5);
  const pages = Math.max(1, Math.ceil(list.length / 10));
  adminPage = Math.min(adminPage, pages);
  const rows = list.slice((adminPage - 1) * 10, adminPage * 10);

  return `
    <div class="ev-panel">
      <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
        <h2 class="h5 mb-0">${adminNames[adminKey]} <span class="badge rounded-pill text-bg-secondary">${list.length}</span></h2>
        ${btn('+ Thêm mới', 'admin-edit:' + key + ':', 'ev-btn ev-btn-gold ev-btn-sm')}
      </div>

      <form data-form="admin-search" class="d-flex flex-wrap gap-2 mb-3" novalidate>
        <input class="form-control flex-grow-1" style="min-width: 180px;" name="q" placeholder="Tìm nhanh dữ liệu..." value="${esc(adminQuery)}">
        <button class="ev-btn ev-btn-outline ev-btn-sm" type="submit">Tìm</button>
        ${btn('Sắp xếp A–Z', 'admin-sort:' + key, 'ev-btn ev-btn-outline ev-btn-sm')}
      </form>

      <div class="table-responsive">
        <table class="table ev-table align-middle mb-0">
          <thead>
            <tr>
              <th>Mã</th>
              ${visibleFields.map((f) => `<th>${fieldNames[f] || f}</th>`).join('')}
              <th class="text-end">Thao tác</th>
            </tr>
          </thead>
          <tbody>
            ${rows
              .map(
                (item) => `
                  <tr>
                    <td class="fw-semibold">${esc(item.id)}</td>
                    ${visibleFields
                      .map((f) => {
                        const raw = Array.isArray(item[f])
                          ? JSON.stringify(item[f])
                          : item[f] ?? '';
                        const text = String(raw).trim();
                        if (key === 'users' && f === 'address') {
                          return `<td class="ev-admin-address-cell" style="min-width: 200px; white-space: normal;">${
                            text
                              ? esc(text)
                              : '<span class="ev-muted fst-italic">Chưa cập nhật</span>'
                          }</td>`;
                        }
                        return `<td>${esc(text.slice(0, 42))}</td>`;
                      })
                      .join('')}
                    <td class="text-end">
                      <div class="d-inline-flex gap-1">
                        ${btn('Sửa', 'admin-edit:' + key + ':' + item.id, 'ev-btn ev-btn-outline ev-btn-sm')}
                        ${btn('Xóa', 'admin-delete:' + key + ':' + item.id, 'ev-btn ev-btn-outline ev-btn-sm')}
                      </div>
                    </td>
                  </tr>
                `
              )
              .join('')}
          </tbody>
        </table>
      </div>

      ${
        pages > 1
          ? `
            <nav aria-label="Phân trang quản trị" class="mt-3">
              <ul class="pagination justify-content-center ev-pagination mb-0">
                ${Array.from({ length: pages }, (_, idx) => {
                  const p = idx + 1;
                  return `
                    <li class="page-item ${adminPage === p ? 'active' : ''}">
                      <button type="button" class="page-link" data-act="admin-page:${p}">${p}</button>
                    </li>
                  `;
                }).join('')}
              </ul>
            </nav>
          `
          : ''
      }
    </div>
  `;
}

function adminField(fieldKey, fieldType, val) {
  const label = fieldNames[fieldKey] || fieldKey;

  if (fieldType === 'textarea' || fieldType === 'json') {
    return area(
      label,
      fieldKey,
      fieldType === 'json' ? JSON.stringify(val ?? []) : val || ''
    );
  }

  const selectOptions = {
    category: data().categories.map((c) => c.name),
    mode: [
      ['buy', 'Mua'],
      ['rent', 'Thuê'],
    ],
    tier: ['Basic', 'Premium', 'Luxury'],
    event: data().events.map((e) => [e.id, e.name]),
    product: data().products.map((p) => [p.id, p.name]),
    role: [
      ['customer', 'Khách'],
      ['admin', 'Admin'],
    ],
    status: statusList,
  };

  if (selectOptions[fieldType]) {
    return select(label, fieldKey, selectOptions[fieldType], val);
  }

  let extra = '';
  if (fieldType === 'number') {
    const step = fieldKey === 'rating' ? '0.1' : '1';
    const maxAttr =
      fieldKey === 'percent' ? 'max="100"' : fieldKey === 'rating' ? 'max="5"' : '';
    extra = `min="0" step="${step}" ${maxAttr}`;
  }

  const defaultVal =
    val ?? (fieldType === 'color' ? '#182822' : '');

  return field(label, fieldKey, fieldType, defaultVal, extra);
}

function showAdminEditor(key, id) {
  const existing = data()[key].find((item) => item.id === id) || {};
  const formFields = Object.entries(schema[key])
    .map(([fieldKey, fieldType]) =>
      adminField(
        fieldKey,
        fieldType,
        existing[fieldKey] ??
          (adminKey === 'rentals' && fieldKey === 'mode' ? 'rent' : undefined)
      )
    )
    .join('');

  openModal(
    `
      <form
        data-form="admin-save"
        data-key="${esc(key)}"
        data-id="${esc(id)}"
        class="row g-3"
        novalidate
      >
        ${formFields}
        <div class="col-12 pt-2">
          <button class="ev-btn ev-btn-gold w-100" type="submit">Lưu dữ liệu</button>
        </div>
      </form>
    `,
    `${id ? 'Chỉnh sửa' : 'Thêm mới'} · ${adminNames[key]}`,
    'modal-lg'
  );
}

/* --------------------------------------------------------------------------
   7. BỘ ĐỊNH TUYẾN SPA & TẢI STUDIO 3D
   -------------------------------------------------------------------------- */

function aboutPage() {
  const faqs = [
    [
      'Thuê thiết bị tại EVENTORA được tính chi phí như thế nào?',
      'Chi phí thuê = Đơn giá theo ngày × Số lượng × Số ngày thuê (thuê trong ngày tính 1 ngày, ngày trả phải lớn hơn hoặc bằng ngày nhận). Hệ thống tự động kiểm tra số lượng khả dụng theo khoảng ngày đã chọn.',
    ],
    [
      'Tôi có thể tự sắp đặt không gian sự kiện trước khi đặt không?',
      'Có. Studio 3D WebGL cho phép bạn xoay góc nhìn 360°, thêm hoặc di chuyển từng vật dụng, đổi màu tường/sàn/ánh sáng, chụp ảnh PNG và đưa thẳng các vật dụng liên kết vào giỏ hàng.',
    ],
    [
      'Các mã giảm giá áp dụng theo điều kiện nào?',
      'Bạn có thể nhập mã không phân biệt chữ hoa/thường tại Giỏ hàng (VD: EVENT10 giảm 10%, WELCOME5 giảm 5%, TET15 cho đơn từ 1.000.000₫, NOEL20 cho đơn từ 2.000.000₫).',
    ],
    [
      'Dữ liệu đơn hàng và thiết kế được lưu ở đâu?',
      'Toàn bộ dữ liệu được lưu an toàn ngay tại LocalStorage của trình duyệt và hỗ trợ xuất/nhập bản sao JSON trong trang Quản trị.',
    ],
  ];

  return (
    pageHead('Về EVENTORA', 'Make every moment extraordinary — Nền tảng tổ chức sự kiện và mô phỏng không gian 3D.') +
    `
      <section class="ev-content">
        <div class="container">
          <div class="row g-5 align-items-center mb-5">
            <div class="col-12 col-lg-6">
              <img class="ev-about-arch" src="assets/images/wedding.svg" alt="Không gian tiệc cưới EVENTORA">
            </div>
            <div class="col-12 col-lg-6">
              <span class="ev-eyebrow">Our Story</span>
              <h2 class="mb-3">Đam mê trong từng chi tiết không gian.</h2>
              <p class="ev-muted mb-4">
                EVENTORA được xây dựng nhằm tối ưu hóa hành trình chuẩn bị sự kiện: từ tìm kiếm cảm hứng theo 15 chủ đề, mua sắm phụ kiện, thuê thiết bị minh bạch cho đến trải nghiệm trực quan trong Studio 3D.
              </p>
              ${link('events', 'Khám phá bộ sưu tập chủ đề', 'ev-btn ev-btn-gold')}
            </div>
          </div>

          <div class="pt-4">
            ${sectionHead('Giải đáp nhanh', 'Câu hỏi thường gặp')}
            <div class="accordion ev-accordion" id="faqAccordion">
              ${faqs
                .map(
                  ([question, answer], idx) => `
                    <div class="accordion-item">
                      <h3 class="accordion-header" id="faqHead${idx}">
                        <button
                          class="accordion-button ${idx === 0 ? '' : 'collapsed'}"
                          type="button"
                          data-bs-toggle="collapse"
                          data-bs-target="#faqBody${idx}"
                          aria-expanded="${idx === 0 ? 'true' : 'false'}"
                          aria-controls="faqBody${idx}"
                        >
                          ${question}
                        </button>
                      </h3>
                      <div
                        id="faqBody${idx}"
                        class="accordion-collapse collapse ${idx === 0 ? 'show' : ''}"
                        aria-labelledby="faqHead${idx}"
                        data-bs-parent="#faqAccordion"
                      >
                        <div class="accordion-body ev-muted">${answer}</div>
                      </div>
                    </div>
                  `
                )
                .join('')}
            </div>
          </div>
        </div>
      </section>
    `
  );
}

function buildRouteHTML(route, id, sub) {
  const store = data();

  switch (route) {
    case 'home':
      return home();

    case 'shop':
      return shop();

    case 'product': {
      const p = product(id);
      if (p) {
        store.recent = [id, ...store.recent.filter((x) => x !== id)].slice(0, 12);
        DB.save();
      }
      return `
        <section class="ev-content">
          <div class="container">
            <nav aria-label="Đường dẫn" class="ev-eyebrow mb-4">
              ${link('home', 'Trang chủ')} &nbsp;/&nbsp; ${link('shop', 'Cửa hàng')} &nbsp;/&nbsp; <span class="text-body">${esc(p?.name || 'Chi tiết sản phẩm')}</span>
            </nav>
            ${productDetail(p)}
            ${
              p
                ? `
                  <div class="mt-5 pt-5 border-top">
                    ${sectionHead('Khám phá thêm', 'Sản phẩm cùng danh mục', '', link('shop', 'Xem tất cả', 'ev-btn ev-btn-outline ev-btn-sm'))}
                    <div class="row row-cols-1 row-cols-sm-2 row-cols-lg-4 g-4 mb-5">
                      ${getRelatedProducts(p, 4)
                        .map(card)
                        .join('')}
                    </div>
                    ${sectionHead('Gần đây', 'Sản phẩm bạn vừa xem')}
                    <div class="row row-cols-1 row-cols-sm-2 row-cols-lg-4 g-4">
                      ${store.recent.slice(0, 4).map(product).filter(Boolean).map(card).join('')}
                    </div>
                  </div>
                `
                : ''
            }
          </div>
        </section>
      `;
    }

    case 'events':
      return eventsCollectionPage(store);

    case 'event':
      return eventDetail(eventBy(id));

    case 'studio':
      return (
        pageHead('Event Studio 3D', 'Thiết kế không gian trực quan bằng đồ họa WebGL 3D, tùy biến từng vật dụng và ánh sáng.') +
        `<section class="ev-content"><div class="container" id="studio-root"></div></section>`
      );

    case 'services':
      return (
        pageHead('Dịch vụ tổ chức sự kiện', 'Từ lên ý tưởng, trang trí không gian đến điều phối thiết bị âm thanh ánh sáng.') +
        `
          <section class="ev-content">
            <div class="container">
              <div class="row row-cols-1 row-cols-md-2 row-cols-lg-3 g-4">
                ${store.services
                  .map(
                    (service) => `
                      <div class="col">
                        <article class="card ev-card h-100">
                          <div class="service-photo">
                            <img loading="lazy" src="${esc(service.image)}" alt="${esc(service.name)}">
                          </div>
                          <div class="card-body d-flex flex-column gap-2 p-4">
                            <h3 class="h5 mb-0">${esc(service.name)}</h3>
                            <p class="ev-muted small flex-grow-1 mb-0">${esc(service.description)}</p>
                            <p class="ev-price fs-5 mt-2 mb-2">Từ ${money(service.price)}</p>
                            ${link('booking/' + (store.events.find((e) => e.name === service.name)?.id || ''), 'Đặt lịch dịch vụ', 'ev-btn w-100')}
                          </div>
                        </article>
                      </div>
                    `
                  )
                  .join('')}
              </div>
            </div>
          </section>
        `
      );

    case 'packages':
      return (
        pageHead('Gói tổ chức sự kiện', 'Lựa chọn linh hoạt theo quy mô và ngân sách của bạn.') +
        `<section class="ev-content"><div class="container"><div class="row row-cols-1 row-cols-md-2 row-cols-lg-3 g-4">${store.packages.map(packageCard).join('')}</div></div></section>`
      );

    case 'cart':
      return cart();

    case 'checkout':
      return checkout();

    case 'booking':
      return booking(id, sub);

    case 'account':
      return account(id);

    case 'orders':
      return orders();

    case 'wishlist':
      return (
        pageHead('Danh sách yêu thích') +
        `<section class="ev-content"><div class="container">${
          store.wishlist.length
            ? `<div class="row row-cols-1 row-cols-sm-2 row-cols-lg-4 g-4">${store.wishlist.map(product).filter(Boolean).map(card).join('')}</div>`
            : empty('Danh sách yêu thích đang trống', 'home', 'Khám phá cửa hàng')
        }</div></section>`
      );

    case 'compare': {
      const list = getCompareIds().map(product).filter(Boolean);
      return (
        pageHead('So sánh sản phẩm', `Đối chiếu thông số, đơn giá và tồn kho tối đa ${MAX_COMPARE} sản phẩm.`) +
        `<section class="ev-content"><div class="container"><div class="ev-panel">${renderCompareTableHTML(list)}</div></div></section>`
      );
    }

    case 'blog':
      return (
        pageHead('Event Journal', 'Cảm hứng trang trí và cẩm nang tổ chức sự kiện.') +
        `<section class="ev-content"><div class="container"><div class="row row-cols-1 row-cols-md-2 row-cols-lg-3 g-4">${store.blogs.map(blogCard).join('')}</div></div></section>`
      );

    case 'article': {
      const article = store.blogs.find((b) => b.id === id);
      return article
        ? pageHead(article.name) +
            `
              <section class="ev-content">
                <div class="container">
                  <div class="row g-4 align-items-center">
                    <div class="col-12 col-lg-6">
                      <img class="ev-detail-img" src="${esc(article.image)}" alt="${esc(article.name)}">
                    </div>
                    <div class="col-12 col-lg-6">
                      <span class="ev-eyebrow">Event Journal</span>
                      <p class="lead ev-muted mb-4">${esc(article.description)}</p>
                      ${link('blog', 'Quay lại Event Journal', 'ev-btn ev-btn-outline')}
                    </div>
                  </div>
                </div>
              </section>
            `
        : pageHead('Không tìm thấy bài viết');
    }

    case 'contact':
      return (
        pageHead('Liên hệ tư vấn', 'Chia sẻ ý tưởng sự kiện của bạn cùng đội ngũ EVENTORA.') +
        `
          <section class="ev-content">
            <div class="container">
              <div class="row g-4 align-items-start">
                <div class="col-12 col-lg-7">
                  <div class="ev-panel">
                    <h2 class="h5 mb-3">Gửi yêu cầu tư vấn</h2>
                    ${contactForm()}
                  </div>
                </div>
                <div class="col-12 col-lg-5">
                  <div class="ev-panel ev-contact-studio-card">
                    <span class="ev-eyebrow d-block mb-1">Showroom &amp; Tư vấn trực tiếp</span>
                    <h2 class="h5 mb-3">EVENTORA Studio</h2>
                    <ul class="ev-contact-studio-list list-unstyled mb-3">
                      <li>
                        <span class="ev-contact-label">Địa chỉ</span>
                        <a
                          class="ev-contact-link"
                          href="https://www.google.com/maps/search/?api=1&query=TP.+H%E1%BB%93+Ch%C3%AD+Minh"
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          TP. Hồ Chí Minh · Showroom EVENTORA Atelier ↗
                        </a>
                      </li>
                      <li>
                        <span class="ev-contact-label">Email</span>
                        <a class="ev-contact-link" href="mailto:hello@eventora.example">hello@eventora.example</a>
                      </li>
                      <li>
                        <span class="ev-contact-label">Hotline</span>
                        <span>
                          <a class="ev-contact-link" href="tel:0901234567">0901 234 567</a>
                          <span class="ev-muted small ms-1">(08:00 – 21:00)</span>
                        </span>
                      </li>
                    </ul>
                    <div class="ev-contact-map-wrap">
                      <iframe
                        class="ev-contact-map-frame"
                        title="Bản đồ EVENTORA Studio TP. Hồ Chí Minh"
                        src="https://maps.google.com/maps?q=TP.%20H%E1%BB%93%20Ch%C3%AD%20Minh&t=&z=14&ie=UTF8&iwloc=&output=embed"
                        width="100%"
                        height="260"
                        loading="lazy"
                        referrerpolicy="no-referrer-when-downgrade"
                        allowfullscreen
                      ></iframe>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>
        `
      );

    case 'about':
      return aboutPage();

    case 'calendar':
      return (
        pageHead('Lịch sự kiện', 'Danh sách các lịch đặt sự kiện sắp tới theo mốc thời gian.') +
        `
          <section class="ev-content">
            <div class="container">
              <div class="row row-cols-1 row-cols-md-2 row-cols-lg-3 g-4">
                ${store.bookings
                  .slice()
                  .sort((a, b) => String(a.date).localeCompare(String(b.date)))
                  .map(
                    (b) => `
                      <div class="col">
                        <div class="ev-panel h-100">
                          <span class="ev-eyebrow">${esc(b.date)}</span>
                          <h3 class="h5 mb-1">${esc(eventBy(b.event)?.name || b.event)}</h3>
                          <p class="ev-muted small mb-0">${esc(b.status)} · ${esc(b.guests)} khách · ${esc(b.location || 'TP.HCM')}</p>
                        </div>
                      </div>
                    `
                  )
                  .join('')}
              </div>
            </div>
          </section>
        `
      );

    case 'admin':
      return admin();

    default:
      return (
        pageHead('404 — Không tìm thấy trang', 'Đường dẫn bạn truy cập không tồn tại hoặc đã thay đổi.') +
        `<section class="ev-content"><div class="container">${link('home', 'Quay về trang chủ', 'ev-btn ev-btn-gold')}</div></section>`
      );
  }
}

const PROTECTED_ROUTES = new Set(['orders', 'profile', 'admin', 'dashboard']);

function openQuickLoginModal() {
  openModal(
    `
      <p class="small ev-muted mb-3">
        Vui lòng đăng nhập để xem lịch sử đơn hàng, hồ sơ tài khoản hoặc khu vực quản trị của bạn.
      </p>
      <form data-form="login" class="d-grid gap-3" novalidate>
        <div>
          <label class="form-label" for="quick-login-email">Email</label>
          <input id="quick-login-email" name="email" type="email" class="form-control" value="demo@eventora.vn" autocomplete="email" required>
        </div>
        <div>
          <label class="form-label" for="quick-login-pass">Mật khẩu</label>
          <input id="quick-login-pass" name="password" type="password" class="form-control" value="123456" autocomplete="current-password" required>
        </div>
        <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 pt-1">
          <a href="#account/register" class="small" data-act="close">Chưa có tài khoản? Đăng ký ngay</a>
          <div class="d-flex gap-2">
            <button type="button" class="ev-btn ev-btn-outline ev-btn-sm" data-act="close">Đóng</button>
            <button type="submit" class="ev-btn ev-btn-gold ev-btn-sm">Đăng nhập</button>
          </div>
        </div>
      </form>
    `,
    'Yêu cầu đăng nhập',
    'modal-md'
  );
}

function render(scroll = true) {
  let [route, id, sub] = (location.hash.slice(1) || 'home').split('/');
  let blockedProtectedRoute = false;

  // Route Auth Guard: chặn truy cập trang riêng tư khi chưa đăng nhập (kể cả bấm Back sau khi đăng xuất)
  if (PROTECTED_ROUTES.has(route) && !currentUser()) {
    blockedProtectedRoute = true;
    route = 'home';
    id = '';
    sub = '';
    try {
      if (window.history && typeof window.history.replaceState === 'function') {
        window.history.replaceState(null, '', '#home');
      } else {
        location.hash = '#home';
      }
    } catch {
      // Bỏ qua trên môi trường không hỗ trợ replaceState
    }
  }

  // Đổi chủ đề bên trong Studio 3D: cập nhật trực tiếp Three.js, KHÔNG chạy Curtain Wipe, KHÔNG reset vị trí cuộn
  if (
    currentPrimaryRoute === 'studio' &&
    route === 'studio' &&
    typeof window.__activeStudioSwitchTheme === 'function' &&
    $('#studio-root')?.isConnected
  ) {
    window.__activeStudioSwitchTheme(id);
    return;
  }

  const isDifferentPrimaryRoute = Boolean(
    currentPrimaryRoute && currentPrimaryRoute !== route
  );
  currentPrimaryRoute = route;

  clearInterval(heroTimer);
  clearInterval(authSlideTimer);
  authSlideTimer = null;
  if (studioCleanup) {
    studioCleanup();
    studioCleanup = null;
  }
  if (homeStageCleanup) {
    homeStageCleanup();
    homeStageCleanup = null;
  }
  if (homeScrollyCleanup) {
    homeScrollyCleanup();
    homeScrollyCleanup = null;
  }
  if (homeParallaxCleanup) {
    homeParallaxCleanup();
    homeParallaxCleanup = null;
  }
  destroyAdminCharts();
  if (typeof window.clearStudioPageTheme === 'function') {
    window.clearStudioPageTheme();
  }
  closeModal();
  closeAllOffcanvas();
  closeSidebarSubmenu();

  if (route === 'home') {
    document.body.classList.add('on-home');
  } else {
    document.body.classList.remove('on-home');
  }

  if (route === 'account' && !currentUser()) {
    document.body.classList.add('on-auth');
  } else {
    document.body.classList.remove('on-auth');
  }

  refreshHeader();
  footer();

  const html = buildRouteHTML(route, id, sub);

  const commitDOM = () => {
    app.innerHTML = html;
    document.title = (paths[route] || 'EVENTORA') + ' | EVENTORA';
    if (scroll) {
      window.scrollTo(0, 0);
    }
    syncNavbarScroll();
    renderCompareBar();
    syncGiftFab();
    window.refreshScrollReveals?.();
    window.refreshProEffects?.();
    window.syncScrollProgressUI?.();

    if (route === 'home') {
      heroIndex = 0;
      try {
        const scrollyHost = $('#home-scrollytelling');
        if (scrollyHost && typeof window.mountHomeScrollytelling3D === 'function') {
          homeScrollyCleanup = window.mountHomeScrollytelling3D(scrollyHost);
        }
      } catch (err) {
        console.warn('Scrollytelling 3D error:', err);
      }
      try {
        if (typeof window.initHomeEditorialParallax === 'function') {
          homeParallaxCleanup = window.initHomeEditorialParallax();
        }
      } catch {}
      try {
        const stageHost = $('#home-stage-3d');
        if (stageHost && typeof window.mountHomeStage === 'function') {
          homeStageCleanup = window.mountHomeStage(stageHost);
        }
      } catch (err) {
        console.warn('Home Studio 3D error:', err);
      }
    }

    if (route === 'account' && !currentUser()) {
      startAuthEscalator3D();
    }

    if (route === 'admin' && adminKey === 'dashboard') {
      mountAdminCharts();
    }

    if (route === 'studio') {
      const root = $('#studio-root');
      loadStudio()
        .then(() => {
          if (root?.isConnected && typeof window.mountStudio === 'function') {
            studioCleanup = window.mountStudio(
              root,
              eventBy(id) || data().events[0]
            );
          }
        })
        .catch((err) => {
          if (root?.isConnected) {
            root.textContent = 'Không thể mở Studio 3D: ' + err.message;
          }
        });
    }
  };

  runViewTransition(commitDOM, scroll, isDifferentPrimaryRoute);

  if (blockedProtectedRoute && scroll) {
    toast('Vui lòng đăng nhập để xem thông tin này.', 'warning');
    setTimeout(() => openQuickLoginModal(), 260);
  }
}

function loadStudio() {
  if (window.mountStudio) {
    return Promise.resolve();
  }
  return (studioPromise ??= new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'js/studio.js';
    script.onload = resolve;
    script.onerror = () => {
      studioPromise = null;
      reject(Error('Không tải được mô-đun Studio 3D'));
    };
    document.head.append(script);
  }));
}

function heroStep(step) {
  const events = homeEvents();
  const img = $('#hero-art');
  const label = $('#hero-label');
  if (!events.length || !img) {
    return;
  }
  heroIndex = (heroIndex + step + events.length) % events.length;
  img.src = events[heroIndex].image;
  if (label) {
    label.textContent =
      String(heroIndex + 1).padStart(2, '0') + ' / ' + events[heroIndex].title;
  }
}

function navigate(route) {
  if (location.hash === '#' + route) {
    render();
  } else {
    location.hash = route;
  }
}

function downloadJSON(payload, fileName) {
  const url = URL.createObjectURL(
    new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' })
  );
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = fileName;
  anchor.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function bookingTotal(form) {
  const pkg = data().packages.find((x) => x.id === form.elements.package.value);
  const ev = eventBy(form.elements.event.value);
  const extraSum = [...form.querySelectorAll('[name=extras]:checked')].reduce(
    (sum, input) => sum + Number(input.dataset.price || 0),
    0
  );
  const baseTotal = (pkg?.price || ev?.price || 0) + extraSum;
  if (String(coupon || '').toUpperCase() === 'STUDIOVIP') {
    return Math.round(baseTotal * 0.85);
  }
  return baseTotal;
}

/* --------------------------------------------------------------------------
   8. XỬ LÝ SỰ KIỆN TẬP TRUNG (CLICK, INPUT, CHANGE, SUBMIT)
   -------------------------------------------------------------------------- */

document.addEventListener('click', async (event) => {
  const el = event.target.closest?.('[data-act]');
  if (!el) {
    return;
  }

  const [action, param1, param2] = el.dataset.act.split(':');

  try {
    switch (action) {
      case 'chat':
        closeAllOffcanvas();
        openModal(
          `
            <p class="ev-muted mb-3">Chọn nhanh nhu cầu của bạn để được hướng dẫn chi tiết:</p>
            <div class="d-grid gap-2">
              ${btn('Tôi muốn thuê thiết bị theo ngày', 'chat-answer:rent', 'ev-btn ev-btn-outline')}
              ${btn('Tôi muốn đặt gói tổ chức sự kiện', 'chat-answer:booking', 'ev-btn ev-btn-outline')}
              ${btn('Tôi muốn tự thiết kế phòng 3D', 'chat-answer:studio', 'ev-btn ev-btn-outline')}
            </div>
            <div id="chat-answer" class="mt-3"></div>
          `,
          'Trợ lý tư vấn nhanh EVENTORA',
          'modal-md'
        );
        break;

      case 'chat-answer':
        $('#chat-answer').innerHTML =
          param1 === 'rent'
            ? `<div class="ev-panel">Chọn thiết bị, nhập ngày nhận/trả hợp lệ và hệ thống tự động tính chi phí. <div class="mt-2">${link('shop', 'Mở cửa hàng', 'ev-btn ev-btn-gold ev-btn-sm')}</div></div>`
            : param1 === 'booking'
            ? `<div class="ev-panel">Chọn chủ đề, ngày giờ và các dịch vụ bổ sung để nhận dự toán ngay. <div class="mt-2">${link('booking/wedding', 'Đặt lịch sự kiện', 'ev-btn ev-btn-gold ev-btn-sm')}</div></div>`
            : `<div class="ev-panel">Thêm, xoay, đổi màu vật dụng trong phòng 3D và lưu thiết kế cá nhân. <div class="mt-2">${link('studio/wedding', 'Mở Studio 3D', 'ev-btn ev-btn-gold ev-btn-sm')}</div></div>`;
        break;

      case 'menu':
        openMobileNav();
        break;

      case 'close':
        closeModal();
        break;

      case 'sb-nav': {
        event.preventDefault?.();
        closeSidebarSubmenu();
        closeAllOffcanvas();
        const targetRoute = param1 || 'home';
        const curRoute = (location.hash.slice(1) || 'home').split('/')[0];
        if (curRoute === targetRoute) {
          window.scrollTo({ top: 0, behavior: 'smooth' });
        } else {
          navigate(targetRoute);
        }
        break;
      }

      case 'toggle-sidebar':
        event.stopImmediatePropagation?.();
        closeSidebarSubmenu();
        sidebarExpanded = !sidebarExpanded;
        if (!sidebarExpanded) {
          sidebarHovered = false;
        }
        syncGlassSidebarState();
        refreshGlassSidebar();
        break;

      case 'sb-submenu':
        event.stopImmediatePropagation?.();
        openSidebarSubmenu(param1, el);
        break;

      case 'sb-subgo': {
        closeSidebarSubmenu();
        closeAllOffcanvas();
        if (param1 === 'shop') {
          shopState = {
            ...shopState,
            q: '',
            mode: 'all',
            category: resolveShopCategory(param2),
            page: 1,
          };
          navigate('shop');
        } else if (param1 === 'events') {
          if (param2 === 'birthday') {
            navigate('event/birthday');
          } else {
            eventsFilter = param2 || 'all';
            navigate('events');
          }
        } else if (param1 === 'account') {
          if (param2 === 'orders') navigate('orders');
          else if (param2 === 'admin') navigate('admin');
          else if (param2 === 'vouchers') {
            navigate('account');
            setTimeout(() => {
              $('#account-voucher-wallet')?.scrollIntoView?.({ behavior: 'smooth', block: 'start' });
            }, 140);
          } else {
            navigate('account');
          }
        }
        break;
      }

      case 'mob-acc': {
        const li = el.closest?.('.ev-mob-acc-item');
        if (li) {
          const wasOpen = li.classList.contains('is-open');
          $('#mobileNavBody')
            ?.querySelectorAll?.('.ev-mob-acc-item.is-open')
            ?.forEach?.((other) => other.classList.remove('is-open'));
          if (!wasOpen) li.classList.add('is-open');
        }
        break;
      }

      case 'skip-intro':
        closeCinematicIntro();
        break;

      case 'replay-intro':
        playCinematicIntro(true);
        break;

      case 'dark':
        applyTheme(!document.body.classList.contains('dark'));
        refreshHeader();
        if (currentPrimaryRoute === 'admin' && adminKey === 'dashboard') {
          mountAdminCharts();
        }
        break;

      case 'hero':
        heroStep(Number(param1));
        break;

      case 'reviews':
        reviewIndex += 3;
        $('#reviews').innerHTML = reviewCards(reviewIndex);
        animateElementEnter($('#reviews'));
        window.refreshScrollReveals?.();
        break;

      case 'gallery':
        openModal(
          `<img class="w-100 rounded-3" src="${esc(eventBy(param1).image)}" alt="${esc(eventBy(param1).name)}">`,
          eventBy(param1).title,
          'modal-lg'
        );
        break;

      case 'search':
        headerSearch();
        break;

      case 'header-cart':
        headerPanel('cart');
        break;

      case 'header-wish':
        closeAllOffcanvas();
        headerPanel('wishlist');
        break;

      case 'header-account':
        closeAllOffcanvas();
        navigate('account');
        break;

      case 'mini-product':
        closeAllOffcanvas();
        navigate('product/' + param1);
        break;

      case 'drawer-go': {
        e.preventDefault();
        closeAllOffcanvas();
        const sideEl = $('#sideOffcanvas');
        sideEl?.classList?.remove('show', 'open');
        document.querySelectorAll?.('.offcanvas-backdrop')?.forEach?.((b) => b.remove?.());
        if (document.body?.style) {
          document.body.style.overflow = '';
          document.body.style.paddingRight = '';
        }
        navigate(param1 || 'cart');
        try {
          window.scrollTo?.({ top: 0, behavior: 'smooth' });
        } catch {
          window.scrollTo?.(0, 0);
        }
        break;
      }

      case 'mini-remove': {
        const fromDrawer = Boolean(el.closest?.('#sideOffcanvas'));
        const onCartRoute = ['#cart', '#checkout'].includes((location.hash || '').split('/')[0]);
        data().cart = data().cart.filter((line) => line.id !== param1);
        DB.save();
        refreshHeader();
        if (onCartRoute) render(false);
        if (fromDrawer) headerPanel('cart', false);
        toast('Đã xóa sản phẩm khỏi giỏ hàng.', 'info');
        break;
      }

      case 'mini-qty': {
        const fromDrawer = Boolean(el.closest?.('#sideOffcanvas'));
        const onCartRoute = ['#cart', '#checkout'].includes((location.hash || '').split('/')[0]);
        const line = data().cart.find((l) => l.id === param1);
        if (!line) break;
        const maxStock = available(product(line.productId), line.start, line.end);
        const nextQty = line.qty + Number(param2);

        if (nextQty < 1) {
          toast('Số lượng tối thiểu là 1.', 'warning');
          break;
        }
        if (nextQty > maxStock) {
          line.qty = Math.max(1, maxStock);
          DB.save();
          refreshHeader();
          if (onCartRoute) render(false);
          if (fromDrawer) headerPanel('cart', false);
          toast(`Chỉ còn tối đa ${maxStock} sản phẩm khả dụng cho lịch này.`, 'warning');
          break;
        }
        line.qty = nextQty;
        DB.save();
        refreshHeader();
        if (onCartRoute) render(false);
        if (fromDrawer) headerPanel('cart', false);
        break;
      }

      case 'mini-unwish':
        data().wishlist = data().wishlist.filter((x) => x !== param1);
        DB.save();
        if (location.hash === '#wishlist') {
          render(false);
        } else {
          $$(`[data-act="wish:${param1}"]`).forEach((btnEl) => {
            btnEl.innerHTML = glyph('heart', 17);
            btnEl.classList.remove('is-active');
            btnEl.setAttribute('aria-pressed', 'false');
          });
          refreshHeader();
        }
        headerPanel('wishlist');
        break;

      case 'shop-category':
        shopState = {
          q: '',
          mode: 'all',
          category: param1,
          max: '',
          sort: '',
          page: 1,
        };
        navigate('shop');
        break;

      case 'events-filter': {
        eventsFilter = param1 || 'all';
        render(false);
        break;
      }

      case 'home-mode': {
        homeMode = param1;
        $('#home-tabs').innerHTML = [
          ['all', 'Nổi bật'],
          ['buy', 'Mua phụ kiện'],
          ['rent', 'Cho thuê thiết bị'],
        ]
          .map(
            ([val, text]) =>
              `<button type="button" class="nav-link ${homeMode === val ? 'active' : ''}" data-act="home-mode:${val}">${text}</button>`
          )
          .join('');
        const homeProductsHost = $('#home-products');
        if (homeProductsHost) {
          const list = homeProducts();
          const items = list.map((p) => unwrapCol(card(p)));
          const stage = homeProductsHost.querySelector('.coverflow-stage');
          const dots = homeProductsHost.querySelector('.ev-cf-dots');
          if (stage && dots) {
            stage.innerHTML = items
              .map(
                (inner, idx) =>
                  `<div class="ev-cf-slide" data-cf-index="${idx}" data-product-id="${esc(String(list[idx].id))}" ondragstart="return false">${inner}</div>`
              )
              .join('');
            dots.innerHTML = items
              .map(
                (_, idx) =>
                  `<button type="button" class="ev-cf-dot ${idx === 0 ? 'is-active' : ''}" data-cf-dot="${idx}" aria-label="Xem mục ${idx + 1}"></button>`
              )
              .join('');
            delete homeProductsHost.dataset.cfBound;
            window.initCoverflowCarousels?.();
          } else {
            homeProductsHost.innerHTML = homeProducts().map(card).join('');
          }
          animateElementEnter(homeProductsHost);
        }
        window.refreshScrollReveals?.();
        break;
      }

      case 'shop-rm':
        if (param1 === 'category') shopState.category = '';
        if (param1 === 'mode') shopState.mode = 'all';
        if (param1 === 'q') shopState.q = '';
        shopState.page = 1;
        render(false);
        break;

      case 'detail-thumb': {
        const mainImg = $('#detail-main-img');
        if (mainImg && param1) {
          mainImg.src = param1;
          $$('.ev-detail-thumb').forEach((thumbEl) => {
            thumbEl.classList.toggle('is-active', thumbEl === el);
          });
        }
        break;
      }

      case 'wish': {
        const list = data().wishlist;
        const idx = list.indexOf(param1);
        const added = idx < 0;
        if (added) list.push(param1);
        else list.splice(idx, 1);
        DB.save();

        $$(`[data-act="wish:${param1}"]`).forEach((btnEl) => {
          btnEl.innerHTML = glyph(added ? 'heartFill' : 'heart', 17);
          if (added) btnEl.classList.add('is-active');
          else btnEl.classList.remove('is-active');
          btnEl.setAttribute('aria-pressed', String(added));
        });
        refreshHeader();
        toast(added ? 'Đã thêm vào danh sách yêu thích.' : 'Đã bỏ yêu thích.', 'success');
        if (location.hash === '#wishlist') render(false);
        break;
      }

      case 'compare': {
        event.stopPropagation();
        const res = addToCompare(param1);
        if (!res.ok) {
          toast(res.reason, 'warning');
          renderCompareBar();
          break;
        }
        renderCompareBar();
        toast(`Đã thêm "${res.item.name}" vào so sánh (${res.count}/${MAX_COMPARE}).`, 'success');
        break;
      }

      case 'uncompare': {
        event.stopPropagation();
        removeFromCompare(param1);
        renderCompareBar();
        const compareBody = $('#compareModalBody');
        if (compareBody && $('#compareModal')?.classList?.contains('show')) {
          compareBody.innerHTML = renderCompareTableHTML(
            getCompareIds().map(product).filter(Boolean)
          );
        }
        if (location.hash === '#compare') render(false);
        toast('Đã xóa sản phẩm khỏi danh sách so sánh.', 'info');
        break;
      }

      case 'clear-compare': {
        event.stopPropagation();
        clearCompare();
        renderCompareBar();
        const compareModalEl = $('#compareModal');
        if (compareModalEl && window.bootstrap?.Modal) {
          window.bootstrap.Modal.getInstance(compareModalEl)?.hide();
        }
        if (location.hash === '#compare') render(false);
        toast('Đã xóa toàn bộ danh sách so sánh.', 'info');
        break;
      }

      case 'open-compare': {
        event.stopPropagation();
        if (!getCompareIds().length) {
          toast('Hãy chọn ít nhất 1 sản phẩm để mở bảng so sánh.', 'warning');
          break;
        }
        openCompareModal();
        break;
      }

      case 'compare-add-cart': {
        event.stopPropagation();
        if (!requireAuthForAction('Vui lòng đăng nhập để thêm sản phẩm vào giỏ hàng.')) {
          break;
        }
        const item = product(param1);
        if (!item) break;
        const compareModalEl = $('#compareModal');
        if (item.mode === 'rent') {
          if (compareModalEl && window.bootstrap?.Modal) {
            window.bootstrap.Modal.getInstance(compareModalEl)?.hide();
          }
          openModal(productDetail(item), 'Chọn lịch thuê · ' + item.name, 'modal-lg');
        } else {
          addCart(item, 1);
          refreshHeader();
          toast(`Đã thêm "${item.name}" vào giỏ hàng.`, 'success');
        }
        break;
      }

      case 'view-3d': {
        event.stopPropagation();
        openProduct3DModal(product(param1));
        break;
      }

      case 'quick': {
        const p = product(param1);
        openModal(productDetail(p), p?.name || 'Xem nhanh sản phẩm', 'modal-lg');
        break;
      }

      case 'zoom': {
        const p = product(param1);
        openModal(
          `<img class="w-100 rounded-3" src="${esc(p.image)}" alt="${esc(p.name)}">`,
          p.name,
          'modal-lg'
        );
        break;
      }

      case 'add': {
        if (!requireAuthForAction('Vui lòng đăng nhập để thêm sản phẩm vào giỏ hàng.')) {
          break;
        }
        const p = product(param1);
        if (p.mode === 'rent') {
          openModal(productDetail(p), 'Chọn lịch thuê · ' + p.name, 'modal-lg');
        } else {
          addCart(p, 1);
          refreshHeader();
          toast('Đã thêm vào giỏ hàng.', 'success');
        }
        break;
      }

      case 'shop-page':
        shopState.page = Number(param1);
        $('#shop-results').innerHTML = shopResults();
        animateElementEnter($('#shop-results'));
        window.refreshScrollReveals?.();
        window.scrollTo({ top: 0, behavior: 'smooth' });
        break;

      case 'payment-mode':
        checkoutPaymentMode = param1 || 'vietqr';
        render(false);
        break;

      case 'copy-bank-acc':
        try {
          navigator.clipboard?.writeText?.('0333820793');
        } catch {
          // Bỏ qua nếu trình duyệt không cho phép clipboard
        }
        toast('Đã sao chép số tài khoản MB Bank: 0333820793', 'info');
        break;

      case 'confirm-vietqr-paid': {
        if (!pendingVietQROrder) {
          closeModal();
          break;
        }
        const payload = pendingVietQROrder;
        pendingVietQROrder = null;
        closeModal();
        finalizeCheckoutOrder(payload);
        break;
      }

      case 'open-voucher-game': {
        if (!currentUser()) {
          toast('Vui lòng đăng nhập để tham gia Mini Game nhận Voucher.', 'info');
          navigate('account');
          break;
        }
        openVoucherGameModal();
        break;
      }

      case 'vg-flip': {
        if (typeof window.__flipVoucherCard3D === 'function') {
          window.__flipVoucherCard3D(Number(param1));
        }
        break;
      }

      case 'flip-card': {
        const pickedIdx = Number(param1);
        const res = await claimMysteryVoucher(pickedIdx);
        if (res.noSpins) {
          syncVoucherGameViews();
          syncGiftFab();
          toast(
            `Bạn đã hết lượt rút. Đặt đơn trên 500.000₫ để nhận thêm +1 lượt hoặc quay lại sau ${res.status?.countdownText || '7 ngày'}.`,
            'warning'
          );
          break;
        }
        syncGiftFab();
        const cardEl = el.closest('.ev-mystery-card') || el;
        cardEl.classList.add('is-shimmer', 'is-flipped');
        setTimeout(() => {
          syncVoucherGameViews(pickedIdx);
          syncGiftFab();
          toast(
            `Chúc mừng! Bạn đã nhận mã ưu đãi ${res.voucher.code}. Còn ${res.status?.totalSpins ?? 0} lượt rút.`,
            'success'
          );
          if ((location.hash.slice(1) || 'home').split('/')[0] === 'account') {
            render(false);
          }
        }, 460);
        break;
      }

      case 'copy-voucher':
        copyVoucherText(param1);
        break;

      case 'apply-voucher': {
        coupon = String(param1 || '').trim().toUpperCase();
        const gameModalEl = $('#voucherGameModal');
        if (gameModalEl && window.bootstrap?.Modal) {
          window.bootstrap.Modal.getInstance(gameModalEl)?.hide();
        }
        navigate('cart');
        const sub = cartSummary().sub;
        const check = validateCoupon(coupon, sub);
        if (!check.valid && sub > 0) {
          toast(check.reason, 'warning');
        } else {
          toast(`Đã áp dụng mã ưu đãi ${coupon} vào giỏ hàng!`, 'success');
        }
        break;
      }

      case 'clear-filter':
        shopState = { q: '', mode: 'all', category: '', max: '', sort: '', page: 1 };
        render(false);
        break;

      case 'remove-cart':
        data().cart = data().cart.filter((line) => line.id !== param1);
        DB.save();
        render(false);
        toast('Đã xóa sản phẩm khỏi giỏ hàng.', 'info');
        break;

      case 'delete-selected':
        if (confirm('Xóa các mục đã chọn khỏi giỏ hàng?')) {
          data().cart = data().cart.filter((line) => !line.selected);
          DB.save();
          render(false);
          toast('Đã xóa các mục đã chọn.', 'info');
        }
        break;

      case 'logout':
        destroyAdminCharts();
        sessionStorage.removeItem('eventora-user');
        sessionStorage.removeItem('eventora-token');
        try {
          localStorage.removeItem('eventora-user');
          localStorage.removeItem('eventora-token');
        } catch {}
        data().cart = [];
        DB.save();
        coupon = '';
        pendingVietQROrder = null;
        pendingAuthRedirect = null;
        authTab = 'login';
        closeModal();
        closeAllOffcanvas();
        closeSidebarSubmenu();
        syncMiniGameFab();
        refreshHeader();
        navigate('home');
        try {
          window.scrollTo?.({ top: 0, behavior: 'smooth' });
        } catch {
          window.scrollTo?.(0, 0);
        }
        toast('Bạn đã đăng xuất thành công.', 'info');
        break;

      case 'auth-tab': {
        authTab = param1 === 'register' ? 'register' : 'login';
        const isReg = authTab === 'register';
        const cardHost = $('#auth-card-host');
        const copyHost = $('#auth-visual-copy');
        if (cardHost && copyHost) {
          // Cập nhật tại chỗ phần form & chữ giới thiệu — video nền bên trái chạy liền mạch không khởi động lại
          cardHost.innerHTML = renderAuthCardInnerHTML(isReg);
          copyHost.innerHTML = renderAuthVisualCopyHTML(isReg);
        } else {
          render(false);
        }
        break;
      }

      case 'toggle-pass': {
        const passInput = $('#' + param1);
        if (passInput) {
          const showing = passInput.type === 'text';
          passInput.type = showing ? 'password' : 'text';
          el.innerHTML = glyph(showing ? 'eye' : 'eyeOff', 18);
          el.setAttribute('aria-label', showing ? 'Hiện mật khẩu' : 'Ẩn mật khẩu');
        }
        break;
      }

      case 'auth-demo': {
        const emailInput = $('#login-email');
        const passInput = $('#login-password');
        if (emailInput) emailInput.value = param1;
        if (passInput) passInput.value = '123456';
        toast('Đã điền tài khoản mẫu: ' + param1, 'info');
        break;
      }

      case 'auth-forgot':
        toast('Mật khẩu mặc định cho tài khoản demo là 123456.', 'info');
        break;

      case 'auth-social':
        toast(`Đăng nhập nhanh qua ${param1} đang ở chế độ mô phỏng. Vui lòng dùng Email & Mật khẩu.`, 'info');
        break;

      case 'order': {
        const order = data().orders.find((o) => o.id === param1);
        openModal(
          `
            <p class="ev-muted mb-3">
              Khách hàng: <strong>${esc(order.name)}</strong> · Ngày: ${esc(order.date)} · Trạng thái: <span class="badge text-bg-secondary">${esc(order.status)}</span>
            </p>
            ${(order.items || [])
              .map(
                (l) => `
                  <div class="ev-summary-line border-bottom align-items-center gap-2">
                    <span>${esc(product(l.productId)?.name || l.productId)} × ${l.qty}${l.mode === 'rent' ? ` (${l.days} ngày)` : ''}</span>
                    <span class="d-inline-flex align-items-center gap-2">
                      <strong>${money(lineTotal(l))}</strong>
                      ${renderOrderReviewActionHTML(order, l.productId)}
                    </span>
                  </div>
                `
              )
              .join('')}
            <div class="ev-summary-line ev-summary-total">
              <span>Tổng cộng</span>
              <span>${money(order.total)}</span>
            </div>
          `,
          'Chi tiết đơn hàng ' + order.id,
          'modal-md'
        );
        break;
      }

      case 'open-review':
        openProductReviewModal(param1, param2);
        break;

      case 'pick-star': {
        const chosen = Math.max(1, Math.min(5, Number(param1) || 5));
        const hiddenInput = $('#review-stars-input');
        if (hiddenInput) hiddenInput.value = String(chosen);
        const labels = {
          1: '1 / 5 · Chưa hài lòng',
          2: '2 / 5 · Cần cải thiện',
          3: '3 / 5 · Bình thường',
          4: '4 / 5 · Rất tốt',
          5: '5 / 5 · Tuyệt vời',
        };
        const lbl = $('#ev-star-label');
        if (lbl) lbl.textContent = labels[chosen] || `${chosen} / 5`;
        $$('#ev-star-picker .ev-star-btn').forEach((b) => {
          b.classList.toggle('is-selected', Number(b.dataset.starVal) <= chosen);
        });
        break;
      }

      case 'booking-detail': {
        const item = data().bookings.find((b) => b.id === param1);
        openModal(
          Object.entries(item)
            .map(
              ([k, v]) =>
                `<p class="mb-2"><strong>${esc(fieldNames[k] || k)}:</strong> ${esc(Array.isArray(v) ? v.join(', ') : v)}</p>`
            )
            .join(''),
          'Chi tiết đặt sự kiện ' + item.id,
          'modal-md'
        );
        break;
      }

      case 'cancel':
        if (confirm('Xác nhận hủy giao dịch này?')) {
          const record = data()[param1].find((x) => x.id === param2);
          if (param1 === 'orders') {
            for (const line of record.items || []) {
              const p = product(line.productId);
              if (p && line.mode === 'buy') p.stock += line.qty;
            }
          }
          record.status = 'Đã hủy';
          DB.save();
          if (DB.isServerOnline() && (param1 === 'orders' || param1 === 'bookings')) {
            DB.api.saveOrder({ action: 'cancel', id: param2 }).catch(() => {});
          }
          render(false);
          toast('Đã hủy giao dịch.', 'info');
        }
        break;

      case 'admin-tab':
        adminKey = param1;
        adminQuery = '';
        adminPage = 1;
        render(false);
        break;

      case 'admin-page':
        adminPage = Number(param1);
        $('#admin-content').innerHTML = adminContent();
        animateElementEnter($('#admin-content'));
        break;

      case 'admin-sort':
        data()[param1].sort((a, b) =>
          String(a.name || a.id).localeCompare(String(b.name || b.id), 'vi')
        );
        DB.save();
        $('#admin-content').innerHTML = adminContent();
        break;

      case 'admin-edit':
        showAdminEditor(param1, param2 || '');
        break;

      case 'admin-delete':
        if (confirm('Xác nhận xóa bản ghi ' + param2 + '?')) {
          if (
            param1 === 'categories' &&
            data().products.some(
              (p) =>
                p.category ===
                data().categories.find((c) => c.id === param2)?.name
            )
          ) {
            throw Error('Không thể xóa danh mục đang chứa sản phẩm.');
          }
          if (
            param1 === 'products' &&
            data().cart.some((l) => l.productId === param2)
          ) {
            throw Error('Sản phẩm đang nằm trong giỏ hàng hiện tại.');
          }
          data()[param1] = data()[param1].filter((x) => x.id !== param2);
          DB.save();
          if (
            DB.isServerOnline() &&
            ['products', 'packages', 'categories', 'events'].includes(param1)
          ) {
            DB.api.adminMutate(param1, 'delete', param2).catch(() => {});
          }
          $('#admin-content').innerHTML = adminContent();
          toast('Đã xóa dữ liệu thành công.', 'success');
        }
        break;

      case 'export':
        downloadJSON(data(), 'eventora-backup.json');
        toast('Đã tải xuống bản sao dữ liệu JSON.', 'success');
        break;

      case 'reset-db':
        if (confirm('Khôi phục toàn bộ dữ liệu mẫu ban đầu?')) {
          DB.reset();
          render(false);
          toast('Đã khôi phục dữ liệu mẫu.', 'success');
        }
        break;

      default:
        break;
    }
  } catch (error) {
    toast(error.message, 'danger');
  }
});

/* Xóa lỗi validation tức thì khi người dùng nhập lại & cập nhật tính giá động */
document.addEventListener('input', (event) => {
  const target = event.target;
  clearFieldError(target);

  if (target.id === 'header-query') {
    $('#live-results').innerHTML = liveSearch(target.value);
    return;
  }

  const form = target.closest?.('form');
  if (!form) {
    return;
  }

  if (form.dataset.form === 'product') {
    const p = product(form.dataset.id);
    if (!p) return;

    const qty = Math.max(1, Math.floor(Number(form.elements.qty.value) || 1));
    const days =
      p.mode === 'rent'
        ? rentDays(form.elements.start.value, form.elements.end.value) || 1
        : 1;

    if (p.mode === 'rent' && target.name === 'start' && form.elements.end) {
      form.elements.end.min = target.value || today();
      if (form.elements.end.value && form.elements.end.value < target.value) {
        form.elements.end.value = target.value;
      }
    }

    const totalEl = form.querySelector('[data-product-total]');
    if (totalEl) {
      totalEl.textContent = money(p.price * qty * days);
    }
  }

  if (form.dataset.form === 'booking') {
    if (target.name === 'package' && target.value) {
      const pkg = data().packages.find((x) => x.id === target.value);
      if (pkg) form.elements.event.value = pkg.event;
    }
    if (
      target.name === 'event' &&
      form.elements.package.value &&
      data().packages.find((x) => x.id === form.elements.package.value)?.event !==
        target.value
    ) {
      form.elements.package.value = '';
    }
    const bookingTotalEl = $('#booking-total');
    if (bookingTotalEl) {
      bookingTotalEl.textContent = money(bookingTotal(form));
    }
  }
});

document.addEventListener('change', async (event) => {
  const target = event.target;
  clearFieldError(target);

  // Chuyển đổi yêu cầu địa chỉ theo phương thức giao nhận
  if (target.name === 'delivery' && target.closest?.('form')?.dataset.form === 'checkout') {
    const addrInput = target.closest('form').elements.address;
    if (addrInput) {
      clearFieldError(addrInput);
      addrInput.placeholder =
        target.value === 'pickup'
          ? 'Không bắt buộc khi nhận tại Studio'
          : 'Số nhà, đường, quận/huyện...';
    }
  }

  const [action, id] = (target.dataset?.change || '').split(':');

  try {
    if (action === 'all-cart') {
      data().cart.forEach((line) => {
        line.selected = target.checked;
      });
    }

    if (action === 'cart-select') {
      const line = data().cart.find((l) => l.id === id);
      if (line) line.selected = target.checked;
    }

    if (action === 'cart-qty') {
      const line = data().cart.find((l) => l.id === id);
      if (line) {
        const p = product(line.productId);
        const maxStock = available(p, line.start, line.end);
        let parsed = Math.floor(Number(target.value));

        if (!Number.isFinite(parsed) || parsed < 1) {
          parsed = 1;
          toast('Số lượng phải là số nguyên tối thiểu là 1.', 'warning');
        } else if (parsed > maxStock) {
          parsed = Math.max(1, maxStock);
          toast(
            `Vượt tồn kho khả dụng! Đã tự động giới hạn về ${parsed} sản phẩm cho khoảng ngày đã chọn.`,
            'warning'
          );
        }

        line.qty = parsed;
      }
    }

    if (action) {
      DB.save();
      render(false);
    }

    if (target.id === 'import-file' && target.files?.[0]) {
      const parsedJson = JSON.parse(await target.files[0].text());
      if (confirm('Thay thế toàn bộ dữ liệu hiện tại bằng tệp JSON này?')) {
        DB.replace(parsedJson);
        render(false);
        toast('Nhập dữ liệu JSON thành công.', 'success');
      }
    }
  } catch (error) {
    toast(error.message, 'danger');
    if (action) render(false);
  }
});

/* Xử lý submit toàn bộ form với Validation chặt chẽ + chống spam click */
document.addEventListener('submit', async (event) => {
  const form = event.target;
  const formKey = form.dataset?.form;
  if (!formKey) {
    return;
  }

  event.preventDefault();
  if (!guardSubmitSpam(form, event.submitter)) {
    return;
  }

  const fd = new FormData(form);
  const v = Object.fromEntries(fd);
  const store = data();

  try {
    switch (formKey) {
      case 'newsletter': {
        const errors = {};
        const emailErr = validateEmail(v.email);
        if (emailErr) errors.email = emailErr;
        if (!applyErrors(form, errors)) return;

        store.newsletter.push({ id: DB.uid('NL'), email: v.email.trim() });
        DB.save();
        form.reset();
        toast('Đăng ký nhận bản tin thành công!', 'success');
        break;
      }

      case 'global-search':
        shopState = {
          q: String(v.q || '').trim(),
          mode: 'all',
          category: '',
          max: '',
          sort: '',
          page: 1,
        };
        closeModal();
        navigate('shop');
        break;

      case 'shop-filter':
        shopState = {
          q: String(v.q || '').trim(),
          mode: v.mode || 'all',
          category: v.category || '',
          max: v.max || '',
          sort: v.sort || '',
          page: 1,
        };
        $('#shop-results').innerHTML = shopResults();
        animateElementEnter($('#shop-results'));
        window.refreshScrollReveals?.();
        break;

      case 'product': {
        const p = product(form.dataset.id);
        const isBuyNow = event.submitter?.name === 'buyNow';

        if (!currentUser()) {
          if (isBuyNow) {
            requireAuthForAction(
              'Vui lòng đăng nhập để tiếp tục đến trang Xác nhận Thanh toán.',
              {
                target: 'checkout',
                productId: p?.id || form.dataset.id,
                qty: Math.max(1, Math.floor(Number(v.qty) || 1)),
                start: String(v.start || '').trim(),
                end: String(v.end || '').trim(),
              }
            );
          } else {
            requireAuthForAction('Vui lòng đăng nhập để thêm sản phẩm vào giỏ hàng.');
          }
          return;
        }

        const errors = {};
        let qty = Math.floor(Number(v.qty));

        if (!Number.isFinite(qty) || qty < 1) {
          qty = 1;
          form.elements.qty.value = '1';
          errors.qty = 'Số lượng phải là số nguyên lớn hơn hoặc bằng 1.';
        }

        let start = '';
        let end = '';
        if (p.mode === 'rent') {
          start = String(v.start || '').trim();
          end = String(v.end || '').trim();
          const startErr = validateFutureDate(start, 'Ngày nhận thiết bị');
          if (startErr) errors.start = startErr;
          if (!isValidDate(end)) {
            errors.end = 'Vui lòng chọn ngày trả thiết bị hợp lệ.';
          } else if (start && end < start) {
            errors.end = 'Ngày trả thiết bị phải lớn hơn hoặc bằng ngày nhận.';
          }
        }

        if (!applyErrors(form, errors)) return;

        const maxStock = available(p, start, end);
        const existingQty =
          store.cart.find(
            (l) => l.productId === p.id && l.start === start && l.end === end
          )?.qty || 0;
        const remaining = Math.max(0, maxStock - existingQty);

        if (remaining < 1) {
          applyErrors(form, {
            qty: `Sản phẩm đã hết suất khả dụng (${maxStock}/${maxStock} đang có trong giỏ hoặc đã đặt).`,
          });
          return;
        }

        if (qty > remaining) {
          qty = remaining;
          form.elements.qty.value = String(remaining);
          toast(
            `Chỉ còn ${remaining} sản phẩm khả dụng cho lịch này — đã tự động điều chỉnh về ${remaining}.`,
            'warning'
          );
        }

        addCart(p, qty, start, end);
        closeModal();
        refreshHeader();
        toast('Đã thêm sản phẩm vào giỏ hàng.', 'success');
        if (event.submitter?.name === 'buyNow') {
          navigate('cart');
        }
        break;
      }

      case 'coupon': {
        const sub = cartSummary().sub;
        const result = validateCoupon(v.code, sub);
        if (!result.valid) {
          coupon = '';
          applyErrors(form, { code: result.reason });
          return;
        }
        clearFormErrors(form);
        coupon = result.coupon.id;
        render(false);
        const c = result.coupon;
        const descMsg =
          c.type === 'freeship'
            ? 'miễn phí vận chuyển & lắp đặt'
            : c.type === 'fixed'
            ? `giảm ${money(c.amount)}`
            : `giảm ${c.percent}%`;
        toast(`Đã áp dụng mã ${coupon} (${descMsg}).`, 'success');
        break;
      }

      case 'checkout': {
        if (!currentUser()) {
          requireAuthForAction(
            'Vui lòng đăng nhập để xác nhận thanh toán đơn hàng.',
            { target: 'checkout' }
          );
          return;
        }

        const errors = {};
        const nameErr = validateFullName(v.name);
        if (nameErr) errors.name = nameErr;

        const emailErr = validateEmail(v.email);
        if (emailErr) errors.email = emailErr;

        const phoneErr = validatePhone(v.phone);
        if (phoneErr) errors.phone = phoneErr;

        if (v.delivery !== 'pickup') {
          const addr = String(v.address || '').trim();
          if (addr.length < 5) {
            errors.address = 'Vui lòng nhập đầy đủ địa chỉ giao hàng (tối thiểu 5 ký tự).';
          }
        }

        const dateErr = validateFutureDate(v.date, 'Ngày giao hàng');
        if (dateErr) errors.date = dateErr;

        if (!applyErrors(form, errors)) return;

        const summary = cartSummary();
        if (!summary.lines.length) {
          throw Error('Chưa có sản phẩm nào được chọn để thanh toán.');
        }

        for (const line of summary.lines) {
          const p = product(line.productId);
          if (!p || line.qty > available(p, line.start, line.end)) {
            throw Error('Không đủ tồn kho khả dụng: ' + (p?.name || line.productId));
          }
        }

        for (const p of store.products) {
          const lines = summary.lines.filter((l) => l.productId === p.id);
          if (
            p.mode === 'buy' &&
            lines.reduce((sum, l) => sum + l.qty, 0) > p.stock
          ) {
            throw Error('Không đủ hàng trong kho: ' + p.name);
          }
          if (p.mode === 'rent') {
            for (const l of lines) {
              const overlap = lines
                .filter((x) => rangesOverlap(x.start, x.end, l.start, l.end))
                .reduce((sum, x) => sum + x.qty, 0);
              if (overlap > available(p, l.start, l.end)) {
                throw Error('Trùng lịch thuê vượt quá số lượng cho phép: ' + p.name);
              }
            }
          }
        }

        const id = DB.uid('DH');
        const isDeposit30 = checkoutPaymentMode === 'deposit';
        const isVietQRFlow = checkoutPaymentMode === 'vietqr' || isDeposit30;
        const payAmount = isDeposit30 ? Math.round(summary.total * 0.3) : summary.total;
        const remainingAmount = Math.max(0, summary.total - payAmount);

        const newOrder = {
          ...v,
          orderType: 'order',
          paymentMode: checkoutPaymentMode,
          paymentMethod: isDeposit30
            ? 'Đặt cọc 30% (VietQR)'
            : checkoutPaymentMode === 'vietqr'
            ? 'Chuyển khoản VietQR (100%)'
            : 'Thẻ quốc tế / Napas',
          paidAmount: payAmount,
          remainingAmount,
          payableNow: payAmount,
          name: v.name.trim(),
          email: v.email.trim(),
          phone: cleanPhone(v.phone),
          address: String(v.address || '').trim(),
          id,
          total: summary.total,
          items: structuredClone(summary.lines),
          status: isDeposit30
            ? 'Đã đặt cọc 30%'
            : checkoutPaymentMode === 'vietqr'
            ? 'Đã thanh toán'
            : 'Chờ xác nhận',
          userId: currentUser()?.id || null,
        };

        if (isVietQRFlow) {
          pendingVietQROrder = { newOrder, summary };
          const transferNote = isDeposit30 ? `EVENTORA COC30 ${id}` : `EVENTORA ${id}`;
          const qrUrl =
            `https://img.vietqr.io/image/MB-0333820793-compact2.png?amount=${Math.round(payAmount)}` +
            `&addInfo=${encodeURIComponent(transferNote)}&accountName=${encodeURIComponent('EVENTORA ATELIER')}`;
          const modalTitle = isDeposit30
            ? 'Thanh toán đặt cọc 30% qua VietQR'
            : 'Thanh toán VietQR · MB Bank';
          const confirmBtnLabel = isDeposit30
            ? 'Tôi đã chuyển khoản cọc 30% • Hoàn tất đặt lịch'
            : 'Tôi đã chuyển khoản • Hoàn tất đơn hàng';

          const amountRowsHtml = isDeposit30
            ? `
                <div class="d-flex justify-content-between py-1 border-bottom">
                  <span class="small ev-muted">Tổng giá trị đơn hàng</span>
                  <span class="small fw-semibold">${money(summary.total)}</span>
                </div>
                <div class="d-flex justify-content-between py-1 border-bottom">
                  <span class="small fw-semibold">Số tiền đặt cọc ngay (30%)</span>
                  <span class="fw-bold" style="color: #C9A25D;">${money(payAmount)}</span>
                </div>
                <div class="d-flex justify-content-between pt-2">
                  <span class="small ev-muted">Phần còn lại thanh toán khi lắp đặt/bàn giao (70%)</span>
                  <span class="small fw-semibold">${money(remainingAmount)}</span>
                </div>
              `
            : `
                <div class="d-flex justify-content-between pt-2">
                  <span class="small fw-semibold">Số tiền thanh toán (100%)</span>
                  <span class="fw-bold" style="color: #C9A25D;">${money(payAmount)}</span>
                </div>
              `;

          const qrModalHtml = `
            <div class="text-center">
              <p class="small ev-muted mb-3">
                Quét mã QR bằng ứng dụng ngân hàng để ${isDeposit30 ? 'đặt cọc 30%' : 'thanh toán'} đơn hàng <strong>${esc(id)}</strong>.
              </p>
              <div class="d-inline-block p-3 rounded-4 border bg-white mb-3" style="border-color: rgba(201, 162, 93, 0.55) !important;">
                <img
                  src="${qrUrl}"
                  alt="Mã QR chuyển khoản MB Bank 0333820793"
                  style="width: 240px; max-width: 100%; height: auto; border-radius: 10px;"
                  onerror="this.style.display='none'; this.nextElementSibling.style.display='grid';"
                >
                <div style="display: none; width: 220px; height: 220px; place-items: center; border: 1px dashed #C9A25D; border-radius: 10px; padding: 1rem; color: #162620;">
                  <div>
                    <div class="fw-bold mb-1">MB BANK · VIETQR</div>
                    <div class="small">STK: <strong>0333820793</strong></div>
                    <div class="small">Chủ TK: <strong>EVENTORA ATELIER</strong></div>
                    <div class="small mt-1 fw-semibold">${money(payAmount)}</div>
                  </div>
                </div>
              </div>

              <div class="text-start p-3 rounded-3 border mb-3" style="background: rgba(201, 162, 93, 0.08); border-color: rgba(201, 162, 93, 0.38) !important;">
                <div class="d-flex justify-content-between py-1 border-bottom">
                  <span class="small ev-muted">Ngân hàng</span>
                  <span class="small fw-semibold">MB Bank (Quân Đội)</span>
                </div>
                <div class="d-flex justify-content-between align-items-center py-1 border-bottom">
                  <span class="small ev-muted">Số tài khoản</span>
                  <span class="d-inline-flex align-items-center gap-2">
                    <strong class="small font-monospace">0333820793</strong>
                    <button type="button" class="ev-btn ev-btn-outline ev-btn-sm py-0 px-2" data-act="copy-bank-acc">Sao chép</button>
                  </span>
                </div>
                <div class="d-flex justify-content-between py-1 border-bottom">
                  <span class="small ev-muted">Chủ tài khoản</span>
                  <span class="small fw-semibold">EVENTORA ATELIER</span>
                </div>
                <div class="d-flex justify-content-between py-1 border-bottom">
                  <span class="small ev-muted">Nội dung CK</span>
                  <span class="small fw-semibold font-monospace">${esc(transferNote)}</span>
                </div>
                ${amountRowsHtml}
              </div>

              <div class="d-flex flex-wrap justify-content-center gap-2">
                <button type="button" class="ev-btn ev-btn-gold" data-act="confirm-vietqr-paid">
                  ${confirmBtnLabel}
                </button>
                <button type="button" class="ev-btn ev-btn-outline" data-act="close">Đóng</button>
              </div>
            </div>
          `;

          openModal(qrModalHtml, modalTitle, 'modal-md');
          break;
        }

        await finalizeCheckoutOrder({ newOrder, summary });
        break;
      }

      case 'product-review': {
        const orderId = String(v.orderId || '').trim();
        const productId = String(v.productId || '').trim();
        const stars = Number(v.stars || 5);
        const comment = String(v.comment || '').trim();
        if (comment.length < 3) {
          toast('Vui lòng nhập nhận xét tối thiểu 3 ký tự.', 'warning');
          return;
        }
        const author = currentUser()?.name || data().orders.find((o) => o.id === orderId)?.name || 'Khách hàng EVENTORA';
        const res = await submitVerifiedProductReview({
          orderId,
          productId,
          stars,
          comment,
          author,
        });
        closeModal();
        render(false);
        toast(
          `Cảm ơn bạn đã đánh giá ${stars}★! Điểm sản phẩm cập nhật: ★ ${res.product.rating} (${res.product.reviewCount} đánh giá).`,
          'success'
        );
        break;
      }

      case 'contact': {
        const errors = {};
        const nameErr = validateFullName(v.name);
        if (nameErr) errors.name = nameErr;

        const emailErr = validateEmail(v.email);
        if (emailErr) errors.email = emailErr;

        const phoneErr = validatePhone(v.phone);
        if (phoneErr) errors.phone = phoneErr;

        const dateErr = validateFutureDate(v.date, 'Ngày dự kiến');
        if (dateErr) errors.date = dateErr;

        if (v.budget === '' || Number(v.budget) < 0 || !Number.isFinite(Number(v.budget))) {
          errors.budget = 'Ngân sách phải là số không âm.';
        }

        const guests = Number(v.guests);
        if (!Number.isInteger(guests) || guests < 1) {
          errors.guests = 'Số khách phải là số nguyên lớn hơn hoặc bằng 1.';
        }

        if (!applyErrors(form, errors)) return;

        store.contacts.unshift({
          ...v,
          name: v.name.trim(),
          email: v.email.trim(),
          phone: cleanPhone(v.phone),
          budget: Number(v.budget),
          guests,
          id: DB.uid('LH'),
          status: 'Chờ xác nhận',
        });
        DB.save();
        form.reset();
        toast('Đã tiếp nhận yêu cầu tư vấn của bạn!', 'success');
        break;
      }

      case 'booking': {
        const errors = {};
        const nameErr = validateFullName(v.name);
        if (nameErr) errors.name = nameErr;

        const emailErr = validateEmail(v.email);
        if (emailErr) errors.email = emailErr;

        const phoneErr = validatePhone(v.phone);
        if (phoneErr) errors.phone = phoneErr;

        const dateErr = validateFutureDate(v.date, 'Ngày tổ chức');
        if (dateErr) errors.date = dateErr;

        if (!v.time) {
          errors.time = 'Vui lòng chọn giờ bắt đầu sự kiện.';
        } else if (v.date === today() && v.time < currentTimeHHMM()) {
          errors.time = 'Giờ tổ chức trong hôm nay phải lớn hơn thời điểm hiện tại.';
        }

        if (String(v.location || '').trim().length < 3) {
          errors.location = 'Vui lòng nhập địa điểm tổ chức (tối thiểu 3 ký tự).';
        }

        const guests = Number(v.guests);
        if (!Number.isInteger(guests) || guests < 1) {
          errors.guests = 'Số lượng khách phải là số nguyên tối thiểu 1.';
        }

        if (v.budget !== '' && Number(v.budget) < 0) {
          errors.budget = 'Ngân sách không được âm.';
        }

        if (!applyErrors(form, errors)) return;

        const existingDraft = store.bookings.find(
          (x) => x.id === form.dataset.draft && x.status === 'Bản nháp'
        );
        const row = {
          ...v,
          orderType: 'booking',
          name: v.name.trim(),
          email: v.email.trim(),
          phone: cleanPhone(v.phone),
          location: v.location.trim(),
          id: existingDraft?.id || DB.uid('DS'),
          extras: fd.getAll('extras'),
          guests,
          total: bookingTotal(form),
          status: event.submitter?.name === 'draft' ? 'Bản nháp' : 'Chờ xác nhận',
          userId: currentUser()?.id || null,
        };

        if (DB.isServerOnline()) {
          const saved = await DB.api.saveOrder(row);
          const synced = saved.order || row;
          if (existingDraft) Object.assign(existingDraft, synced);
          else store.bookings.unshift(synced);
        } else {
          if (existingDraft) Object.assign(existingDraft, row);
          else store.bookings.unshift(row);
        }

        DB.save();
        navigate('orders');
        toast(
          row.status === 'Bản nháp'
            ? 'Đã lưu bản nháp sự kiện.'
            : 'Đã gửi yêu cầu đặt lịch sự kiện thành công!',
          'success'
        );
        break;
      }

      case 'login': {
        const errors = {};
        const emailErr = validateEmail(v.email);
        if (emailErr) errors.email = emailErr;

        const pass = String(v.password || '');
        if (pass.length < 6) {
          errors.password = 'Mật khẩu phải có tối thiểu 6 ký tự.';
        }

        if (!applyErrors(form, errors)) return;

        let loggedInUser = null;
        if (DB.isServerOnline()) {
          try {
            const res = await DB.api.login({
              email: v.email.trim(),
              password: pass,
            });
            loggedInUser = res.user;
            const localMatch = store.users.find((u) => u.id === loggedInUser.id);
            if (localMatch) Object.assign(localMatch, loggedInUser);
            else store.users.push(loggedInUser);
            DB.save();
          } catch (err) {
            applyErrors(form, { [err.field || 'password']: err.message });
            return;
          }
        } else {
          const user = store.users.find(
            (u) => u.email.toLowerCase() === v.email.trim().toLowerCase()
          );
          if (!user) {
            applyErrors(form, { email: 'Tài khoản với email này chưa tồn tại.' });
            return;
          }
          if ((user.password || '123456') !== pass) {
            applyErrors(form, {
              password: 'Mật khẩu không chính xác (mật khẩu mẫu: 123456).',
            });
            return;
          }
          loggedInUser = user;
        }

        sessionStorage.setItem('eventora-user', loggedInUser.id);
        try {
          localStorage.setItem('eventora-user', loggedInUser.id);
        } catch {}
        handlePostAuthRedirect(loggedInUser, 'Chào mừng trở lại, ' + loggedInUser.name + '!');
        break;
      }

      case 'register': {
        const errors = {};
        const nameErr = validateFullName(v.name);
        if (nameErr) errors.name = nameErr;

        const emailErr = validateEmail(v.email);
        if (emailErr) errors.email = emailErr;
        else if (
          !DB.isServerOnline() &&
          store.users.some(
            (u) => u.email.toLowerCase() === v.email.trim().toLowerCase()
          )
        ) {
          errors.email = 'Email này đã được sử dụng cho tài khoản khác.';
        }

        const phoneClean = cleanPhone(v.phone);
        if (phoneClean) {
          const phoneErr = validatePhone(phoneClean);
          if (phoneErr) errors.phone = phoneErr;
          else if (
            !DB.isServerOnline() &&
            store.users.some((u) => u.phone && cleanPhone(u.phone) === phoneClean)
          ) {
            errors.phone = 'Số điện thoại này đã được đăng ký trước đó.';
          }
        }

        const address = String(v.address || '').trim();
        if (address.length < 5) {
          errors.address = 'Vui lòng nhập đầy đủ địa chỉ giao/lắp đặt (tối thiểu 5 ký tự).';
        }

        const pass = String(v.password || '');
        if (pass.length < 6) {
          errors.password = 'Mật khẩu phải có tối thiểu 6 ký tự.';
        }
        if (String(v.confirmPassword || '') !== pass) {
          errors.confirmPassword = 'Mật khẩu xác nhận không khớp.';
        }

        if (form.elements.terms && !form.elements.terms.checked) {
          errors.terms = 'Vui lòng đồng ý với Điều khoản dịch vụ và Chính sách bảo mật.';
        }

        if (!applyErrors(form, errors)) return;

        let nextUser = {
          id: DB.uid('U'),
          name: v.name.trim(),
          email: v.email.trim(),
          phone: phoneClean,
          password: pass,
          role: 'customer',
          address,
          avatar: '',
        };

        if (DB.isServerOnline()) {
          try {
            const res = await DB.api.register(nextUser);
            nextUser = res.user;
          } catch (err) {
            applyErrors(form, { [err.field || 'email']: err.message });
            return;
          }
        }

        store.users.push(nextUser);
        DB.save();
        sessionStorage.setItem('eventora-user', nextUser.id);
        try {
          localStorage.setItem('eventora-user', nextUser.id);
        } catch {}
        handlePostAuthRedirect(nextUser, 'Đăng ký tài khoản thành công!');
        break;
      }

      case 'profile': {
        const errors = {};
        const nameErr = validateFullName(v.name);
        if (nameErr) errors.name = nameErr;

        const phoneClean = cleanPhone(v.phone);
        if (phoneClean) {
          const phoneErr = validatePhone(phoneClean);
          if (phoneErr) errors.phone = phoneErr;
        }

        const newPass = String(v.newPassword || '');
        const currPass = String(v.currentPassword || '');
        if (newPass && newPass.length < 6) {
          errors.newPassword = 'Mật khẩu mới phải có tối thiểu 6 ký tự.';
        }
        if (!applyErrors(form, errors)) return;

        const activeUser = currentUser();
        const updatePayload = {
          id: activeUser.id,
          email: activeUser.email,
          name: v.name.trim(),
          phone: phoneClean,
          address: String(v.address || '').trim(),
          avatar: String(v.avatar || '').trim(),
          ...(newPass
            ? { currentPassword: currPass, newPassword: newPass }
            : {}),
        };

        if (DB.isServerOnline()) {
          try {
            const res = await DB.api.updateUser(updatePayload);
            Object.assign(activeUser, res.user);
          } catch (err) {
            applyErrors(form, { [err.field || 'name']: err.message });
            return;
          }
        } else {
          if (newPass) {
            if (currPass && currPass !== (activeUser.password || '123456')) {
              applyErrors(form, {
                currentPassword: 'Mật khẩu hiện tại không chính xác.',
              });
              return;
            }
            activeUser.password = newPass;
          }
          Object.assign(activeUser, {
            name: updatePayload.name,
            phone: updatePayload.phone,
            address: updatePayload.address,
            avatar: updatePayload.avatar,
          });
        }

        DB.save();
        render(false);
        toast('Đã cập nhật thông tin tài khoản.', 'success');
        break;
      }

      case 'admin-search':
        adminQuery = String(v.q || '').trim();
        adminPage = 1;
        $('#admin-content').innerHTML = adminContent();
        animateElementEnter($('#admin-content'));
        break;

      case 'admin-save': {
        const key = form.dataset.key;
        const id = form.dataset.id;
        const original = store[key].find((x) => x.id === id);
        const errors = {};
        const parsedRow = {
          ...original,
          id:
            id ||
            (key === 'coupons'
              ? String(v.name || '').trim().toUpperCase()
              : DB.uid(key[0].toUpperCase())),
        };

        for (const [name, type] of Object.entries(schema[key])) {
          const rawVal = v[name];
          if (name === 'name') {
            const trimmed = String(rawVal || '').trim();
            if (!trimmed) {
              errors.name = 'Tên không được để trống.';
            }
            parsedRow[name] = trimmed;
          } else if (type === 'number') {
            const num = Number(rawVal);
            if (rawVal === '' || !Number.isFinite(num)) {
              errors[name] = `${fieldNames[name] || name} phải là số hợp lệ.`;
            } else if (name === 'price' && num <= 0) {
              errors.price = 'Giá bán / giá thuê phải lớn hơn 0.';
            } else if (name === 'stock' && (!Number.isInteger(num) || num < 0)) {
              errors.stock = 'Số lượng tồn kho phải là số nguyên không âm (>= 0).';
            } else if (name === 'percent' && (num < 1 || num > 100)) {
              errors.percent = 'Phần trăm giảm giá phải nằm trong khoảng 1 – 100%.';
            } else if (name === 'rating' && (num < 0 || num > 5)) {
              errors.rating = 'Điểm đánh giá phải nằm trong khoảng 0 – 5.';
            } else if (num < 0) {
              errors[name] = `${fieldNames[name] || name} không được là số âm.`;
            }
            parsedRow[name] = num;
          } else if (type === 'email') {
            const err = validateEmail(rawVal);
            if (err) errors[name] = err;
            parsedRow[name] = String(rawVal || '').trim();
          } else if (type === 'json') {
            try {
              const parsed = JSON.parse(rawVal || '[]');
              if (!Array.isArray(parsed)) {
                errors[name] = 'Dữ liệu JSON bắt buộc phải là một mảng ([...]).';
              } else {
                parsedRow[name] = parsed;
              }
            } catch {
              errors[name] = 'Cú pháp JSON không hợp lệ.';
            }
          } else {
            parsedRow[name] = String(rawVal ?? '').trim();
          }
        }

        if (
          key === 'categories' &&
          store.categories.some(
            (x) => x.id !== id && x.name.toLowerCase() === parsedRow.name.toLowerCase()
          )
        ) {
          errors.name = 'Tên danh mục đã tồn tại.';
        }

        if (!id && store[key].some((x) => x.id === parsedRow.id)) {
          errors.name = 'Mã bản ghi đã tồn tại trong hệ thống.';
        }

        if (!applyErrors(form, errors)) return;

        if (
          key === 'categories' &&
          original &&
          original.name !== parsedRow.name
        ) {
          store.products.forEach((p) => {
            if (p.category === original.name) {
              p.category = parsedRow.name;
            }
          });
        }

        if (original) Object.assign(original, parsedRow);
        else store[key].push(parsedRow);

        DB.save();
        if (
          DB.isServerOnline() &&
          ['products', 'packages', 'categories', 'events'].includes(key)
        ) {
          await DB.api.adminMutate(key, original ? 'update' : 'create', parsedRow);
        }
        closeModal();
        $('#admin-content').innerHTML = adminContent();
        if (adminKey === 'dashboard') mountAdminCharts();
        toast('Đã lưu dữ liệu thành công!', 'success');
        break;
      }

      default:
        break;
    }
  } catch (error) {
    toast(error.message, 'danger');
  }
});

/* --------------------------------------------------------------------------
   KHỞI TẠO ỨNG DỤNG
   -------------------------------------------------------------------------- */

window.addEventListener('hashchange', () => render());

window.addEventListener('scroll', () => {
  if (typeof window.syncScrollProgressUI === 'function') {
    window.syncScrollProgressUI();
  } else {
    syncNavbarScroll();
  }
});

if (modal && typeof modal.addEventListener === 'function') {
  modal.addEventListener('hidden.bs.modal', () => {
    if (productViewerCleanup) {
      productViewerCleanup();
      productViewerCleanup = null;
    }
  });
}

const voucherGameModalEl = $('#voucherGameModal');
if (voucherGameModalEl && typeof voucherGameModalEl.addEventListener === 'function') {
  voucherGameModalEl.addEventListener('hidden.bs.modal', () => {
    disposeVoucherGame3D();
  });
}

['sideOffcanvas', 'mobileNavOffcanvas'].forEach((ocId) => {
  const ocEl = $('#' + ocId);
  if (ocEl && typeof ocEl.addEventListener === 'function') {
    ocEl.addEventListener('show.bs.offcanvas', () => {
      document.body?.classList?.add('drawer-active');
    });
    ocEl.addEventListener('hidden.bs.offcanvas', () => {
      document.body?.classList?.remove('drawer-active');
    });
  }
});

const backTopBtn = $('#top');
if (backTopBtn) {
  backTopBtn.onclick = () => window.scrollTo({ top: 0, behavior: 'smooth' });
}

if (localStorage.getItem('eventora-dark') === '1') {
  applyTheme(true);
} else {
  applyTheme(false);
}

let introTimer = null;
let introHideTimer = null;
let introVideoChecked = false;
let introVideoAvailable = false;

function closeCinematicIntro() {
  const el = $('#ev-intro');
  if (introTimer) {
    clearTimeout(introTimer);
    introTimer = null;
  }
  try {
    sessionStorage.setItem('eventora_intro_seen', '1');
  } catch {
    // Bỏ qua nếu trình duyệt chặn sessionStorage
  }
  if (!el) return;
  const video = $('#introVideo');
  if (video && typeof video.pause === 'function') {
    try {
      video.pause();
    } catch {}
  }
  if (!el.classList.contains('is-active') && !el.classList.contains('is-leaving')) {
    el.classList.add('is-done');
    el.setAttribute?.('aria-hidden', 'true');
    return;
  }
  el.classList.remove('is-active');
  el.classList.add('is-leaving');
  el.setAttribute?.('aria-hidden', 'true');
  if (introHideTimer) clearTimeout(introHideTimer);
  introHideTimer = setTimeout(() => {
    el.classList.remove('is-leaving', 'has-video');
    el.classList.add('is-done');
  }, 760);
}

function playCinematicIntro(forceReplay = false) {
  const el = $('#ev-intro');
  if (!el) return;

  let seen = false;
  try {
    seen = sessionStorage.getItem('eventora_intro_seen') === '1';
  } catch {
    seen = false;
  }
  if (!forceReplay && seen) {
    el.classList.remove('is-active', 'is-leaving');
    el.classList.add('is-done');
    el.setAttribute?.('aria-hidden', 'true');
    return;
  }

  if (introTimer) clearTimeout(introTimer);
  if (introHideTimer) clearTimeout(introHideTimer);

  // Reset animation trạng thái để chạy lại mượt mà khi bấm "Xem lại Intro"
  el.classList.remove('is-done', 'is-leaving', 'is-active', 'has-video');
  void el.offsetWidth;
  el.classList.add('is-active');
  el.setAttribute?.('aria-hidden', 'false');

  const startBrandTimer = () => {
    if (introTimer) clearTimeout(introTimer);
    introTimer = setTimeout(() => {
      closeCinematicIntro();
    }, 2450);
  };

  // Chế độ Video Intro tùy chọn: nếu có sẵn file assets/intro.mp4 thì tự phát toàn màn hình
  const video = $('#introVideo');
  if (video && typeof video.play === 'function' && typeof window !== 'undefined' && location.protocol !== 'about:') {
    const startVideoPlayback = () => {
      el.classList.add('has-video');
      if (introTimer) {
        clearTimeout(introTimer);
        introTimer = null;
      }
      try {
        video.currentTime = 0;
        const p = video.play();
        if (p && typeof p.catch === 'function') {
          p.catch(() => {
            el.classList.remove('has-video');
            startBrandTimer();
          });
        }
      } catch {
        el.classList.remove('has-video');
        startBrandTimer();
      }
    };

    video.onended = () => closeCinematicIntro();

    if (introVideoChecked) {
      if (introVideoAvailable) {
        startVideoPlayback();
      } else {
        startBrandTimer();
      }
      return;
    }

    startBrandTimer();
    video.onloadeddata = () => {
      introVideoChecked = true;
      introVideoAvailable = true;
      if (el.classList.contains('is-active')) {
        startVideoPlayback();
      }
    };
    video.onerror = () => {
      introVideoChecked = true;
      introVideoAvailable = false;
      el.classList.remove('has-video');
    };
    if (!video.getAttribute('src')) {
      video.setAttribute('src', 'assets/intro.mp4');
      try {
        video.load?.();
      } catch {}
    }
  } else {
    startBrandTimer();
  }
}

render(false);
syncNavbarScroll();
renderCompareBar();
syncMiniGameFab();
playCinematicIntro(false);
window.refreshScrollReveals?.();
window.refreshProEffects?.();
window.syncScrollProgressUI?.();

if (typeof document !== 'undefined' && typeof document.addEventListener === 'function') {
  document.addEventListener('DOMContentLoaded', () => syncMiniGameFab());
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && activeSidebarSubmenu) {
      closeSidebarSubmenu();
    }
  });
  document.addEventListener('click', (e) => {
    if (!activeSidebarSubmenu) return;
    if (e.target.closest?.('#ev-glass-sidebar') || e.target.closest?.('#ev-sb-submenu')) return;
    closeSidebarSubmenu();
  });
}

// Tự động kết nối tầng lưu trữ SQLite + JSON Sync khi chạy qua START.bat / server.py
if (typeof DB.bootstrapFromServer === 'function') {
  DB.bootstrapFromServer(1500).then((status) => {
    if (status?.online) {
      render(false);
    }
    syncMiniGameFab();
  });
}
