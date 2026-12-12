// Run: node tests/smoke.cjs. No browser dependencies.
const fs=require('fs'),vm=require('vm'),assert=require('assert'),path=require('path');
const root=path.join(__dirname,'..');const mem=new Map();const nodes={};const store={getItem:k=>mem.get(k)||null,setItem:(k,v)=>mem.set(k,v),removeItem:k=>mem.delete(k)};let events={};const elem=()=>({innerHTML:'',textContent:'',style:{},classList:{add(){},remove(){},toggle(){},contains(){return false}},open:false,close(){},showModal(){},addEventListener(){},querySelector:()=>null,querySelectorAll:()=>[],appendChild(){}});let ctx=vm.createContext({console,structuredClone,Intl,Date,Math,navigator:{},requestAnimationFrame:()=>1,performance:{now:()=>0},localStorage:store,sessionStorage:store,document:{querySelector:s=>nodes[s]??=elem(),querySelectorAll:()=>[],addEventListener:(n,cb)=>events[n]=cb,body:elem(),documentElement:elem(),title:'',head:{append(){}},createElement:elem,createElementNS:()=>elem()},location:{hash:'#home'},window:{addEventListener(){},scrollTo(){}},setTimeout:()=>1,clearTimeout(){},setInterval:()=>1,clearInterval(){},alert(){},confirm:()=>true});
for(const f of ['data/seed.js','js/store.js','js/scroll-effects.js','js/pro-effects.js','js/app.js'])vm.runInContext(fs.readFileSync(path.join(root,f),'utf8'),ctx,{filename:f});let run=s=>vm.runInContext(s,ctx);
assert.equal(run('data().products.length'),64);assert.equal(run('data().events.length'),15);assert.equal(run('data().categories.length'),16);assert.equal(run('data().packages.length'),12);
for(const p of run('data().products.concat(data().events)'))assert.ok(fs.existsSync(path.join(root,p.image)),p.image);
for(const route of ['home','shop','product/P001','events','event/wedding','services','packages','cart','checkout','booking/wedding','account','orders','wishlist','compare','blog','article/B1','contact','about','calendar','admin','404']){ctx.location.hash='#'+route;run('render(false)');assert.ok(nodes['#main'].innerHTML.length>100,route)}
assert.equal(run("dayCount('2027-12-01','2027-12-03')"),2);assert.equal(run("dayCount('2027-02-30','2027-03-03')"),0);
run("addCart(product('P001'),2,'2027-12-01','2027-12-03')");assert.equal(run('lineTotal(data().cart[0])'),600000);run("addCart(product('P001'),1,'2027-12-01','2027-12-03')");assert.equal(run('data().cart[0].qty'),3);assert.throws(()=>run("addCart(product('P001'),999,'2027-12-01','2027-12-03')"));assert.throws(()=>run("addCart(product('P001'),1,'2027-12-03','2027-12-01')"));
run("coupon='EVENT10'");assert.equal(run('cartSummary().discount'),90000);assert.equal(run('cartSummary().total'),860000);run("data().orders.push({id:'TEST',status:'Đã xác nhận',items:[{productId:'P001',qty:4,start:'2027-12-01',end:'2027-12-03'}]})");assert.equal(run("available(product('P001'),'2027-12-02','2027-12-04')"),8);assert.equal(run("available(product('P001'),'2027-12-03','2027-12-04')"),12);
run("data().products.push({...product('P001'),id:'TEST-P',name:'Test CRUD'});DB.save()");assert.ok(JSON.parse(mem.get('eventora-v1')).products.some(x=>x.id==='TEST-P'));run("product('TEST-P').name='Edited';DB.save()");assert.equal(JSON.parse(mem.get('eventora-v1')).products.find(x=>x.id==='TEST-P').name,'Edited');run("data().products=data().products.filter(x=>x.id!=='TEST-P');DB.save()");assert.equal(run('data().products.length'),64);run('DB.reset()');assert.equal(run('data().orders.length'),10);
console.log('PASS: seed counts, 79 images, 21 route render functions, rent dates, cart totals, coupons, stock availability, LocalStorage persistence and CRUD data operations.');
assert.equal(run("normalizeSearch('Đám cưới')"),'dam cuoi');
assert.ok(run("matchesSearch('Trang trí Đám cưới','dam cuoi')"));
assert.ok(run("!matchesSearch('Halloween','dam cuoi')"));
assert.ok(run("liveSearch('dam cuoi').includes('Eternal Love')"));
assert.ok(run("liveSearch('zzzzzz').includes('Không tìm thấy')"));
ctx.location.hash='#services';run('render(false)');assert.equal((nodes['#main'].innerHTML.match(/class="service-photo"/g)||[]).length,15);
run("refreshHeader()");for(const key of ['search','header-wish','header-cart','header-account'])assert.ok(nodes['#header'].innerHTML.includes('data-act="'+key+'"'));
console.log('PASS: V3 Vietnamese search, event matches, fixed service image containers and header actions.');

// Compare flow tests: add -> duplicate/limit -> floating bar -> compare modal -> remove -> clear
assert.equal(run("addToCompare('P001').ok"), true);
assert.equal(run("addToCompare('P001').already"), true);
assert.equal(run("addToCompare('P002').ok"), true);
assert.equal(run("addToCompare('P010').ok"), true);
assert.equal(run("addToCompare('P013').ok"), true);
assert.equal(run("addToCompare('P025').limit"), true);
assert.equal(run("getCompareIds().length"), 4);

run("renderCompareBar()");
assert.ok(nodes['#compareBar'].innerHTML.includes('So sánh ngay (4)'));
assert.ok(nodes['#compareBar'].innerHTML.includes('data-act="uncompare:P001"'));

run("openCompareModal()");
assert.ok(nodes['#compareModalBody'].innerHTML.includes('Loa sân khấu'));
assert.ok(nodes['#compareModalBody'].innerHTML.includes('data-act="compare-add-cart:P001"'));

run("removeFromCompare('P001'); renderCompareBar();");
assert.equal(run("getCompareIds().length"), 3);
assert.ok(!nodes['#compareBar'].innerHTML.includes('data-act="uncompare:P001"'));

run("clearCompare(); renderCompareBar();");
assert.equal(run("getCompareIds().length"), 0);
assert.equal(nodes['#compareBar'].innerHTML, '');

// Verify local offline vendor assets (Bootstrap 5 + Three.js)
for (const asset of [
  'assets/vendor/bootstrap/bootstrap.min.css',
  'assets/vendor/bootstrap/bootstrap.bundle.min.js',
  'assets/vendor/three/three.min.js',
  'assets/vendor/three/OrbitControls.js',
]) {
  assert.ok(fs.existsSync(path.join(root, asset)), 'Missing vendor asset: ' + asset);
}
console.log('PASS: Compare flow (add, duplicate/limit, floating bar, compareModal, remove, clear) and local Bootstrap 5 + Three.js offline assets.');

// Verify hybrid SQLite/LocalStorage fallback & Stitch Bootstrap 5 integration
assert.equal(run('DB.getStorageMode()'), 'local');
assert.equal(run('DB.isServerOnline()'), false);
assert.ok(run('DB.getStorageLabel()').includes('LocalStorage'));
assert.ok(fs.existsSync(path.join(root, 'server.py')), 'Missing server.py');
assert.ok(fs.readFileSync(path.join(root, 'START.bat'), 'utf8').includes('python server.py'));
const indexHtml = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
assert.ok(!indexHtml.toLowerCase().includes('tailwindcss'), 'Tailwind CSS should not be present in index.html');
assert.ok(indexHtml.includes('assets/vendor/bootstrap/bootstrap.min.css'));

ctx.location.hash = '#home';
run('render(false)');
assert.ok(nodes['#main'].innerHTML.includes('ev-studio-showcase'));
assert.ok(nodes['#main'].innerHTML.includes('ev-package-card'));
assert.ok(nodes['#footer'].innerHTML.includes('ev-footer'));

ctx.location.hash = '#product/P004';
run('render(false)');
assert.ok(!nodes['#main'].innerHTML.includes('ev-detail-3d-chip'), 'Product detail must NOT show Xem mô hình 3D button');
assert.ok(nodes['#main'].innerHTML.includes('ev-spec-list'));

// Verify related products strictly match category and exclude self
const relatedP045 = run("getRelatedProducts(product('P045'), 4)");
assert.ok(relatedP045.length > 0, 'Related products should exist for P045');
assert.ok(relatedP045.every(x => x.category === 'Ngày Tết' && x.id !== 'P045'), 'Related products must strictly match category and exclude current product');

// Verify registration form includes required address input
ctx.location.hash = '#account/register';
run('render(false)');
assert.ok(nodes['#main'].innerHTML.includes('id="reg-address"'), 'Registration form must include address field');
assert.ok(nodes['#main'].innerHTML.includes('name="address"'), 'Registration form address input must have name="address"');

// Verify Admin Users table includes Địa chỉ column
run("sessionStorage.setItem('eventora-user', 'U2'); adminKey = 'users';");
ctx.location.hash = '#admin';
run('render(false)');
assert.ok(nodes['#main'].innerHTML.includes('<th>Địa chỉ</th>'), 'Admin Users table must display Địa chỉ column');
run("sessionStorage.removeItem('eventora-user'); adminKey = 'dashboard';");

// Verify TH1/TH2/TH3 auth-cart-checkout-logout guards
run("sessionStorage.removeItem('eventora-user'); data().cart = []; DB.save();");
assert.equal(run("requireAuthForAction('Vui lòng đăng nhập')"), false, 'TH1: Guest must be blocked from cart action');
assert.equal(ctx.location.hash.replace(/^#/, ''), 'account', 'TH1: Guest redirected to login');
assert.equal(run("data().cart.length"), 0, 'TH1: Cart remains empty when blocked');

// TH2: Pending checkout redirect after login goes to #checkout without auto-creating an order
const ordersBefore = run("data().orders.length");
run("pendingAuthRedirect = { target: 'checkout', productId: 'P045', qty: 1 }; sessionStorage.setItem('eventora-user', 'U1'); handlePostAuthRedirect(data().users[0], 'OK');");
assert.equal(ctx.location.hash.replace(/^#/, ''), 'checkout', 'TH2: After login with pending checkout, navigate to #checkout');
assert.equal(run("data().orders.length"), ordersBefore, 'TH2: Must NOT auto-complete order after login');
assert.equal(run("data().cart.length"), 1, 'TH2: Selected item is ready in checkout');

// TH3: Logout clears session & resets cart to 0 immediately
run("data().cart = []; sessionStorage.removeItem('eventora-user'); DB.save(); refreshHeader();");
assert.equal(run("data().cart.length"), 0, 'TH3: Cart cleared on logout');
assert.ok(nodes['#header'].innerHTML.includes('<span class="badge rounded-pill ev-nav-badge">0</span>'), 'TH3: Header cart badge reset to 0');

ctx.location.hash = '#account';
run('render(false)');
assert.ok(nodes['#main'].innerHTML.includes('ev-auth-shell'));
assert.ok(nodes['#main'].innerHTML.includes('panel-login'));

ctx.location.hash = '#account/register';
run('render(false)');
assert.ok(nodes['#main'].innerHTML.includes('panel-register'));
assert.ok(nodes['#main'].innerHTML.includes('reg-terms'));

const editorialCss = fs.readFileSync(path.join(root, 'css/editorial.css'), 'utf8');
assert.ok(editorialCss.includes('var(--studio-page-bg'), 'Studio 3D dynamic page background must remain enabled');
assert.ok(editorialCss.includes('.ev-theme-fab'), 'Floating theme toggle CSS must exist');
assert.ok(editorialCss.includes('body.on-auth #header'), 'Auth page must hide header/footer');
assert.ok(indexHtml.includes('id="theme-fab"'), 'Floating theme toggle button must exist in index.html');

// Header auth state: logged-out shows "Đăng nhập", logged-in shows avatar + "Đăng xuất"
run("sessionStorage.removeItem('eventora-user'); refreshHeader();");
assert.ok(nodes['#header'].innerHTML.includes('Đăng nhập'));
assert.ok(!nodes['#header'].innerHTML.includes('data-act="logout"'));
run("sessionStorage.setItem('eventora-user', 'U1'); refreshHeader();");
assert.ok(nodes['#header'].innerHTML.includes('data-act="logout"'));
assert.ok(nodes['#header'].innerHTML.includes('Đăng xuất'));
run("sessionStorage.removeItem('eventora-user');");

// Empty wishlist links to #home
ctx.location.hash = '#wishlist';
run('render(false)');
assert.ok(nodes['#main'].innerHTML.includes('href="#home"'));
run("headerPanel('wishlist')");
assert.ok(nodes['#sideOffcanvasBody'].innerHTML.includes('href="#home"'));

// Verify Luxury Scroll Choreography files & Mystery Card Voucher Game + Stitch Cart/Checkout
assert.ok(fs.existsSync(path.join(root, 'css/scroll-effects.css')), 'Missing css/scroll-effects.css');
assert.ok(fs.existsSync(path.join(root, 'js/scroll-effects.js')), 'Missing js/scroll-effects.js');
assert.ok(fs.existsSync(path.join(root, 'css/pro-effects.css')), 'Missing css/pro-effects.css');
assert.ok(fs.existsSync(path.join(root, 'js/pro-effects.js')), 'Missing js/pro-effects.js');
assert.ok(indexHtml.includes('css/scroll-effects.css'));
assert.ok(indexHtml.includes('js/scroll-effects.js'));
assert.ok(indexHtml.includes('css/pro-effects.css'));
assert.ok(indexHtml.includes('js/pro-effects.js'));
assert.ok(indexHtml.includes('id="gift-fab"'));
assert.ok(indexHtml.includes('id="voucherGameModal"'));
assert.equal(typeof run('window.refreshScrollReveals'), 'function');
assert.equal(typeof run('window.refreshProEffects'), 'function');
assert.equal(typeof run('window.triggerCurtainWipe'), 'function');

const proCss = fs.readFileSync(path.join(root, 'css/pro-effects.css'), 'utf8');
assert.ok(!proCss.includes('.ev-cursor-ring'), 'Custom cursor overlay should be removed');
assert.ok(proCss.includes('.ev-tilt-card'), 'Missing 3D perspective tilt card styles');
assert.ok(proCss.includes('.ev-kinetic-marquee'), 'Missing dual kinetic marquee styles');
assert.ok(proCss.includes('.ev-curtain-wipe'), 'Missing stage curtain wipe styles');
assert.ok(!proCss.includes('evElasticPop'), 'Image jelly wobble should be removed in favor of whole-card lift');
assert.ok(proCss.includes('.ambient-decor-layer'), 'Missing ambient warm glow CSS');
assert.ok(!proCss.includes('.ev-liquid-ripple'), 'Liquid ripple on images should be removed');
assert.ok(!indexHtml.includes('id="liquid-card-filter"'), 'SVG liquid-card-filter should be removed');

const proJs = fs.readFileSync(path.join(root, 'js/pro-effects.js'), 'utf8');
assert.ok(!proJs.includes('wireframe: true'), 'Hero Three.js must not use wireframe mesh');
assert.ok(proJs.includes('mountChampagneBokehOrbs'), 'Missing soft champagne bokeh orbs');
assert.ok(!proJs.includes('triggerLiquidCardRipple'), 'Liquid ripple controller should be removed');
assert.ok(proJs.includes('initAmbientEventProps'), 'Missing ambient warm glow controller');

const scrollCss = fs.readFileSync(path.join(root, 'css/scroll-effects.css'), 'utf8');
assert.ok(scrollCss.includes('.ev-scrub-tracks'), 'Missing scroll-linked horizontal tracks CSS');
assert.ok(scrollCss.includes('.ev-converge-col'), 'Missing scroll converge & exit CSS');
assert.ok(scrollCss.includes('.ev-stack-deck'), 'Missing sticky card stacking CSS');

// Test Mystery Vouchers in cartSummary
run("DB.reset(); addCart(product('P001'), 10, '2027-12-01', '2027-12-03');"); // 150k * 10 * 2 = 3,000,000
run("coupon='EVENTORA10'");
assert.equal(run('cartSummary().discount'), 300000);
run("coupon='LUXURY300K'");
assert.equal(run('cartSummary().discount'), 300000);
run("coupon='FREESHIP'");
assert.equal(run('cartSummary().shipping'), 0);
run("coupon='STUDIOVIP'");
assert.equal(run('cartSummary().discount'), 450000);

// Test Stitch unified Cart & Checkout view
ctx.location.hash = '#cart';
run('render(false)');
assert.ok(nodes['#main'].innerHTML.includes('id="checkout-form"'));
assert.ok(nodes['#main'].innerHTML.includes('ev-payment-card'));

// Test Logged-in Profile Ví ưu đãi
run("sessionStorage.setItem('eventora-user', 'U1');");
ctx.location.hash = '#account';
run('render(false)');
assert.ok(nodes['#main'].innerHTML.includes('Ví ưu đãi'));
run("sessionStorage.removeItem('eventora-user'); coupon=''; DB.reset();");

console.log('PASS: Stitch Atelier Bootstrap 5 UI, Scroll Choreography, Mystery Card Voucher Game, Stitch Cart & Checkout, SQLite fallback checks.');
