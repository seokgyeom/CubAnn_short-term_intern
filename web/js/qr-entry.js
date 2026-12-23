/* 손님이 테이블 QR을 찍고 들어왔을 때 (index.html?qr=토큰)
   그 자리의 추가 주문 화면을 바로 엽니다. */
async function openByQr(token) {
  let table = null;
  try { table = await api.getTableByQr(token); } catch (e) { /* 아래에서 안내 화면 표시 */ }

  if (!table) {
    if (location.hash === '#qr-error') show();
    else location.replace('#qr-error');
    return;
  }
  document.body.classList.add('from-qr');
  document.body.classList.toggle('walk-in', !table.reserved);
  $$('[data-table-name]').forEach(e => { e.textContent = `${table.storeName} · ${table.tableName}`; });

  if (!location.hash || location.hash === '#qr-error') location.replace('#order-more');
  else show();
}

const qrToken = new URLSearchParams(location.search).get('qr');
if (qrToken !== null) openByQr(qrToken);
else show();
