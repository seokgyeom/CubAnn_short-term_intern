/* 사장님 페이지의 테이블 QR 목록.
   QR 주소는 지금 열려 있는 사이트 주소를 기준으로 만듭니다. */
function qrUrl(token) {
  const url = new URL('index.html', location.href);
  url.search = '';
  url.hash = '';
  url.searchParams.set('qr', token);
  return url.href;
}

async function drawQrList() {
  const list = document.querySelector('#qr-list');
  const tables = await api.getOwnerTables();
  list.replaceChildren(...tables.map(t => {
    const url = qrUrl(t.qrToken);
    const qr = qrcode(0, 'M');
    qr.addData(url);
    qr.make();

    const card = document.createElement('a');
    card.className = 'qr-card';
    card.href = url;
    card.target = '_blank';
    const img = document.createElement('img');
    img.src = qr.createDataURL(8, 32);
    img.alt = `${t.tableName} 자리 QR 코드`;
    const name = document.createElement('b');
    name.textContent = `${t.tableName} 자리`;
    const desc = document.createElement('span');
    desc.textContent = '찍으면 바로 주문할 수 있어요';
    card.append(img, name, desc);
    return card;
  }));

  // 내 컴퓨터에서만 열리는 주소면 인쇄 전에 알려줌
  const local = location.protocol === 'file:' || ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname);
  document.querySelector('#qr-local').hidden = !local;
}
document.querySelector('#qr-print').addEventListener('click', () => window.print());
drawQrList();
show();
