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
/* 알레르기 선택 박스. 접힌 박스에는 고른 것이 보이고, 누르면 목록이 열립니다. */
function drawAllergyBox(el, picked, name, open = false) {
  el.innerHTML = `<details class="al-box" ${open ? 'open' : ''}><summary></summary><div class="opts">${ALLERGEN_GROUPS.map(([title, list]) => `<h3 class="opts-h">${title}</h3>` + list.map(a => `<label class="opt pick"><input type="checkbox" name="${name}" value="${a}" ${picked.includes(a) ? 'checked' : ''}>${a}</label>`).join('')).join('')}</div></details>`;
  const text = () => { const v = checkedValues(name); $('summary', el).textContent = v.join(', ') || '알레르기 선택'; $('summary', el).classList.toggle('empty', !v.length); };
  el.onchange = text; text();
}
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
    const inner = `${s.max ? '최대 ' : ''}${t.cap}인<small>${esc(t.name)}${s.note ? ' ' + s.note : ''}</small>`;
    const cls = `tb ${s.max ? 'max' : ''} ${s.cls || ''} ${t.shape === 'circle' ? 'round' : ''}`;
    return action ? `<button type="button" class="${cls}" style="${pos}" data-act="${action}" data-id="${t.id}" ${s.off ? 'disabled' : ''} aria-label="${esc(t.name)} 자리 ${t.cap}인석${s.note ? ' ' + s.note : ''}">${inner}</button>`
      : `<div class="${cls}" style="${pos}">${inner}</div>`;
  }).join('');
}

/* ---------- 사진 고르기 (화면에만 표시) ---------- */
let photoDraft = '';
function readPhoto(input, done) {
  const file = input.files[0];
  if (!file) return;
  if (!file.type.startsWith('image/')) return toast('사진 파일만 가능');
  done(URL.createObjectURL(file));
}
/* 프로필 사진 창: me 를 가진 페이지에서 setupProfilePhoto(me, 다시그리기) 호출 */
function setupProfilePhoto(person, redraw) {
  act.openPhoto = () => { photoDraft = person.photo; avatar($('#photo-preview'), person); $('#photo-file').value = ''; openSheet('photo'); };
  $('#photo-file').addEventListener('change', e => readPhoto(e.target, url => { photoDraft = url; avatar($('#photo-preview'), { ...person, photo: url }); }));
  act.savePhoto = () => { person.photo = photoDraft; closeSheets(); redraw(); toast('프로필 사진 변경 완료'); };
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
/* 이메일: 앞부분 입력 + 주소 고르기. <div data-email="아이디"> 안에 만듭니다. */
const EMAIL_HOSTS = ['naver.com', 'gmail.com', 'daum.net', 'hanmail.net', 'kakao.com', 'nate.com'];
$$('[data-email]').forEach(box => {
  const id = box.dataset.email;
  box.innerHTML = `<div class="row mail"><input class="input" id="${id}" inputmode="email" autocapitalize="none" placeholder="이메일"><span>@</span><select class="input" id="${id}-host" aria-label="이메일 주소">${EMAIL_HOSTS.map(h => `<option>${h}</option>`).join('')}<option value="">직접 입력</option></select></div>
    <input class="input" id="${id}-own" style="margin-top:8px" inputmode="url" autocapitalize="none" placeholder="예: example.com" aria-label="이메일 주소 직접 입력" hidden>`;
  $(`#${id}-host`).addEventListener('change', e => { $(`#${id}-own`).hidden = !!e.target.value; if (!e.target.value) $(`#${id}-own`).focus(); });
  $('#' + id).addEventListener('input', e => { if (/@./.test(e.target.value)) setEmail(id, e.target.value.trim()); });   // 전체 주소를 붙여 넣은 경우
});
function setEmail(id, mail) {
  const at = mail.indexOf('@'), host = mail.slice(at + 1), known = EMAIL_HOSTS.includes(host);
  $('#' + id).value = mail.slice(0, at);
  $(`#${id}-host`).value = known ? host : '';
  $(`#${id}-own`).value = known ? '' : host; $(`#${id}-own`).hidden = known;
}
const getEmail = id => `${$('#' + id).value.trim()}@${$(`#${id}-host`).value || $(`#${id}-own`).value.trim()}`;

/* 전화번호 인증. <div data-phone="아이디"> 안에 만듭니다.
   지금은 화면만 있고 문자는 가지 않습니다. 서버를 연결하면 sendCode 에서 문자를 보내고 checkCode 에서 번호를 비교하세요. */
const checkedPhone = {};      // 인증을 마친 번호
const phoneHint = (id, msg, cls = '') => { $(`#${id}-hint`).textContent = msg; $(`#${id}-hint`).className = 'hint ' + cls; };
function resetPhone(id) { $(`#${id}-num`).value = ''; $(`#${id}-num`).disabled = $(`#${id}-ok`).disabled = true; phoneHint(id, ''); }
$$('[data-phone]').forEach(box => {
  const id = box.dataset.phone;
  box.innerHTML = `<div class="row"><input class="input" id="${id}" type="tel" placeholder="010-0000-0000"><button type="button" class="btn sm" id="${id}-send" data-act="sendCode" data-id="${id}">인증</button></div>
    <div class="row" style="margin-top:8px"><input class="input" id="${id}-num" inputmode="numeric" maxlength="6" autocomplete="one-time-code" placeholder="인증번호 6자리" aria-label="인증번호 6자리"><button type="button" class="btn sm" id="${id}-ok" data-act="checkCode" data-id="${id}">확인</button></div>
    <p class="hint" id="${id}-hint" role="status"></p>`;
  resetPhone(id);
  $('#' + id).addEventListener('input', () => { resetPhone(id); if (phoneOk(id)) phoneHint(id, '인증 완료', 'ok'); });
});
const digits = v => v.replace(/\D/g, '');
const phoneOk = id => !!checkedPhone[id] && checkedPhone[id] === digits($('#' + id).value);
act.sendCode = el => {
  const id = el.dataset.id;
  if (!isPhone($('#' + id).value)) return fail($('#' + id), '전화번호 확인 필요');
  resetPhone(id);
  $(`#${id}-num`).disabled = $(`#${id}-ok`).disabled = false;
  phoneHint(id, '시안용 · 아무 숫자 6자리 입력');
  $(`#${id}-num`).focus();
};
act.checkCode = el => {
  const id = el.dataset.id;
  if (!/^\d{6}$/.test($(`#${id}-num`).value)) return fail($(`#${id}-num`), '인증번호 6자리 입력');
  checkedPhone[id] = digits($('#' + id).value);
  resetPhone(id); phoneHint(id, '인증 완료', 'ok');
};

/* ---------- 예약 취소 수수료 (손님·사장님 화면이 같은 계산을 씁니다) ---------- */
const startOf = b => new Date(`${b.date}T${b.time}:00`);
const paidOf = b => sumOf(b.items) || b.deposit || 0;               // 미리 낸 돈: 음식값 또는 예약금
const freeUntil = b => new Date(startOf(b) - FREE_HOURS * 3600e3);
function isFreeCancel(b, now = Date.now()) {
  if (b.status === 'waiting' || now <= freeUntil(b)) return true;    // 승인 전이거나 2시간 전까지
  return b.approvedAt > freeUntil(b) && now - b.approvedAt < GRACE_MINUTES * 60e3;
}
/* 수수료를 받을 때의 금액. 자리 + 음식 수수료를 합쳐 한도를 넘지 않습니다. */
function cancelFee(store, b) {
  const food = sumOf(b.items), max = food ? Math.floor(food * store.fee.limit / 100) : paidOf(b);
  const seat = Math.min(store.fee.seat * b.people, max), foodFee = Math.min(Math.floor(food * store.fee.food / 100), max - seat);
  return { seat, food: foodFee, total: seat + foodFee, max };       // max: 노쇼일 때 금액
}
const feeRows = f => (f.seat ? row('자리 수수료', won(f.seat)) : '') + (f.food ? row('음식 수수료', won(f.food)) : '');
const nearHour = n => { const d = new Date(Date.now() + n * 3600e3); return { date: ymd(d), time: pad(d.getHours()) + ':00' }; };   // 예시용: 지금에서 n시간 뒤

/* 회원정보 변경 화면 공통 */
function fillProfile(person) {
  $('#p1').value = person.nick; $('#p2').value = ''; $('#p3').value = ''; setEmail('p4', person.email); $('#p5').value = person.phone;
  checkedPhone.p5 = digits(person.phone); resetPhone('p5'); phoneHint('p5', '인증 완료', 'ok');
  avatar($('#profile-av'), person);
}
function readProfile(person) {
  const [nick, pw, pw2, email, phone] = [1, 2, 3, 4, 5].map(i => $('#p' + i)), mail = getEmail('p4');
  if (!nick.value.trim()) return fail(nick, '닉네임 입력');
  if (pw.value !== pw2.value) return fail(pw2, '비밀번호 불일치');
  if (!isEmail(mail)) return fail(email, '이메일 확인 필요');
  if (!isPhone(phone.value)) return fail(phone, '전화번호 확인 필요');
  if (!phoneOk('p5')) return fail(phone, '전화번호 인증 필요');
  Object.assign(person, { nick: nick.value.trim(), email: mail, phone: phone.value });
  return true;
}
