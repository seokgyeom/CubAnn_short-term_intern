/* 사장님 페이지 */
const me = { nick: '하루사장', id: 'owner1234', photo: '', email: 'owner@example.com', phone: '010-0000-0000', bizNo: '000-00-00000' };
const store = STORES[0];
const item = (i, qty, note = '', state = 'received') => { const m = store.menus[i]; return { name: m.name, menu: m, qty, note, sum: m.price * qty, state }; };
const bookings = [
  { id: 1, guest: '맛집탐험가', phone: '010-0000-0000', date: dayFrom(3), time: '18:00', table: 'A2', people: 2, status: 'waiting', items: [item(0, 2, '고추냉이 적게'), item(3, 1)], allergies: ['새우'], orders: [] },
  { id: 2, guest: '먹방러', phone: '010-0000-0000', date: dayFrom(4), time: '12:00', table: 'C1', people: 5, status: 'waiting', items: [item(0, 5)], allergies: [], orders: [] },
  { id: 3, guest: '맛집탐험가', phone: '010-0000-0000', date: today(), time: '18:00', table: 'A1', people: 2, status: 'seated', items: [item(1, 2)], allergies: ['새우'],
    orders: [{ time: '18:20', items: [item(3, 1, '', 'done')] }, { time: '18:35', items: [item(2, 1, '고추냉이 빼기', 'cooking')] }, { time: '18:50', items: [item(3, 1)] }] },
  // 예약 없이 와서 테이블 QR로 주문한 손님 (예약 관리에는 나오지 않습니다)
  { id: 6, walkin: true, guest: '예약 없이 온 손님', date: today(), time: '18:00', table: 'A4', status: 'seated', items: [], allergies: [], orders: [{ time: '18:45', items: [item(2, 2), item(3, 1)] }] },
  { id: 4, guest: '혼밥러', phone: '010-0000-0000', date: today(), time: '19:00', table: 'B1', people: 1, status: 'confirmed', items: [item(2, 1)], allergies: ['우유'], orders: [] },
  { id: 5, guest: '맛잘알', phone: '010-0000-0000', date: today(), time: '12:00', table: 'A3', people: 2, status: 'done', items: [item(0, 2)], allergies: [], orders: [] },
  // 취소 수수료 예시: 시간이 지난 확정 예약(노쇼 처리 가능), 2시간 안에 취소한 예약
  { id: 7, guest: '느긋이', phone: '010-0000-0000', ...nearHour(-1), table: 'A3', people: 2, status: 'confirmed', items: [], deposit: 2000, allergies: [], orders: [] },
  { id: 8, guest: '바쁜하루', phone: '010-0000-0000', date: today(), time: '13:00', table: 'B2', people: 1, status: 'canceled', items: [item(2, 1)], fee: { seat: 1000, food: 1700, total: 2700 }, allergies: [], orders: [] },
];
const STATUS = { waiting: ['예약 신청', 'st-up'], confirmed: ['확정', 'st-ok'], seated: ['이용 중', 'st-ok'], done: ['방문 완료', 'st-done'], rejected: ['거절', 'st-done'], canceled: ['취소', 'st-done'], noshow: ['노쇼', 'st-no'] };
let booking = null, replying = null;
const redraw = () => render[$('.screen.active').dataset.screen]?.();
const bookingOf = el => bookings.find(b => b.id === Number(el.dataset.id));
const extraItems = b => b.orders.flatMap(o => o.items);

/* ---------- 예약 관리 ---------- */
render.bookings = () => {
  const by = (...s) => bookings.filter(b => !b.walkin && s.includes(b.status)).sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
  $('#bk-store').textContent = store.name;
  $('#bk-today').textContent = dateLabel(today());
  $('#bk-nums').innerHTML = [['예약 신청', by('waiting')], ['확정', by('confirmed', 'seated')], ['방문 완료', by('done')]].map(([l, a]) => `<div><b>${a.length}</b><span>${l}</span></div>`).join('');
  const card = b => `<div class="hist"><div class="hh"><span class="status ${STATUS[b.status][1]}">${STATUS[b.status][0]}</span><span class="note">${dateLabel(b.date)} ${b.time}</span></div>
    <a href="#booking" style="display:block" data-act="openBooking" data-id="${b.id}"><div class="hn">${esc(b.guest)}</div><div class="hd">${esc(b.table)} 자리 · ${b.people}명</div><div class="hd">${b.items.length ? `${esc(itemNames(b.items))} · ${won(sumOf(b.items))}` : `메뉴는 가게에서 주문${b.deposit ? ` · 예약금 ${won(b.deposit)}` : ''}`}</div>${b.fee?.total ? `<div class="hd"><b>수수료 ${won(b.fee.total)}</b></div>` : ''}</a>
    ${b.status === 'waiting' ? `<div class="two" style="margin-top:12px"><button type="button" class="btn ghost low" data-act="askReject" data-id="${b.id}">거절</button><button type="button" class="btn pri low" data-act="askApprove" data-id="${b.id}">승인</button></div>` : ''}</div>`;
  const fill = (id, list) => { $(id).innerHTML = list.map(card).join('') || '<div class="empty-state">예약 없음</div>'; };
  fill('#bk-wait', by('waiting'));
  fill('#bk-ok', by('seated', 'confirmed'));
  fill('#bk-done', by('done', 'rejected', 'canceled', 'noshow'));
};
act.openBooking = el => { booking = bookingOf(el); };
const riskyNames = (b, items) => [...new Set(items.filter(i => allergyHits(i.menu, b.allergies).length).map(i => i.name))].join(', ');
render.booking = () => {
  if (!booking) return 'bookings';
  const b = booking, names = riskyNames(b, [...b.items, ...extraItems(b)]);
  $('#bd-body').innerHTML = `<div class="block"><div class="head-row"><h2>${esc(b.guest)}</h2><span class="status ${STATUS[b.status][1]}">${STATUS[b.status][0]}</span></div>
      ${row('일시', `${dateLabel(b.date)} ${b.time}`)}${row('자리', `${esc(b.table)} · ${b.people}명`)}${row('전화번호', b.phone)}${b.reason ? row(b.status === 'rejected' ? '거절 이유' : '취소 이유', esc(b.reason)) : ''}${b.refund ? row('환불', `${won(b.refund)} 전액 환불`) : ''}${b.fee ? feeRows(b.fee) + (b.fee.total ? '' : row('수수료', '없음')) + (paidOf(b) ? row('손님 환불', won(paidOf(b) - b.fee.total)) : '') : ''}</div>
    ${b.allergies.length ? `<div class="block alert"><h2>손님 알레르기</h2><b>${esc(b.allergies.join(', '))}</b><p class="note" style="margin-top:4px">${names ? `${esc(names)}에 포함` : '주문 메뉴에 없음'}</p></div>` : ''}
    <div class="block"><h2>예약 메뉴</h2>${b.items.map(i => `<div class="sum-row"><span>${esc(i.name)} ${i.qty}${i.note ? `<div class="note">요청: ${esc(i.note)}</div>` : ''}</span><b>${won(i.sum)}</b></div>`).join('')}${b.items.length ? '' : '<p class="note">가게에서 주문</p>'}${row(b.deposit ? '예약금' : '미리 결제', won(paidOf(b)))}</div>
    ${b.orders.length ? `<a class="block head-row" href="#orders/${b.status === 'done' ? 'pay' : orderTab(b)}"><h2>추가 주문 ${b.orders.length}건</h2><b>${won(sumOf(extraItems(b)))} ›</b></a>` : ''}`;
  $('#bd-cta').innerHTML = { waiting: `<button type="button" class="btn ghost wide" data-act="askReject" data-id="${b.id}">거절</button><button type="button" class="btn pri" data-act="askApprove" data-id="${b.id}">승인</button>`,
    confirmed: `<button type="button" class="btn ghost wide" data-act="askReject" data-id="${b.id}">취소</button><button type="button" class="btn ghost wide" data-act="askNoShow">노쇼</button><button type="button" class="btn pri" data-act="arrive">손님 도착</button>`, seated: b.orders.length ? `<a class="btn pri" href="#orders/${orderTab(b)}">추가 주문</a>` : `<button type="button" class="btn pri" data-act="finish" data-id="${b.id}">이용 완료</button>` }[b.status] || '';
  $('#bd-cta').hidden = !$('#bd-cta').innerHTML;
};
act.arrive = () => {
  if (bookings.some(b => b.status === 'seated' && b.table === booking.table)) return toast(`${booking.table} 자리 이용 중`);
  booking.status = 'seated'; render.booking(); toast('이용 중으로 변경');
};
act.askNoShow = () => {
  if (Date.now() < startOf(booking)) return toast('예약 시간 이후 가능');
  const fee = cancelFee(store, booking).max;
  $('#noshow-text').textContent = bookingLine(booking);
  $('#noshow-fee').innerHTML = row('수수료', won(fee)) + row('손님 환불', won(paidOf(booking) - fee));
  openSheet('noshow');
};
act.noShow = () => {
  Object.assign(booking, { fee: { seat: 0, food: 0, total: cancelFee(store, booking).max }, status: 'noshow' });
  toast('노쇼 처리 완료'); afterAnswer('done');
};
act.finish = el => {
  const b = bookingOf(el);
  if (extraItems(b).some(i => i.state !== 'done')) return toast('조리 중인 메뉴 있음');
  b.status = 'done';
  toast(b.orders.length ? `${b.table} 자리 결제 완료` : '이용 완료');
  if (b.orders.length) render.orders(); else location.hash = '#bookings/done';
};

/* ---------- 추가 주문: 새 주문 → 조리 중 → 계산 ---------- */
const isNew = o => o.items.some(i => i.state === 'received');
const isCooking = o => !isNew(o) && o.items.some(i => i.state === 'cooking');
const orderTab = b => b.orders.some(isNew) ? 'new' : b.orders.some(isCooking) ? 'cook' : 'pay';
const openOrders = test => bookings.filter(b => b.status === 'seated').flatMap(b => b.orders.map((o, i) => ({ b, o, i })).filter(x => test(x.o))).sort((x, y) => x.o.time.localeCompare(y.o.time));
function drawNewCount() {
  const n = openOrders(isNew).length;
  $('#nav-new').hidden = !n; $('#nav-new').textContent = n;
}
render.orders = () => {
  const fresh = openOrders(isNew), cooking = openOrders(isCooking);
  const tables = bookings.filter(b => b.status === 'seated' && b.orders.length);
  [fresh, cooking, tables].forEach((l, i) => { $('#or-n' + (i + 1)).textContent = l.length || ''; });
  const head = (b, right) => `<div class="head-row"><h2 class="or-t">${esc(b.table)} <span class="note">${esc(b.guest)}</span></h2>${right}</div>`;
  const card = ({ b, o, i }) => {
    const risky = riskyNames(b, o.items);
    return `<div class="block">${head(b, `<span class="note">${o.time}</span>`)}
      ${risky ? `<p class="or-warn">알레르기 주의: ${esc(b.allergies.join(', '))} (${esc(risky)})</p>` : ''}
      ${o.items.map((x, n) => `<div class="sum-row cook"><span>${esc(x.name)} ${x.qty}${x.note ? `<div class="note">요청: ${esc(x.note)}</div>` : ''}</span>${isNew(o) ? `<b>${won(x.sum)}</b>` : x.state === 'done' ? '<span class="status st-done">완료</span>' : `<button type="button" class="opt" data-act="cookDone" data-id="${b.id}" data-v="${i}/${n}">조리 완료</button>`}</div>`).join('')}
      ${isNew(o) ? `<button type="button" class="btn pri low" style="margin-top:12px" data-act="cookStart" data-id="${b.id}" data-v="${i}">조리 시작</button>` : ''}</div>`;
  };
  const bill = b => {
    const left = extraItems(b).filter(i => i.state !== 'done').length;
    const bill = Math.max(0, sumOf(extraItems(b)) - (b.deposit || 0));
    return `<div class="block">${head(b, `<b class="or-sum">${won(bill)}</b>`)}
      ${extraItems(b).map(i => row(`${esc(i.name)} ${i.qty}`, won(i.sum))).join('')}${b.deposit ? row('예약금', '-' + won(b.deposit)) : ''}
      <button type="button" class="btn pri low" style="margin-top:12px" data-act="finish" data-id="${b.id}" ${left ? 'disabled' : ''}>${left ? '조리 중' : '결제'}</button></div>`;
  };
  const fill = (id, list, draw, none) => { $(id).innerHTML = list.map(draw).join('') || `<div class="empty-state">${none}</div>`; };
  fill('#or-new', fresh, card, '새 주문 없음');
  fill('#or-cook', cooking, card, '조리 중인 주문 없음');
  fill('#or-pay', tables, bill, '결제할 자리 없음');
  drawNewCount();
};
act.cookStart = el => { bookingOf(el).orders[el.dataset.v].items.forEach(i => { i.state = 'cooking'; }); render.orders(); toast('조리 시작'); };
act.cookDone = el => { const [o, n] = el.dataset.v.split('/'); bookingOf(el).orders[o].items[n].state = 'done'; render.orders(); };

const bookingLine = b => `${b.guest} · ${dateLabel(b.date)} ${b.time} · ${b.table} · ${b.people}명`;
act.askApprove = el => { booking = bookingOf(el); $('#approve-text').textContent = bookingLine(booking); openSheet('approve'); };
act.askReject = el => { booking = bookingOf(el); $('#reject-text').textContent = bookingLine(booking);
  const word = booking.status === 'waiting' ? '거절' : '취소';
  $('#reject-title').textContent = `예약 ${word}`; $('#reject-go').textContent = `예약 ${word}`; $('#reject-reason').value = '';
  const paid = paidOf(booking);
  $('#reject-refund').textContent = paid ? `${won(paid)} 전액 환불` : '환불할 금액 없음';
  openSheet('reject'); };
const afterAnswer = tab => { closeSheets(); if (location.hash === '#bookings/' + tab) render.bookings(); else location.hash = '#bookings/' + tab; };
act.approve = () => {
  const b = booking;
  if (bookings.some(x => x !== b && ['confirmed', 'seated'].includes(x.status) && x.table === b.table && x.date === b.date && x.time === b.time)) return toast('같은 시간에 확정된 예약 있음');
  b.status = 'confirmed'; b.approvedAt = Date.now(); toast('예약 승인 완료'); afterAnswer('ok');
};
act.reject = () => {
  const reason = $('#reject-reason').value.trim();
  if (!reason) return fail($('#reject-reason'), '이유 입력');
  // 서버를 연결하면 여기에서 결제 취소(전액 환불)를 요청하세요.
  const refund = paidOf(booking), waiting = booking.status === 'waiting', word = waiting ? '거절' : '취소';
  Object.assign(booking, { status: waiting ? 'rejected' : 'canceled', reason, refund });
  toast(refund ? `${word} 완료 · ${won(refund)} 환불` : `예약 ${word} 완료`); afterAnswer(waiting ? 'wait' : 'done');
};

/* ---------- 가게와 메뉴 ---------- */
render.shop = () => {
  $('#sh-info').innerHTML = `${picture('photo-box', store)}<div class="head-row" style="margin-top:14px"><h2>${esc(store.name)}</h2><a class="edit" href="#shop-edit">가게 정보 수정</a></div>
    ${row('음식 종류', store.cat)}${row('위치', esc(store.addr))}${row('영업시간', `${store.open} ~ ${store.close}`)}${row('취소 수수료', `자리 1인 ${won(store.fee.seat)} · 음식 ${store.fee.food}%`)}`;
  $('#sh-count').textContent = `메뉴 ${store.menus.length}개`;
  $('#sh-menus').innerHTML = store.menus.map(m => `<div class="menu-item">${picture('ph', m)}<div class="mi"><div class="mn"><span>${esc(m.name)}</span><span class="mp">${won(m.price)}</span></div><div class="md">${esc(m.desc)}</div><div class="md">알레르기: ${esc(m.allergens.join(', ')) || '없음'}</div><a class="edit" href="#menu-edit" data-act="editMenu" data-id="${m.id}">수정</a></div></div>`).join('');
};
let shopPhoto = '';
const drawShopPhoto = () => { $('#sf-photo').innerHTML = picture('photo-box', { ...store, photo: shopPhoto }); };
render['shop-edit'] = () => {
  shopPhoto = store.photo;
  drawShopPhoto();
  $('#g1').value = store.name; $('#g2').value = store.addr; $('#g3').value = store.open; $('#g4').value = store.close;
  $('#g5').value = store.fee.seat; $('#g6').value = store.fee.food; $(`input[name="limit"][value="${store.fee.limit}"]`).checked = true;
  $('#sf-cats').innerHTML = CATEGORIES.map(c => `<label class="opt pick"><input type="radio" name="cat" value="${c}" ${c === store.cat ? 'checked' : ''}>${c}</label>`).join('');
};
$('#sf-file').addEventListener('change', e => readPhoto(e.target, url => { shopPhoto = url; drawShopPhoto(); }));
act.saveShop = () => {
  const [name, addr, open, close] = [1, 2, 3, 4].map(i => $('#g' + i));
  if (!name.value.trim()) return fail(name, '가게 이름 입력');
  if (!addr.value.trim()) return fail(addr, '위치 입력');
  if (!open.value || !close.value || open.value >= close.value) return fail(close, '영업시간 확인 필요');
  const seat = Number($('#g5').value), food = Number($('#g6').value), limit = Number($('input[name="limit"]:checked').value);
  if (!$('#g5').value || !Number.isInteger(seat) || seat < 0 || seat > 5000) return fail($('#g5'), '자리 수수료 1인 최대 5,000원');
  if (!$('#g6').value || !Number.isInteger(food) || food < 0 || food > limit) return fail($('#g6'), `음식 수수료 최대 ${limit}%`);
  Object.assign(store, { name: name.value.trim(), addr: addr.value.trim(), open: open.value, close: close.value, cat: $('input[name="cat"]:checked').value, photo: shopPhoto, fee: { seat, food, limit } });
  toast('가게 정보 변경 완료'); location.hash = '#shop';
};

/* 메뉴 추가 / 수정 */
let menuTarget = null, menuDraft = null, groupIndex = -1;
const startMenu = m => {
  menuTarget = m;
  menuDraft = m ? { ...m, groups: structuredClone(m.groups) } : { emoji: '🍽', photo: '', name: '', price: '', desc: '', allergens: [], groups: [] };
};
act.addMenu = () => startMenu(null);
act.editMenu = el => startMenu(store.menus.find(m => m.id === Number(el.dataset.id)));
const drawMenuPhoto = () => { $('#mf-photo').innerHTML = picture('photo-box g8', menuDraft); };
const optionText = g => `${g.required ? '필수' : '선택'} · ${g.options.map(o => esc(o.name) + (o.price ? ` +${won(o.price)}` : '')).join(', ')}`;
const drawGroups = () => { $('#mf-groups').innerHTML = menuDraft.groups.map((g, i) => `<div class="optbox"><div class="head-row"><b>${esc(g.name)}</b><span><button type="button" class="edit" data-act="editGroup" data-id="${i}">수정</button> <button type="button" class="edit red" data-act="removeGroup" data-id="${i}" style="margin-left:10px">삭제</button></span></div><p class="note">${optionText(g)}</p></div>`).join(''); };
render['menu-edit'] = () => {
  if (!menuDraft) return 'shop';
  $('#mf-title').textContent = menuTarget ? '메뉴 수정' : '메뉴 추가';
  $('#mf-delete').hidden = !menuTarget;
  $('#mf-save').textContent = menuTarget ? '저장' : '추가';
  $('#m4').value = menuDraft.name; $('#m5').value = menuDraft.price; $('#m6').value = menuDraft.desc;
  drawAllergyBox($('#mf-allergy'), menuDraft.allergens, 'menu-allergy');
  $('#mf-extra').value = menuDraft.allergens.filter(a => !ALLERGENS.includes(a)).join(', ');
  drawMenuPhoto(); drawGroups();
};
$('#mf-file').addEventListener('change', e => readPhoto(e.target, url => { menuDraft.photo = url; drawMenuPhoto(); }));
act.saveMenu = () => {
  const price = Number($('#m5').value);
  if (!$('#m4').value.trim()) return fail($('#m4'), '메뉴 이름 입력');
  if (!Number.isInteger(price) || price <= 0) return fail($('#m5'), '가격 숫자로 입력');
  Object.assign(menuDraft, { name: $('#m4').value.trim(), price, desc: $('#m6').value.trim(), allergens: [...new Set([...checkedValues('menu-allergy'), ...splitNames($('#mf-extra').value)])] });
  if (menuTarget) Object.assign(menuTarget, menuDraft); else store.menus.push({ id: newId(), ...menuDraft });
  toast(menuTarget ? '메뉴 수정 완료' : '메뉴 추가 완료'); menuDraft = null; location.hash = '#shop';
};
act.deleteMenu = () => { store.menus.splice(store.menus.indexOf(menuTarget), 1); menuDraft = null; closeSheets(); toast('메뉴 삭제 완료'); location.hash = '#shop'; };

/* 옵션 창 */
const choiceRow = (o = { name: '', price: 0 }) => `<div class="row og-row"><input class="input" placeholder="항목 이름" aria-label="항목 이름" value="${esc(o.name)}"><input class="input" type="number" min="0" step="100" aria-label="추가 금액" value="${o.price}"><button type="button" class="edit red" data-act="removeChoice" aria-label="항목 삭제">✕</button></div>`;
function openGroup(g) {
  $('#og-name').value = g ? g.name : '';
  $('#og-required').checked = !!g?.required; $('#og-multiple').checked = !!g?.multiple;
  $('#og-list').innerHTML = (g ? g.options : [undefined, undefined]).map(o => choiceRow(o)).join('');
  openSheet('option-sheet');
}
act.addGroup = () => { groupIndex = -1; openGroup(null); };
act.editGroup = el => { groupIndex = Number(el.dataset.id); openGroup(menuDraft.groups[groupIndex]); };
act.removeGroup = el => { menuDraft.groups.splice(el.dataset.id, 1); drawGroups(); };
act.addChoice = () => $('#og-list').insertAdjacentHTML('beforeend', choiceRow());
act.removeChoice = el => el.closest('.og-row').remove();
act.saveGroup = () => {
  const name = $('#og-name').value.trim();
  const options = $$('.og-row').map(r => { const [n, p] = $$('input', r); return { name: n.value.trim(), price: Math.max(0, Math.round(Number(p.value) || 0)) }; }).filter(o => o.name);
  if (!name) return fail($('#og-name'), '옵션 이름 입력');
  if (!options.length) return toast('항목 1개 이상 입력');
  const g = { name, required: $('#og-required').checked, multiple: $('#og-multiple').checked, options };
  if (groupIndex < 0) menuDraft.groups.push(g); else menuDraft.groups[groupIndex] = g;
  closeSheets(); drawGroups();
};

/* ---------- 자리 현황 ---------- */
let seatTime = null;
render.seats = () => {
  const times = hoursOf(store);
  if (!times.includes(seatTime)) seatTime = times.includes('18:00') ? '18:00' : times[0];
  $('#se-title').textContent = `${dateLabel(today())} ${seatTime}`;
  $('#se-times').innerHTML = times.map(t => `<button type="button" class="chip ${t === seatTime ? 'on' : ''}" data-act="seatTime" data-id="${t}">${t}</button>`).join('');
  $('#se-board').innerHTML = boardHtml(store.tables, t => {
    const b = bookings.find(x => x.table === t.name && x.date === today() && x.time === seatTime && ['confirmed', 'seated'].includes(x.status));
    return b ? { cls: 'x', note: b.status === 'seated' ? '이용 중' : '예약' } : {};
  });
  const caps = [...new Set(store.tables.map(t => t.cap))].sort((a, b) => a - b);
  $('#se-nums').innerHTML = caps.map(c => `<div><b>${store.tables.filter(t => t.cap === c).length}</b><span>${c}인석</span></div>`).join('');
};
act.seatTime = el => { seatTime = el.dataset.id; render.seats(); };

/* ---------- 자리 배치 수정 (끌어서 이동, 모서리로 크기 조절) ---------- */
const MIN = 40, STEP = 4;
const snap = n => Math.round(n / STEP) * STEP;
const clamp = (n, a, b) => Math.min(b, Math.max(a, n));
let seats = [], picked = null;
const board = $('#ed-board');
const overlap = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
const isOverlapped = t => seats.some(o => o !== t && overlap(o, t));
const current = () => seats.find(t => t.id === picked);
function drawBoard() {
  board.innerHTML = boardHtml(seats, t => ({ cls: `${t.id === picked ? 's' : ''} ${isOverlapped(t) ? 'bad' : ''}` }), 'pickSeat');
  const el = $(`[data-id="${picked}"]`, board);
  if (el) el.insertAdjacentHTML('beforeend', ['tl', 'tr', 'bl', 'br'].map(c => `<i class="hd ${c}" data-corner="${c}"></i>`).join(''));
}
function drawSeatForm() {
  const t = current();
  $('#ed-form').hidden = !t; $('#ed-empty').hidden = !!t;
  if (!t) return;
  $('#t1').value = t.name; $('#ed-cap').textContent = t.cap + '명'; $('#t2').value = t.w; $('#t3').value = t.h;
  $$('input[name="shape"]').forEach(i => { i.checked = i.value === t.shape; });
}
const drawEditor = () => { drawBoard(); drawSeatForm(); };
render['seats-edit'] = () => { seats = structuredClone(store.tables); picked = seats[0]?.id ?? null; drawEditor(); };

let drag = null;
board.addEventListener('pointerdown', e => {
  const el = e.target.closest('[data-id]');
  if (!el) { picked = null; return drawEditor(); }
  picked = Number(el.dataset.id);
  const r = board.getBoundingClientRect(), t = current();
  drag = { id: e.pointerId, corner: e.target.dataset.corner, sx: e.clientX, sy: e.clientY, kx: BOARD.w / r.width, ky: BOARD.h / r.height, from: { ...t } };
  board.setPointerCapture(e.pointerId);
  e.preventDefault();
  drawEditor();
});
board.addEventListener('pointermove', e => {
  if (!drag || e.pointerId !== drag.id) return;
  const t = current(), f = drag.from, dx = (e.clientX - drag.sx) * drag.kx, dy = (e.clientY - drag.sy) * drag.ky;
  if (!drag.corner) {
    t.x = clamp(snap(f.x + dx), 0, BOARD.w - t.w);
    t.y = clamp(snap(f.y + dy), 0, BOARD.h - t.h);
  } else {
    if (drag.corner[1] === 'r') t.w = clamp(snap(f.w + dx), MIN, BOARD.w - f.x);
    else { t.x = clamp(snap(f.x + dx), 0, f.x + f.w - MIN); t.w = f.x + f.w - t.x; }
    if (drag.corner[0] === 'b') t.h = clamp(snap(f.h + dy), MIN, BOARD.h - f.y);
    else { t.y = clamp(snap(f.y + dy), 0, f.y + f.h - MIN); t.h = f.y + f.h - t.y; }
  }
  drawEditor();
});
['pointerup', 'pointercancel'].forEach(n => board.addEventListener(n, () => { drag = null; }));
act.pickSeat = el => { if (picked !== Number(el.dataset.id)) { picked = Number(el.dataset.id); drawEditor(); } };
board.addEventListener('keydown', e => {      // 키보드 방향키로도 이동
  const d = { ArrowLeft: [-STEP, 0], ArrowRight: [STEP, 0], ArrowUp: [0, -STEP], ArrowDown: [0, STEP] }[e.key], t = current();
  if (!d || !t) return;
  e.preventDefault();
  t.x = clamp(t.x + d[0], 0, BOARD.w - t.w); t.y = clamp(t.y + d[1], 0, BOARD.h - t.h);
  drawEditor();
  $(`[data-id="${picked}"]`, board).focus({ preventScroll: true });
});
$('#t1').addEventListener('input', e => { current().name = e.target.value.trim(); drawBoard(); });
$('#t2').addEventListener('change', e => { const t = current(); t.w = clamp(snap(Number(e.target.value) || t.w), MIN, BOARD.w - t.x); drawEditor(); });
$('#t3').addEventListener('change', e => { const t = current(); t.h = clamp(snap(Number(e.target.value) || t.h), MIN, BOARD.h - t.y); drawEditor(); });
$$('input[name="shape"]').forEach(i => i.addEventListener('change', () => { current().shape = i.value; drawBoard(); }));
act.seatCap = el => { const t = current(); t.cap = clamp(t.cap + Number(el.dataset.v), 1, 20); drawEditor(); };
act.addSeat = () => {
  let n = 1;
  while (seats.some(t => t.name === 'D' + n)) n++;
  const t = { id: newId(), name: 'D' + n, cap: 2, x: 0, y: 0, w: 60, h: 48, shape: 'square', qr: null };
  // 비어 있는 곳을 찾아 놓고, 없으면 가운데에 둡니다.
  let placed = false;
  for (let y = 0; y <= BOARD.h - t.h && !placed; y += STEP) for (let x = 0; x <= BOARD.w - t.w && !placed; x += STEP) {
    if (!seats.some(o => overlap(o, { ...t, x, y }))) { t.x = x; t.y = y; placed = true; }
  }
  if (!placed) { t.x = 128; t.y = 176; }
  seats.push(t); picked = t.id; drawEditor();
};
act.removeSeat = () => {
  const old = store.tables.find(t => t.id === picked);
  if (old && bookings.some(b => b.table === old.name && ['waiting', 'confirmed', 'seated'].includes(b.status))) return toast(`${old.name} 자리 예약 있음 · 삭제 불가`);
  seats = seats.filter(t => t.id !== picked); picked = null; drawEditor();
};
act.saveSeats = () => {
  if (!seats.length) return toast('자리 1개 이상 필요');
  if (seats.some(t => !t.name)) return toast('이름 없는 자리 있음');
  if (new Set(seats.map(t => t.name)).size !== seats.length) return toast('이름이 같은 자리 있음');
  if (seats.some(isOverlapped)) return toast('겹친 자리 있음 · 빨간 자리 이동');
  for (const old of store.tables) {              // 자리 이름이 바뀌면 예약에도 반영
    const now = seats.find(t => t.id === old.id);
    if (now && now.name !== old.name) bookings.filter(b => b.table === old.name && !b.moved).forEach(b => { b.table = now.name; b.moved = true; });
  }
  bookings.forEach(b => { delete b.moved; });
  store.tables = seats; seats = [];
  toast('자리 배치 변경 완료'); location.hash = '#seats';
};

/* ---------- 테이블 QR ---------- */
function qrUrl(token) {
  const url = new URL('index.html', location.href);
  url.search = ''; url.hash = '';
  url.searchParams.set('qr', token);
  return url.href;
}
render.qr = () => {
  $('#qr-list').innerHTML = store.tables.map(t => {
    if (!t.qr) return `<div class="qr-card no-print"><div class="qr-none">새 자리 QR은 서버 연결 후 생성</div><b>${esc(t.name)} 자리</b></div>`;
    const url = qrUrl(t.qr), qr = qrcode(0, 'M');
    qr.addData(url); qr.make();
    return `<a class="qr-card" href="${esc(url)}&amp;from=owner"><img src="${qr.createDataURL(8, 32)}" alt="${esc(t.name)} 자리 QR 코드"><b>${esc(t.name)} 자리</b><span>QR 주문</span></a>`;
  }).join('');
  $('#qr-local').hidden = !(location.protocol === 'file:' || ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname));
};
act.printQr = () => window.print();

/* ---------- 분석: 리뷰 답글 ---------- */
render.stats = () => {
  $('#rv-list').innerHTML = reviewSummary(store) + store.reviews.map(r => reviewHtml(r, `<button type="button" class="edit" data-act="openReply" data-id="${r.id}">답글 작성</button>`)).join('');
};
act.openReply = el => { replying = store.reviews.find(r => r.id === Number(el.dataset.id)); $('#reply-to').textContent = `${replying.user}: ${replying.text}`; $('#reply-text').value = ''; openSheet('reply'); };
act.saveReply = () => {
  const text = $('#reply-text').value.trim();
  if (!text) return fail($('#reply-text'), '답글 내용 입력');
  replying.reply = text; closeSheets(); render.stats(); toast('답글 등록 완료');
};

/* ---------- 마이페이지 ---------- */
render.my = () => { $('#my-nick').textContent = me.nick; $('#my-id').textContent = `${me.id} · ${store.name}`; avatar($('#my-av'), me); };
render.profile = () => { fillProfile(me); $('#p6').value = me.bizNo; };
act.saveProfile = () => {
  const biz = $('#p6');
  if (!/^\d{3}-?\d{2}-?\d{5}$/.test(biz.value.trim())) return fail(biz, '사업자등록번호 10자리 확인 필요');
  if (readProfile(me)) { me.bizNo = biz.value.trim(); toast('회원정보 변경 완료'); location.hash = '#my'; }
};
setupProfilePhoto(me, () => { avatar($('#my-av'), me); avatar($('#profile-av'), me); });

drawNewCount();
show();
