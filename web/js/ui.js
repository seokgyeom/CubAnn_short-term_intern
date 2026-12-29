/* 손님·사장님 페이지가 함께 쓰는 화면 도구 */
const $ = (sel, root = document) => root.querySelector(sel);
const esc = v => String(v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const won = n => n.toLocaleString('ko-KR') + '원';
const pad = n => String(n).padStart(2, '0');

/* ---------- 날짜와 시간 ---------- */
const ymd = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const dayFrom = n => { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() + n); return ymd(d); };
const today = () => dayFrom(0);
const dateLabel = s => { const [y, m, d] = s.split('-').map(Number); return `${m}월 ${d}일 (${'일월화수목금토'[new Date(y, m - 1, d).getDay()]})`; };
const dot = s => s.replaceAll('-', '.');
const hoursOf = store => {
  const out = [];
  for (let h = Math.ceil(toHour(store.open)); h < toHour(store.close); h++) out.push(pad(h) + ':00');
  return out;
};
const toHour = t => { const [h, m] = t.split(':').map(Number); return h + m / 60; };
const isPast = (date, time) => date < today() || (date === today() && toHour(time) <= new Date().getHours());

/* ---------- 눌렀을 때 할 일: <button data-act="이름"> ---------- */
const act = {};
document.addEventListener('click', e => {
  const el = e.target.closest('[data-act]');
  if (!el || el.disabled || !act[el.dataset.act]) return;
  act[el.dataset.act](el, e);
  // 다시 그려진 뒤에도 키보드 위치 유지
  if (!document.contains(el)) {
    const { act: a, id, v } = el.dataset;
    const same = $$(`.screen.active [data-act="${a}"], .dim.show [data-act="${a}"]`).find(x => x.dataset.id === id && x.dataset.v === v);
    if (same) same.focus({ preventScroll: true });
  }
});

let toastTimer;
function toast(msg) {
  const t = $('#toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), 2200);
}
const openSheet = id => document.getElementById(id).classList.add('show');

/* ---------- 달력 ---------- */
const calendars = {};
function makeCalendar(name, onPick) {
  const first = new Date(); first.setDate(1); first.setHours(0, 0, 0, 0);
  calendars[name] = { month: first, picked: null, onPick };
}
function calendarHtml(name) {
  const c = calendars[name], y = c.month.getFullYear(), m = c.month.getMonth();
  const now = new Date(), diff = (y - now.getFullYear()) * 12 + m - now.getMonth();
  let days = '<b></b>'.repeat(new Date(y, m, 1).getDay());
  for (let d = 1; d <= new Date(y, m + 1, 0).getDate(); d++) {
    const v = ymd(new Date(y, m, d));
    days += `<button type="button" class="${v === c.picked ? 'on' : ''}" ${v < today() ? 'disabled' : ''} data-act="calPick" data-id="${name}" data-v="${v}" aria-pressed="${v === c.picked}">${d}</button>`;
  }
  return `<div class="cal-head"><button type="button" class="iconbtn" data-act="calMove" data-id="${name}" data-v="-1" ${diff <= 0 ? 'disabled' : ''} aria-label="이전 달">‹</button>${y}년 ${m + 1}월<button type="button" class="iconbtn" data-act="calMove" data-id="${name}" data-v="1" ${diff >= 2 ? 'disabled' : ''} aria-label="다음 달">›</button></div>
    <div class="cal"><i>일</i><i>월</i><i>화</i><i>수</i><i>목</i><i>금</i><i>토</i>${days}</div>`;
}
const drawCalendar = name => { $(`[data-calendar="${name}"]`).innerHTML = calendarHtml(name); };
act.calMove = el => {
  const c = calendars[el.dataset.id];
  c.month = new Date(c.month.getFullYear(), c.month.getMonth() + Number(el.dataset.v), 1);
  drawCalendar(el.dataset.id);
};
act.calPick = el => {
  const c = calendars[el.dataset.id];
  c.picked = el.dataset.v;
  drawCalendar(el.dataset.id);
  c.onPick(c.picked);
};

/* ---------- 자주 쓰는 조각 ---------- */
const stars = n => `<span class="stars" aria-label="별점 ${n}점">${'★'.repeat(n)}<span class="off">${'★'.repeat(5 - n)}</span></span>`;
const row = (k, v) => `<div class="sum-row"><span>${k}</span><b>${v}</b></div>`;
const picture = (cls, item) => item.photo ? `<div class="${cls} has-photo" style="background-image:url('${item.photo}')"></div>` : `<div class="${cls} ${item.color || ''}">${esc(item.emoji)}</div>`;
const avatar = (el, me) => { el.textContent = me.photo ? '' : me.nick[0]; el.style.backgroundImage = me.photo ? `url('${me.photo}')` : ''; };
const allergyHtml = (picked, name) => ALLERGEN_GROUPS.map(([title, list]) => `<h3 class="opts-h">${title}</h3>` + list.map(a => `<label class="opt pick"><input type="checkbox" name="${name}" value="${a}" ${picked.includes(a) ? 'checked' : ''}>${a}</label>`).join('')).join('');
/* 직접 입력한 재료: '연어, 키위' → ['연어', '키위'] */
const splitNames = text => [...new Set(text.split(/[,，\n]/).map(s => s.trim()).filter(Boolean))];
/* 메뉴의 알레르기 중 손님에게 해당하는 것. 조개류와 굴·전복·홍합은 서로 해당하는 것으로 보고, 직접 입력한 재료는 일부만 같아도 알립니다. */
const sameAllergen = (a, b) => a === b || (a === '조개류' && SHELLFISH.includes(b)) || (b === '조개류' && SHELLFISH.includes(a))
  || (!ALLERGENS.includes(a) && !ALLERGENS.includes(b) && (a.includes(b) || b.includes(a)));
const allergyHits = (menuItem, mine) => menuItem.allergens.filter(a => mine.some(b => sameAllergen(a, b)));
const checkedValues = name => $$(`input[name="${name}"]:checked`).map(i => i.value);
const average = store => store.reviews.length ? (store.reviews.reduce((a, r) => a + r.stars, 0) / store.reviews.length).toFixed(1) : '-';
const itemNames = items => items.map(i => `${i.name} ${i.qty}`).join(', ');
const sumOf = items => items.reduce((a, i) => a + i.sum, 0);
const COOK = { received: ['접수', 'st-new'], cooking: ['조리 중', 'st-up'], done: ['완료', 'st-done'] };
const reviewHtml = (r, extra = '') => `<div class="review"><div class="rh"><div class="av">${esc(r.user[0])}</div><div><div class="who">${esc(r.user)}</div><div class="when">${stars(r.stars)} ${dot(r.date)}</div></div></div><p>${esc(r.text)}</p>${r.reply ? `<div class="reply"><b>사장님</b>${esc(r.reply)}</div>` : extra}</div>`;
const reviewSummary = store => `<div class="rv-sum"><div class="big">${average(store)}</div><div>${store.reviews.length ? stars(Math.round(average(store))) : ''}<div class="note">리뷰 ${store.reviews.length}개</div></div></div>`;

/* 자리 배치 그림. look(자리) => { cls, note, off } */
function boardHtml(tables, look, action) {
  return tables.map(t => {
    const s = look(t);
    const pos = `left:${t.x / BOARD.w * 100}%;top:${t.y / BOARD.h * 100}%;width:${t.w / BOARD.w * 100}%;height:${t.h / BOARD.h * 100}%`;
    const inner = `${t.cap}<small>${esc(t.name)}${s.note ? ' ' + s.note : ''}</small>`;
    const cls = `tb ${s.cls || ''} ${t.shape === 'circle' ? 'round' : ''}`;
    return action ? `<button type="button" class="${cls}" style="${pos}" data-act="${action}" data-id="${t.id}" ${s.off ? 'disabled' : ''} aria-label="${esc(t.name)} 자리 ${t.cap}인석${s.note ? ' ' + s.note : ''}">${inner}</button>`
      : `<div class="${cls}" style="${pos}">${inner}</div>`;
  }).join('');
}

/* ---------- 사진 고르기 (화면에만 표시) ---------- */
let photoDraft = '';
function readPhoto(input, done) {
  const file = input.files[0];
  if (!file) return;
  if (!file.type.startsWith('image/')) return toast('사진 파일을 골라주세요');
  done(URL.createObjectURL(file));
}
/* 프로필 사진 창: me 를 가진 페이지에서 setupProfilePhoto(me, 다시그리기) 호출 */
function setupProfilePhoto(person, redraw) {
  act.openPhoto = () => { photoDraft = person.photo; avatar($('#photo-preview'), person); $('#photo-file').value = ''; openSheet('photo'); };
  $('#photo-file').addEventListener('change', e => readPhoto(e.target, url => { photoDraft = url; avatar($('#photo-preview'), { ...person, photo: url }); }));
  act.savePhoto = () => { person.photo = photoDraft; closeSheets(); redraw(); toast('프로필 사진을 바꿨어요'); };
}
act.toggleSwitch = el => { const on = el.classList.toggle('on'); el.setAttribute('aria-checked', on); };

/* ---------- 입력 확인 ---------- */
const isEmail = v => /^\S+@\S+\.\S+$/.test(v);
const isPhone = v => /^0\d{1,2}-?\d{3,4}-?\d{4}$/.test(v);
function fail(input, msg) { toast(msg); input.focus(); return false; }
document.addEventListener('input', e => {
  if (e.target.type !== 'tel') return;
  const d = e.target.value.replace(/\D/g, '').slice(0, 11);
  e.target.value = d.length > 7 ? `${d.slice(0, 3)}-${d.slice(3, -4)}-${d.slice(-4)}` : d.length > 3 ? `${d.slice(0, 3)}-${d.slice(3)}` : d;
});
/* 회원정보 변경 화면 공통 */
function fillProfile(person) {
  $('#p1').value = person.nick; $('#p2').value = ''; $('#p3').value = ''; $('#p4').value = person.email; $('#p5').value = person.phone;
  avatar($('#profile-av'), person);
}
function readProfile(person) {
  const [nick, pw, pw2, email, phone] = [1, 2, 3, 4, 5].map(i => $('#p' + i));
  if (!nick.value.trim()) return fail(nick, '닉네임을 입력해주세요');
  if (pw.value !== pw2.value) return fail(pw2, '새 비밀번호가 서로 달라요');
  if (!isEmail(email.value.trim())) return fail(email, '이메일을 확인해주세요');
  if (!isPhone(phone.value)) return fail(phone, '전화번호를 확인해주세요');
  Object.assign(person, { nick: nick.value.trim(), email: email.value.trim(), phone: phone.value });
  return true;
}
