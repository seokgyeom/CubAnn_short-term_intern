/* 손님 페이지 */
const me = { nick: '맛집탐험가', id: 'user1234', photo: '', email: 'user@example.com', phone: '010-0000-0000', allergies: ['새우'], allergyNote: '' };
const wishes = new Set([1, 2]);
const storeOf = id => STORES.find(s => s.id === Number(id));
const pre = (store, i, qty, opts = [], note = '') => { const m = storeOf(store).menus[i]; return { menu: m, name: m.name, qty, opts, note, sum: m.price * qty }; };

const visits = [
  { id: 1, store: storeOf(1), table: 'A1', date: today(), time: '18:00', people: 2, status: 'seated', items: [pre(1, 1, 2)],
    orders: [{ time: '18:20', items: [{ ...pre(1, 3, 1), state: 'done' }] }] },
  { id: 2, store: storeOf(1), table: 'A2', date: dayFrom(3), time: '18:00', people: 2, status: 'waiting', items: [pre(1, 0, 2, ['고추냉이 적게']), pre(1, 3, 1)], orders: [] },
  { id: 7, store: storeOf(2), table: 'A3', date: dayFrom(5), time: '19:00', people: 2, status: 'rejected', reason: '그 시간에는 단체 예약이 있어요.', items: [pre(2, 0, 1), pre(2, 1, 1)], orders: [] },
  { id: 5, store: storeOf(1), table: 'A3', date: dayFrom(-15), time: '18:00', people: 2, status: 'done', items: [pre(1, 0, 2), pre(1, 2, 1), pre(1, 3, 1)], orders: [] },
  { id: 6, store: storeOf(1), table: 'A2', date: dayFrom(-32), time: '12:00', people: 2, status: 'done', items: [pre(1, 0, 1), pre(1, 2, 1), pre(1, 3, 1)], orders: [] },
  { id: 3, store: storeOf(2), table: 'A1', date: dayFrom(-11), time: '12:00', people: 2, status: 'done', items: [pre(2, 0, 2)], orders: [] },
  { id: 4, store: storeOf(4), table: 'C1', date: dayFrom(-20), time: '19:00', people: 5, status: 'done', items: [pre(4, 0, 3), pre(4, 2, 1)], orders: [] },
];
const STATUS = { seated: ['이용 중', 'st-ok'], confirmed: ['예약 확정', 'st-ok'], waiting: ['예약 신청', 'st-up'], done: ['방문 완료', 'st-done'], rejected: ['예약 거절', 'st-no'] };

let store = STORES[0];            // 보고 있는 가게
let book = newBook();             // 작성 중인 예약
let dining = visits[0];           // 이용 중인 자리 (추가 주문)
let moreCart = [];                // 추가 주문에 담은 메뉴
let option = null;                // 메뉴 상세에서 고르는 중인 메뉴
let lastVisit = null, lastOrder = null, reviewing = null, reviewStars = 0, cancelling = null;
let query = '', sort = 'near';
let place = { ...PLACES[0], mine: false };   // 가게를 찾는 기준 위치
let recent = ['오마카세', '파스타', '탕수육'];
const emptyFilter = () => ({ date: null, time: null, cats: [] });
let filter = emptyFilter(), draft = emptyFilter();

function newBook() { return { date: null, time: null, people: 2, table: null, cart: [] }; }

/* 예시 예약 현황: 같은 가게·날짜·시간이면 항상 같은 자리가 마감으로 나옵니다. */
function isBooked(s, t, date, time) {
  let h = 7;
  for (const c of `${s.id}${t.name}${date}${time}`) h = (h * 31 + c.charCodeAt(0)) % 9973;
  return h % 4 === 0 || visits.some(v => v.store === s && v.table === t.name && v.date === date && v.time === time && !['done', 'rejected'].includes(v.status));
}
const freeTables = (s, date, time, people) => s.tables.filter(t => t.cap >= people && !isBooked(s, t, date, time));

/* ---------- 홈 ---------- */
const heart = s => `<button type="button" class="heart ${wishes.has(s.id) ? 'on' : ''}" data-act="wish" data-id="${s.id}" aria-label="${esc(s.name)} 찜" aria-pressed="${wishes.has(s.id)}">${wishes.has(s.id) ? '♥' : '♡'}</button>`;
const wishCount = s => (s.wish + (wishes.has(s.id) ? 1 : 0)).toLocaleString('ko-KR');
const storeCard = s => `<div class="card"><a class="card-link" href="#store" data-act="openStore" data-id="${s.id}" aria-label="${esc(s.name)}"></a>
  ${picture('thumb', s)}<div class="info"><div class="meta"><span class="tag">${s.cat}</span>${s.open} ~ ${s.close}</div><div class="name">${esc(s.name)}</div><div class="addr">${distanceText(s)} · ${esc(s.addr)}</div>
  <div class="bottom"><div class="stat"><span class="s"><i>★</i> ${average(s)}</span><span class="w">찜 ${wishCount(s)}</span></div>${heart(s)}</div></div></div>`;

function findStores() {
  const q = query.toLowerCase();
  const list = STORES.filter(s => {
    if (q && ![s.name, s.cat, s.addr, ...s.menus.map(m => m.name)].some(x => x.toLowerCase().includes(q))) return false;
    if (filter.cats.length && !filter.cats.includes(s.cat)) return false;
    if (filter.time && !hoursOf(s).includes(filter.time)) return false;
    if (filter.date && filter.time && !freeTables(s, filter.date, filter.time, 1).length) return false;
    return true;
  });
  const key = { near: s => -distance(s), rec: s => s.rec, star: s => Number(average(s)) || 0, wish: s => s.wish + (wishes.has(s.id) ? 1 : 0) }[sort];
  return list.sort((a, b) => key(b) - key(a));
}
const SORTS = { near: '가까운순', rec: '추천순', star: '별점순', wish: '찜순' };
render.home = () => {
  findMeOnce();
  $('#home-place').textContent = place.mine ? '내 위치' : place.name;
  const now = visits.find(v => v === dining && v.status === 'seated') || visits.find(v => v.status === 'seated');
  $('#home-now').innerHTML = now ? `<a class="now" href="#order-more" data-act="orderMore" data-id="${now.id}"><span class="now-ic">${now.store.emoji}</span><span class="now-t"><b>${esc(now.store.name)} 이용 중</b>${esc(now.table)} 자리${now.people ? ` · ${now.people}명` : ''}</span><span class="now-go">추가 주문</span></a>` : '';
  $('#home-q').textContent = query || '가게 이름, 메뉴 검색';
  $('#home-clear').hidden = !query;
  const picked = [filter.date && dateLabel(filter.date), filter.time, ...filter.cats].filter(Boolean);
  $('#filter-btn').classList.toggle('on', picked.length > 0);
  $('#home-filter').innerHTML = picked.map(p => `<span class="tag">${p}</span>`).join(' ');
  $('#home-sort').textContent = SORTS[sort] + ' ▾';
  const list = findStores();
  $('#home-count').textContent = list.length;
  $('#home-list').innerHTML = list.map(storeCard).join('') || '<div class="empty-state">조건에 맞는 가게가 없어요<br><button type="button" class="edit" data-act="clearAll">검색과 필터 초기화</button></div>';
};
act.wish = el => {
  const id = Number(el.dataset.id);
  wishes.has(id) ? wishes.delete(id) : wishes.add(id);
  redraw();
};
act.openStore = el => { store = storeOf(el.dataset.id); };
act.clearSearch = () => { query = ''; render.home(); };
act.clearAll = () => { query = ''; filter = emptyFilter(); render.home(); };
act.openSort = () => {
  $('#sort-list').innerHTML = Object.entries(SORTS).map(([k, l]) => `<button type="button" data-act="sort" data-id="${k}">${l}${k === sort ? '<span style="color:var(--pri)">✓</span>' : ''}</button>`).join('');
  openSheet('sort');
};
act.sort = el => { sort = el.dataset.id; closeSheets(); render.home(); };

/* 위치: 처음에는 내 위치, 알 수 없으면 고른 지역 기준 */
function kmBetween(lat, lng, s) {    // 두 좌표 사이 거리(km)
  const r = Math.PI / 180, a = Math.sin((s.lat - lat) * r / 2) ** 2
    + Math.cos(s.lat * r) * Math.cos(lat * r) * Math.sin((s.lng - lng) * r / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(a));
}
const distance = s => kmBetween(place.lat, place.lng, s);
const distanceText = s => { const d = distance(s); return d < 1 ? `${Math.max(10, Math.round(d * 100) * 10)}m` : `${d < 100 ? d.toFixed(1) : Math.round(d)}km`; };
let askedPlace = false, placeTry = 0;
function findMe(done) {
  const n = ++placeTry;
  const no = () => { if (n === placeTry) done(false); };
  if (!navigator.geolocation) return no();
  navigator.geolocation.getCurrentPosition(p => {
    if (n !== placeTry) return;     // 기다리는 동안 다른 위치를 골랐으면 무시
    if (kmBetween(p.coords.latitude, p.coords.longitude, PLACES[0]) > AREA.km) return done(false, `${AREA.name} 밖이라`);
    place = { name: '내 위치', lat: p.coords.latitude, lng: p.coords.longitude, mine: true };
    done(true);
  }, no, { timeout: 8000, maximumAge: 300000 });
}
const homeOpen = () => $('.screen.active').dataset.screen === 'home';
function findMeOnce() {
  if (askedPlace) return;
  askedPlace = true;
  findMe((ok, why = '내 위치를 알 수 없어') => {
    if (homeOpen()) render.home();
    if (!ok) toast(`${why} ${place.name} 기준으로 보여드려요`);
  });
}
const drawPlaces = () => { $('#place-list').innerHTML = PLACES.map((p, i) => `<button type="button" class="opt ${!place.mine && p.name === place.name ? 'on' : ''}" data-act="pickPlace" data-id="${i}">${p.name}</button>`).join(''); };
act.openPlace = () => { $('#place-note').textContent = place.mine ? '지금 내 위치 기준으로 보고 있어요.' : ''; drawPlaces(); openSheet('place'); };
const placeChanged = () => { sort = 'near'; closeSheets(); render.home(); };
act.pickPlace = el => { placeTry++; place = { ...PLACES[el.dataset.id], mine: false }; placeChanged(); };
act.useMyPlace = () => {
  $('#place-note').textContent = '내 위치를 찾는 중이에요.';
  findMe((ok, why) => { if (ok) placeChanged(); else $('#place-note').textContent = why ? `지금은 ${AREA.name} 가게만 있어요. 아래에서 지역을 골라주세요.` : '내 위치를 알 수 없어요. 위치 권한을 허용하거나 아래에서 골라주세요.'; });
};

/* 필터 */
const FILTER_TIMES = Array.from({ length: 14 }, (_, i) => pad(i + 9) + ':00');
makeCalendar('filter', date => { draft.date = date; if (draft.time && isPast(date, draft.time)) draft.time = null; drawFilter(); });
function drawFilter() {
  drawCalendar('filter');
  $('#filter-times').innerHTML = FILTER_TIMES.map(t => `<button type="button" class="time ${draft.time === t ? 'on' : ''}" data-act="filterTime" data-id="${t}" ${draft.date && isPast(draft.date, t) ? 'disabled' : ''}>${t}</button>`).join('');
  $('#filter-cats').innerHTML = CATEGORIES.map(c => `<button type="button" class="opt ${draft.cats.includes(c) ? 'on' : ''}" data-act="filterCat" data-id="${c}">${c}</button>`).join('');
}
act.openFilter = () => { draft = { ...filter, cats: [...filter.cats] }; calendars.filter.picked = draft.date; drawFilter(); openSheet('filter'); };
act.filterTime = el => { draft.time = draft.time === el.dataset.id ? null : el.dataset.id; drawFilter(); };
act.filterCat = el => { const c = el.dataset.id; draft.cats = draft.cats.includes(c) ? draft.cats.filter(x => x !== c) : [...draft.cats, c]; drawFilter(); };
act.resetFilter = () => { draft = emptyFilter(); calendars.filter.picked = null; drawFilter(); };
act.applyFilter = () => { filter = draft; closeSheets(); render.home(); };

/* 검색 */
render.search = () => {
  $('#q').value = query;
  $('#recent').innerHTML = recent.map((r, i) => `<div class="set-row"><a href="#home" data-act="searchFor" data-v="${esc(r)}" style="flex:1">${esc(r)}</a><button type="button" class="note" data-act="removeRecent" data-id="${i}" aria-label="${esc(r)} 삭제" style="padding:6px 8px">✕</button></div>`).join('') || '<p class="note">검색 기록이 없어요.</p>';
};
function search(word) {
  query = word.trim();
  if (query) recent = [query, ...recent.filter(r => r !== query)].slice(0, 8);
}
act.searchFor = el => search(el.dataset.v);
act.searchNow = () => search($('#q').value);
act.removeRecent = el => { recent.splice(el.dataset.id, 1); render.search(); };
act.clearRecent = () => { recent = []; render.search(); };
$('#q').addEventListener('keydown', e => { if (e.key === 'Enter' && !e.isComposing) { search(e.target.value); location.hash = '#home'; } });

render.wish = () => {
  $('#wish-list').innerHTML = STORES.filter(s => wishes.has(s.id)).map(storeCard).join('') || '<div class="empty-state">찜한 가게가 없어요</div>';
};

/* ---------- 가게 ---------- */
const myAllergy = m => allergyHits(m, [...me.allergies, ...splitNames(me.allergyNote)]);
const warnHtml = m => myAllergy(m).length ? `<span class="warn">내 알레르기: ${esc(myAllergy(m).join(', '))}</span>` : '';
const menuInner = m => `${picture('ph', m)}<div class="mi"><div class="mn"><span>${esc(m.name)}</span><span class="mp">${won(m.price)}</span></div><div class="md">${esc(m.desc)}</div><div class="md">알레르기: ${esc(m.allergens.join(', ')) || '없음'}</div>${warnHtml(m)}</div>`;
render.store = () => {
  $('#st-hero').innerHTML = picture('pic', store);
  $('#st-hero').className = 'hero ' + store.color;
  $('#st-info').innerHTML = `<div class="t"><div><span class="tag">${store.cat}</span><h2 style="margin-top:6px">${esc(store.name)}</h2><div class="addr">${esc(store.addr)} · ${store.open} ~ ${store.close}</div></div>${heart(store)}</div>
    <div class="badges"><div class="badge"><i style="color:var(--star)">★</i>별점 ${average(store)}</div><div class="badge"><i style="color:var(--heart)">♥</i>찜 ${wishCount(store)}</div></div>`;
  $('#st-menu').innerHTML = store.menus.map(m => `<button type="button" class="menu-item menu-btn" data-act="menuInfo" data-id="${m.id}">${menuInner(m)}</button>`).join('');
  $('#st-seat').innerHTML = boardHtml(store.tables, () => ({}));
  $('#st-review').innerHTML = reviewSummary(store) + store.reviews.map(r => reviewHtml(r)).join('');
};

/* 가게 화면에서 메뉴를 누르면 설명을 보여줍니다. */
act.menuInfo = el => {
  const m = store.menus.find(x => x.id === Number(el.dataset.id));
  $('#mi-body').innerHTML = `${picture('photo-box g8', m)}<h3 style="margin:14px 0 4px">${esc(m.name)}</h3><p class="note">${esc(m.desc)}</p><b style="display:block;margin-top:8px;font-size:18px">${won(m.price)}</b>
    <h4>알레르기 정보</h4><p>${esc(m.allergens.join(', ')) || '없음'}</p>${warnHtml(m)}
    ${m.groups.length ? `<h4>고를 수 있는 옵션</h4>${m.groups.map(g => `<p><b>${esc(g.name)}</b> <span class="note">${g.options.map(o => esc(o.name) + (o.price ? ` +${won(o.price)}` : '')).join(', ')}</span></p>`).join('')}` : ''}`;
  openSheet('menu-info');
};

/* ---------- 예약: 날짜 → 시간 → 인원 → 자리 ---------- */
function startBook(s) {
  store = s;
  book = newBook();
  book.date = filter.date;
  if (filter.time && filter.date && hoursOf(s).includes(filter.time) && !isPast(filter.date, filter.time)) book.time = filter.time;
  makeCalendar('reserve', date => { book.date = date; if (book.time && isPast(date, book.time)) book.time = null; drawReserve(); });
  if (book.date) { calendars.reserve.picked = book.date; const [y, m] = book.date.split('-'); calendars.reserve.month = new Date(y, m - 1, 1); }
}
act.startBook = () => startBook(store);
act.bookAgain = el => startBook(visits.find(v => v.id === Number(el.dataset.id)).store);
function drawReserve() {
  const ready = book.date && book.time;
  const t = store.tables.find(x => x.id === book.table);
  if (t && (!ready || t.cap < book.people || isBooked(store, t, book.date, book.time))) book.table = null;
  $('#rs-times').innerHTML = hoursOf(store).map(h => `<button type="button" class="time ${book.time === h ? 'on' : ''}" data-act="bookTime" data-id="${h}" ${!book.date || isPast(book.date, h) ? 'disabled' : ''}>${h}</button>`).join('');
  $('#rs-people').textContent = book.people + '명';
  $('#rs-note').textContent = !book.date ? '날짜를 먼저 골라주세요.' : !book.time ? '시간을 골라주세요.' : `흐린 자리는 ${book.people}명이 앉을 수 없어요.`;
  $('#rs-board').innerHTML = boardHtml(store.tables, x => {
    if (!ready) return { cls: 'small-cap', off: true };
    if (isBooked(store, x, book.date, book.time)) return { cls: 'x', note: '마감', off: true };
    if (x.cap < book.people) return { cls: 'small-cap', off: true };
    return { cls: x.id === book.table ? 's' : '' };
  }, 'bookTable');
  const next = $('#rs-next');
  next.disabled = !book.table;
  next.textContent = book.table ? `${store.tables.find(x => x.id === book.table).name} 자리로 다음` : '자리를 골라주세요';
}
render.reserve = () => { if (!calendars.reserve) startBook(store); drawCalendar('reserve'); drawReserve(); };
act.bookTime = el => { book.time = el.dataset.id; drawReserve(); };
act.bookPeople = el => { const max = Math.max(...store.tables.map(t => t.cap)); book.people = Math.min(max, Math.max(1, book.people + Number(el.dataset.v))); if (Number(el.dataset.v) > 0 && book.people === max) toast(`한 자리에 최대 ${max}명까지 앉을 수 있어요`); drawReserve(); };
act.bookTable = el => { book.table = Number(el.dataset.id); drawReserve(); };
act.toMenu = () => { location.hash = '#reserve-menu'; };

/* ---------- 메뉴 고르기 (예약 / 추가 주문 공통) ---------- */
const pickRow = (m, cart, mode) => {
  const n = cart.filter(i => i.menu === m).reduce((a, i) => a + i.qty, 0);
  return `<a class="menu-item" href="#menu-option" data-act="openMenu" data-id="${m.id}" data-v="${mode}">${menuInner(m).replace(/<\/div>$/, n ? ` <span class="picked">${n}개 담음</span></div>` : '</div>')}</a>`;
};
const cartHtml = (cart, mode) => cart.map((i, n) => `<div class="cart-row"><div><b>${esc(i.name)} ${i.qty}</b>${itemDetail(i)}<div>${won(i.sum)}</div></div><button type="button" class="edit red" data-act="removeCart" data-id="${n}" data-v="${mode}">빼기</button></div>`).join('');
const countOf = cart => cart.reduce((a, i) => a + i.qty, 0);
const cartBar = (cart, mode) => cart.length ? `<button type="button" data-act="openCart" data-v="${mode}"><span>담은 메뉴 <b>${countOf(cart)}개</b></span><span>${won(sumOf(cart))} · 보기 ▴</span></button>` : '';
const itemDetail = i => (i.opts.length ? `<div class="note">${i.opts.map(esc).join(', ')}</div>` : '') + (i.note ? `<div class="note">요청: ${esc(i.note)}</div>` : '');
const cartOf = mode => mode === 'more' ? moreCart : book.cart;
act.openCart = el => { $('#cart-list').innerHTML = cartHtml(cartOf(el.dataset.v), el.dataset.v); openSheet('cart'); };
act.removeCart = el => {
  const cart = cartOf(el.dataset.v);
  cart.splice(el.dataset.id, 1);
  redraw();
  $('#cart-list').innerHTML = cartHtml(cart, el.dataset.v);
  if (!cart.length) closeSheets();
};

/* 자주 주문한 메뉴: 이 가게를 이용하면서 두 번 이상 주문한 메뉴를 많은 순서로 */
function oftenMenus(s) {
  const n = new Map();
  if (document.body.classList.contains('from-qr') && !visits.includes(dining)) return [];   // 누구인지 모르는 손님
  visits.filter(v => v.store === s && ['done', 'seated'].includes(v.status))
    .forEach(v => new Set([...v.items, ...v.orders.flatMap(o => o.items)].map(i => i.menu)).forEach(m => n.set(m, (n.get(m) || 0) + 1)));
  return [...n].filter(([, c]) => c >= 2).sort((a, b) => b[1] - a[1]);
}
const oftenHtml = (s, mode) => {
  const list = oftenMenus(s);
  return list.length ? `<h2 class="cart-h">자주 주문한 메뉴</h2><div class="often">${list.map(([m, c]) => `<a href="#menu-option" data-act="openMenu" data-id="${m.id}" data-v="${mode}">${picture('ph', m)}<b>${esc(m.name)}</b><span>${won(m.price)}</span><small>${c}번 주문</small>${myAllergy(m).length ? '<small class="bad">알레르기 주의</small>' : ''}</a>`).join('')}</div><h2 class="cart-h">전체 메뉴</h2>` : '';
};

render['reserve-menu'] = () => {
  if (!book.table) return 'reserve';
  $('#rm-list').innerHTML = store.menus.map(m => pickRow(m, book.cart, 'reserve')).join('');
  $('#rm-often').innerHTML = oftenHtml(store, 'reserve');
  $('#rm-bar').innerHTML = cartBar(book.cart, 'reserve');
  $('#rm-bar').hidden = !book.cart.length;
  const has = book.cart.length > 0;
  $('#rm-pay').hidden = has === false;
  $('#rm-pay').textContent = `${won(sumOf(book.cart))} 결제하기`;
  $('#rm-skip').className = has ? 'btn ghost wide' : 'btn pri';
};

act.openMenu = el => {
  const s = el.dataset.v === 'more' ? dining.store : store;
  option = { mode: el.dataset.v, menu: s.menus.find(m => m.id === Number(el.dataset.id)), qty: 1 };
};
render['menu-option'] = () => {
  if (!option) return 'home';
  const m = option.menu;
  $('#mo-body').innerHTML = `<div class="block">${picture('photo-box g8', m)}<h2 style="font-size:20px;margin:14px 0 4px">${esc(m.name)}</h2><p class="note">${esc(m.desc)}</p><b style="display:block;margin-top:8px;font-size:18px">${won(m.price)}</b></div>
    <div class="block"><h2>알레르기 정보</h2><p class="note">${esc(m.allergens.join(', ')) || '없음'}</p>${warnHtml(m)}</div>
    ${m.groups.map((g, gi) => `<div class="block"><h2>${esc(g.name)} ${g.required ? '<span class="need">필수</span>' : ''}${g.multiple ? '<span class="note">여러 개 가능</span>' : ''}</h2>
      ${g.options.map((o, oi) => `<label class="choice"><input type="${g.multiple ? 'checkbox' : 'radio'}" name="mo-${gi}" value="${oi}" ${g.required && !g.multiple && oi === 0 ? 'checked' : ''}>${esc(o.name)}${o.price ? `<span>+${won(o.price)}</span>` : ''}</label>`).join('')}</div>`).join('')}
    <div class="block"><h2>요청 사항</h2><textarea class="input" id="mo-note" maxlength="200" placeholder="예: 새우는 다른 재료로 바꿔주세요" aria-label="요청 사항"></textarea><p class="note" style="margin-top:6px">가게 사정에 따라 어려울 수 있어요.</p></div>
    <div class="block head-row"><h2>수량</h2><div class="qty" style="margin:0"><button type="button" data-act="optQty" data-v="-1" aria-label="수량 줄이기">−</button><span id="mo-qty">1</span><button type="button" data-act="optQty" data-v="1" aria-label="수량 늘리기">+</button></div></div>`;
  drawOption();
};
function pickedOptions() {
  return option.menu.groups.flatMap((g, gi) => checkedOf(gi).map(i => ({ ...g.options[i], label: g.multiple ? g.options[i].name : `${g.name} ${g.options[i].name}` })));
}
const checkedOf = gi => $$(`input[name="mo-${gi}"]:checked`).map(i => Number(i.value));
const optionSum = () => (option.menu.price + pickedOptions().reduce((a, o) => a + o.price, 0)) * option.qty;
function drawOption() { $('#mo-qty').textContent = option.qty; $('#mo-add').textContent = `${won(optionSum())} 담기`; }
$('#mo-body').addEventListener('change', drawOption);
act.optQty = el => { option.qty = Math.min(20, Math.max(1, option.qty + Number(el.dataset.v))); drawOption(); };
act.addCart = () => {
  const missing = option.menu.groups.find((g, gi) => g.required && !checkedOf(gi).length);
  if (missing) return toast(`${missing.name}을(를) 골라주세요`);
  cartOf(option.mode).push({ menu: option.menu, name: option.menu.name, qty: option.qty, opts: pickedOptions().map(o => o.label), note: $('#mo-note').value.trim(), sum: optionSum() });
  if (stack.length > 1) history.back(); else location.hash = option.mode === 'more' ? '#order-more' : '#reserve-menu';
};

/* ---------- 결제와 예약 완료 ---------- */
const tableName = () => store.tables.find(t => t.id === book.table).name;
const bookRows = (s, date, time, table, people) => row('가게', esc(s.name)) + row('일시', `${dateLabel(date)} ${time}`) + row('자리', `${esc(table)} · ${people}명`);
const itemRows = items => items.map(i => `<div class="sum-row"><span>${esc(i.name)} ${i.qty}${itemDetail(i)}</span><b>${won(i.sum)}</b></div>`).join('');
render.pay = () => {
  if (!book.table || !book.cart.length) return 'home';
  $('#pay-info').innerHTML = `<h2>예약 내용</h2>` + bookRows(store, book.date, book.time, tableName(), book.people) + itemRows(book.cart);
  $('#pay-total').textContent = won(sumOf(book.cart));
};
function finishBook(items) {
  lastVisit = { id: newId(), store, table: tableName(), date: book.date, time: book.time, people: book.people, status: 'waiting', items, orders: [] };
  visits.push(lastVisit);
  book = newBook();
  calendars.reserve = null;
}
act.pay = () => { finishBook(book.cart); location.hash = '#pay-done'; };
act.bookOnly = () => { finishBook([]); location.hash = '#seat-done'; };
const doneRows = () => { const v = lastVisit; return bookRows(v.store, v.date, v.time, v.table, v.people) + (v.items.length ? row('결제 금액', won(sumOf(v.items))) : row('메뉴', '가게에서 주문')); };
render['pay-done'] = () => { if (!lastVisit) return 'home'; $('#pay-receipt').innerHTML = doneRows(); };
render['seat-done'] = () => { if (!lastVisit) return 'home'; $('#seat-receipt').innerHTML = doneRows(); };

/* ---------- 예약 내역 ---------- */
render.visits = () => {
  const card = v => {
    const [label, cls] = STATUS[v.status];
    const btn = v.status === 'seated' ? `<a class="strong" href="#order-more" data-act="orderMore" data-id="${v.id}">추가 주문</a>`
      : v.status === 'done' ? `${v.reviewed ? '<span class="reviewed">리뷰 작성 완료</span>' : `<a href="#review-write" data-act="writeReview" data-id="${v.id}">리뷰 쓰기</a>`}<a href="#reserve" data-act="bookAgain" data-id="${v.id}">다시 예약</a>`
      : v.status === 'rejected' ? `<a href="#reserve" data-act="bookAgain" data-id="${v.id}">다시 예약</a>`
      : `<button type="button" data-act="askCancel" data-id="${v.id}">예약 취소</button>`;
    return `<div class="hist"><div class="hh"><span class="status ${cls}">${label}</span><span class="note">${dot(v.date)}</span></div>
      <a class="hb" href="#store" data-act="openStore" data-id="${v.store.id}">${picture('thumb', v.store)}<div><div class="hn">${esc(v.store.name)}</div><div class="hd">${v.time} · ${esc(v.table)} 자리${v.people ? ` · ${v.people}명` : ''}</div><div class="hd">${esc(itemNames(v.items)) || '메뉴는 가게에서 주문'}</div></div></a>${v.status === 'rejected' ? `<div class="refund"><p>거절 이유: ${esc(v.reason)}</p>${v.items.length ? `<b>${won(sumOf(v.items))} 전액 환불</b>` : ''}</div>` : ''}<div class="ha">${btn}</div></div>`;
  };
  const when = v => v.date + v.time;
  $('#visits-up').innerHTML = visits.filter(v => v.status !== 'done').sort((a, b) => when(a).localeCompare(when(b))).map(card).join('') || '<div class="empty-state">방문 예정인 예약이 없어요</div>';
  $('#visits-past').innerHTML = visits.filter(v => v.status === 'done').sort((a, b) => when(b).localeCompare(when(a))).map(card).join('');
};
act.askCancel = el => {
  cancelling = visits.find(v => v.id === Number(el.dataset.id));
  $('#cancel-text').textContent = `${cancelling.store.name} · ${dateLabel(cancelling.date)} ${cancelling.time} · ${cancelling.people}명`;
  openSheet('cancel');
};
act.cancelVisit = () => { visits.splice(visits.indexOf(cancelling), 1); closeSheets(); render.visits(); toast('예약을 취소했어요'); };

/* 리뷰 쓰기 */
act.writeReview = el => { reviewing = visits.find(v => v.id === Number(el.dataset.id)); reviewStars = 0; $('#review-text').value = ''; };
const drawStars = () => { $('#review-stars').innerHTML = [1, 2, 3, 4, 5].map(n => `<button type="button" class="${n <= reviewStars ? 'on' : ''}" data-act="star" data-id="${n}" aria-label="${n}점">★</button>`).join(''); };
render['review-write'] = () => { if (!reviewing) return 'visits/past'; $('#review-store').textContent = `${reviewing.store.name}, 어떠셨나요?`; drawStars(); };
act.star = el => { reviewStars = Number(el.dataset.id); drawStars(); };
act.saveReview = () => {
  const text = $('#review-text').value.trim();
  if (!reviewStars) return toast('별점을 골라주세요');
  if (!text) return fail($('#review-text'), '리뷰 내용을 적어주세요');
  reviewing.store.reviews.unshift({ id: newId(), user: me.nick, stars: reviewStars, text, date: today(), reply: '' });
  reviewing.reviewed = true;
  reviewing = null;
  toast('리뷰를 등록했어요');
  if (stack.length > 1) history.back(); else location.hash = '#visits/past';
};

/* ---------- 추가 주문 (식사 후 결제) ---------- */
act.orderMore = el => { const v = visits.find(x => x.id === Number(el.dataset.id)); if (dining !== v) moreCart = []; dining = v; };
render['order-more'] = () => {
  if (!dining) return 'home';
  $$('[data-table-name]').forEach(e => { e.textContent = `${dining.store.name} · ${dining.table}`; });
  $('#om-list').innerHTML = dining.store.menus.map(m => pickRow(m, moreCart, 'more')).join('');
  $('#om-often').innerHTML = oftenHtml(dining.store, 'more');
  $('#om-bar').innerHTML = cartBar(moreCart, 'more');
  $('#om-order').disabled = !moreCart.length;
  $('#om-order').textContent = moreCart.length ? `${won(sumOf(moreCart))} 주문하기` : '메뉴를 골라주세요';
  const line = i => `<div class="sum-row"><span>${esc(i.name)} ${i.qty} <span class="status ${COOK[i.state][1]}">${COOK[i.state][0]}</span>${itemDetail(i)}</span><b>${won(i.sum)}</b></div>`;
  $('#om-history').innerHTML = `<div class="block"><div class="note">식사 후 낼 금액</div><div class="total">${won(dining.orders.reduce((a, o) => a + sumOf(o.items), 0))}</div></div>`
    + (dining.orders.map(o => `<div class="block"><div class="head-row"><h2>추가 주문</h2><span class="note">${o.time}</span></div>${o.items.map(line).join('')}</div>`).reverse().join('') || '<div class="empty-state">아직 주문한 메뉴가 없어요</div>')
    + (dining.items.length ? `<div class="block"><div class="head-row"><h2>예약 메뉴</h2><span class="note">결제 완료</span></div>${itemRows(dining.items)}</div>` : '');
};
act.placeOrder = () => {
  const d = new Date();
  lastOrder = { time: `${pad(d.getHours())}:${pad(d.getMinutes())}`, items: moreCart.map(i => ({ ...i, state: 'received' })) };
  if (!visits.includes(dining) && !document.body.classList.contains('from-qr')) {   // 예약 없이 앱에서 QR을 찍은 손님
    Object.assign(dining, { id: newId(), date: today(), time: lastOrder.time, status: 'seated' });
    visits.push(dining);
  }
  dining.orders.push(lastOrder);
  moreCart = [];
  location.hash = '#order-done';
};
render['order-done'] = () => { if (!lastOrder) return 'order-more'; $('#od-receipt').innerHTML = row('자리', `${esc(dining.store.name)} · ${esc(dining.table)}`) + itemRows(lastOrder.items) + row('이번 주문', won(sumOf(lastOrder.items))); };

/* ---------- QR 찍기: 테이블 QR을 읽으면 그 자리의 추가 주문 화면을 엽니다 ---------- */
const video = $('#scan-video');
let camera = null, scanTimer = 0, scanTry = 0;
const scanMsg = t => { $('#scan-msg').textContent = t; };
const loadQrReader = () => window.jsQR ? Promise.resolve() : new Promise((ok, no) => {
  const s = document.createElement('script');
  s.src = 'js/lib/jsQR.js'; s.onload = ok; s.onerror = () => { s.remove(); no(new Error('jsQR')); };
  document.head.append(s);
});
function readQr(source, w, h, max) {      // 그림에서 QR 글자를 읽습니다. 없으면 undefined
  const k = Math.min(1, max / Math.max(w, h)), c = document.createElement('canvas');
  c.width = Math.round(w * k); c.height = Math.round(h * k);
  const g = c.getContext('2d', { willReadFrequently: true });
  g.drawImage(source, 0, 0, c.width, c.height);
  return jsQR(g.getImageData(0, 0, c.width, c.height).data, c.width, c.height)?.data;
}
const tokenOf = text => { try { return new URL(text).searchParams.get('qr'); } catch { return null; } };
function openTable({ store: s, table }) {
  const here = v => v.status === 'seated' && v.store === s && v.table === table.name;
  if (!dining || dining.store !== s || dining.table !== table.name) moreCart = [];
  if (!dining || !here({ status: 'seated', ...dining })) dining = visits.find(here) || { store: s, table: table.name, items: [], orders: [] };
  toast(`${s.name} ${table.name} 자리예요`);
  replacing = true;
  location.replace('#order-more');
}
function scanned(text) {
  const found = findTableByQr(tokenOf(text));
  if (found) openTable(found); else scanMsg('테이블잇 QR이 아니에요. 테이블에 붙은 QR을 찍어주세요.');
  return !!found;
}
function stopCamera() {
  scanTry++;
  clearTimeout(scanTimer);
  camera?.getTracks().forEach(t => t.stop());
  camera = null; video.srcObject = null; video.hidden = true;
}
async function startCamera() {
  stopCamera();
  const n = scanTry;
  scanMsg('카메라를 여는 중이에요.');
  try {
    await loadQrReader();
    const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
    if (n !== scanTry) return stream.getTracks().forEach(t => t.stop());   // 그사이 화면을 나갔으면 끄기
    camera = stream; video.srcObject = stream; video.hidden = false;
    await video.play();
  } catch {
    if (n !== scanTry) return;
    stopCamera();
    return scanMsg('카메라를 열 수 없어요. 카메라 권한을 허용하거나 QR 사진을 골라주세요.');
  }
  scanMsg('테이블에 붙은 QR을 네모 안에 맞춰주세요.');
  const look = () => {
    if (n !== scanTry) return;
    const text = video.videoWidth ? readQr(video, video.videoWidth, video.videoHeight, 640) : null;
    if (text && scanned(text)) return;
    scanTimer = setTimeout(look, 250);
  };
  look();
}
const scanOpen = () => $('.screen.active').dataset.screen === 'scan';
render.scan = () => { startCamera(); };
window.addEventListener('hashchange', () => { if (location.hash !== '#scan') stopCamera(); });
document.addEventListener('visibilitychange', () => { if (document.hidden) stopCamera(); else if (scanOpen()) startCamera(); });
$('#scan-file').addEventListener('change', async e => {
  const file = e.target.files[0];
  e.target.value = '';
  if (!file) return;
  const img = new Image(), url = URL.createObjectURL(file);
  try {
    await loadQrReader();
    img.src = url; await img.decode();
    const text = [1000, 500, 1800].map(m => readQr(img, img.naturalWidth, img.naturalHeight, m)).find(Boolean);
    if (text) scanned(text); else scanMsg('사진에서 QR을 찾지 못했어요. 더 가까이서 찍어주세요.');
  } catch { scanMsg('사진을 읽을 수 없어요. 다른 사진을 골라주세요.'); }
  URL.revokeObjectURL(url);
});
act.tryScan = () => { const s = STORES[0]; openTable({ store: s, table: s.tables.find(t => t.name === 'A4') }); };

/* ---------- 마이페이지 ---------- */
render.my = () => { $('#my-nick').textContent = me.nick; $('#my-id').textContent = me.id; $('#my-allergy').textContent = [...me.allergies, me.allergyNote].filter(Boolean).join(', ') || '없음'; avatar($('#my-av'), me); };
render.profile = () => fillProfile(me);
act.saveProfile = () => { if (readProfile(me)) { toast('회원정보를 바꿨어요'); location.hash = '#my'; } };
render.allergy = () => { $('#allergy-list').innerHTML = allergyHtml(me.allergies, 'my-allergy'); $('#allergy-note').value = me.allergyNote; };
act.saveAllergy = () => { me.allergies = checkedValues('my-allergy'); me.allergyNote = $('#allergy-note').value.trim(); toast('알레르기 정보를 바꿨어요'); };
setupProfilePhoto(me, () => { avatar($('#my-av'), me); avatar($('#profile-av'), me); });

/* 회원가입: 입력한 내용만 확인합니다. 중복확인과 실제 가입은 서버가 필요합니다. */
$('#s-allergy').innerHTML = allergyHtml([], 's-allergy');
/* 전화번호 확인: 지금은 화면만 있고 문자는 가지 않습니다. 서버를 연결하면 sendCode 에서 문자를 보내고 checkCode 에서 번호를 비교하세요. */
let phoneOk = false;
const phoneHint = (msg, cls = '') => { $('#s6-hint').textContent = msg; $('#s6-hint').className = 'hint ' + cls; };
function resetPhone() { phoneOk = false; $('#s6-code').hidden = true; $('#s6-num').value = ''; $('#s6-send').textContent = '인증번호 받기'; phoneHint(''); }
$('#s6').addEventListener('input', resetPhone);
act.sendCode = () => {
  if (!isPhone($('#s6').value)) return fail($('#s6'), '전화번호를 확인해주세요');
  resetPhone();
  $('#s6-code').hidden = false; $('#s6-send').textContent = '다시 받기';
  phoneHint('시안이라 문자는 가지 않아요. 아무 숫자 6자리를 입력해 보세요.');
  $('#s6-num').focus();
};
act.checkCode = () => {
  if (!/^\d{6}$/.test($('#s6-num').value)) return fail($('#s6-num'), '인증번호 6자리를 입력해주세요');
  phoneOk = true; $('#s6-code').hidden = true;
  phoneHint('전화번호를 확인했어요', 'ok');
};
act.signup = () => {
  const f = n => $('#s' + n), owner = !$('.only-owner').hidden;
  if (!f(1).value.trim()) return fail(f(1), '아이디를 입력해주세요');
  if (!f(3).value) return fail(f(3), '비밀번호를 입력해주세요');
  if (f(3).value !== f(4).value) return fail(f(4), '비밀번호가 서로 달라요');
  if (!isEmail(f(5).value.trim())) return fail(f(5), '이메일을 확인해주세요');
  if (!isPhone(f(6).value)) return fail(f(6), '전화번호를 확인해주세요');
  if (!f(7).value || f(7).value > today()) return fail(f(7), '생년월일을 확인해주세요');
  if (!$('input[name="gender"]:checked')) return toast('성별을 골라주세요');
  if (owner && !f(8).value.trim()) return fail(f(8), '가게 이름을 입력해주세요');
  if (owner && !/^\d{3}-?\d{2}-?\d{5}$/.test(f(9).value.trim())) return fail(f(9), '사업자등록번호 10자리를 확인해주세요');
  if (!phoneOk) return fail(f(6), '전화번호 인증을 해주세요');
  if (!owner) { me.allergies = checkedValues('s-allergy'); me.allergyNote = $('#s-allergy-note').value.trim(); }
  toast('입력한 내용을 확인했어요');
  location.hash = '#login';
};

const redraw = () => render[$('.screen.active').dataset.screen]?.();

/* ---------- 시작: 테이블 QR(index.html?qr=값)로 들어오면 추가 주문 화면을 바로 엽니다 ---------- */
const qrToken = new URLSearchParams(location.search).get('qr');
if (qrToken === null) show();
else {
  const found = findTableByQr(qrToken);
  if (!found) {
    if (location.hash === '#qr-error') show(); else location.replace('#qr-error');
  } else {
    document.body.classList.add('from-qr');
    dining = visits.find(v => v.status === 'seated' && v.store === found.store && v.table === found.table.name);
    if (!dining) {                 // 예약 없이 온 손님
      dining = { store: found.store, table: found.table.name, items: [], orders: [] };
      me.allergies = []; me.allergyNote = '';
    }
    if (!location.hash || location.hash === '#qr-error') location.replace('#order-more'); else show();
  }
}
