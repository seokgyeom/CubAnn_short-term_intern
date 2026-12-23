/* 화면 이동만 담당합니다. 데이터 저장·계산·검증 기능은 없습니다.
   주소 규칙:  #화면이름  또는  #화면이름/탭이름   예) #store/seat        */
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
const screens = $$('[data-screen]');
const nav = document.querySelector('.bnav');
const stack = [];
let replacing = false;

function closeSheets() {
  $$('.dim').forEach(d => d.classList.remove('show'));
}

function show() {
  const hash = location.hash.slice(1);
  const [name, tab] = hash.split('/');
  const screen = screens.find(s => s.dataset.screen === name) || screens[0];
  const changed = !screen.classList.contains('active');

  screens.forEach(s => s.classList.toggle('active', s === screen));
  if (changed) $$('.scroll', screen).forEach(s => { s.scrollTop = 0; });

  // 화면 안의 탭
  const panels = $$('[data-panel]', screen);
  if (panels.length) {
    const cur = panels.some(p => p.dataset.panel === tab) ? tab : panels[0].dataset.panel;
    panels.forEach(p => { p.hidden = p.dataset.panel !== cur; });
    $$('[data-tab]', screen).forEach(t => t.classList.toggle('on', t.dataset.tab === cur));
  }

  // 하단 메뉴
  nav.hidden = !screen.classList.contains('has-nav');
  $$('a', nav).forEach(a => a.classList.toggle('on', a.hash === '#' + screen.dataset.screen));
  closeSheets();

  // 뒤로가기 기록
  if (replacing) stack[stack.length - 1] = hash;
  else if (stack.length > 1 && stack[stack.length - 2] === hash) stack.pop();
  else if (stack[stack.length - 1] !== hash) stack.push(hash);
  replacing = false;

  if (screen.dataset.screen === 'splash') {
    setTimeout(() => {
      if (screen.classList.contains('active')) { replacing = true; location.replace('#login'); }
    }, 1500);
  }
}

// 로그인 화면의 손님 / 사장님 선택
function setRole(role) {
  $$('[data-role]').forEach(b => b.classList.toggle('on', b.dataset.role === role));
  $$('.only-owner').forEach(e => { e.hidden = role !== 'owner'; });
  $$('.only-guest').forEach(e => { e.hidden = role === 'owner'; });
  $$('[data-login]').forEach(a => { a.href = role === 'owner' ? 'owner.html' : '#home'; });
}

document.addEventListener('click', e => {
  const t = e.target.closest('[data-tab],[data-replace],[data-back],[data-sheet],[data-close],[data-role]');
  if (e.target.classList.contains('dim')) return closeSheets();
  if (!t) return;
  if (t.dataset.tab || 'replace' in t.dataset) {
    e.preventDefault();
    if (t.hash !== location.hash) { replacing = true; location.replace(t.hash); }
  } else if ('back' in t.dataset) {
    if (stack.length > 1) { e.preventDefault(); history.back(); }
  } else if (t.dataset.sheet) {
    document.getElementById(t.dataset.sheet).classList.add('show');
  } else if ('close' in t.dataset) {
    closeSheets();
  } else if (t.dataset.role) {
    setRole(t.dataset.role);
  }
});
document.addEventListener('submit', e => e.preventDefault());
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeSheets(); });
window.addEventListener('hashchange', show);
if (document.querySelector('[data-role]')) setRole('guest');
// 첫 화면은 qr-entry.js(손님) / owner-qr.js(사장님)에서 show() 로 엽니다.
