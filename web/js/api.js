/* 데이터를 가져오는 곳은 이 파일 하나로 모읍니다.
   지금은 예시 데이터를 돌려주고, 서버와 MariaDB가 준비되면
   각 함수 안을 fetch('/api/...') 로 바꾸면 됩니다. 화면 코드는 그대로 둡니다.
   함수가 모두 Promise 를 돌려주는 것도 그 때문입니다. */
const SAMPLE_TABLES = [
  { storeName: '스시 하루', tableName: 'A1', capacity: 2, reserved: true, qrToken: '3fe485c3688e5553716e0c7b' },
  { storeName: '스시 하루', tableName: 'A2', capacity: 2, reserved: false, qrToken: '4c41262ba9e45f184f801532' },
  { storeName: '스시 하루', tableName: 'A3', capacity: 2, reserved: false, qrToken: '07835922f53d70c530b4fe18' },
  { storeName: '스시 하루', tableName: 'A4', capacity: 2, reserved: false, qrToken: '3eeba267a99f8d78b1386bf9' },
  { storeName: '스시 하루', tableName: 'B1', capacity: 1, reserved: false, qrToken: 'af5d0da8963398b601a81268' },
  { storeName: '스시 하루', tableName: 'B2', capacity: 1, reserved: false, qrToken: '3d3c7eda0660b01d3e3ba284' },
  { storeName: '스시 하루', tableName: 'B3', capacity: 1, reserved: false, qrToken: 'cee28fcf0eb491bfcc66903c' },
  { storeName: '스시 하루', tableName: 'B4', capacity: 1, reserved: false, qrToken: '1eca3dc081eea7d8b507c18d' },
  { storeName: '스시 하루', tableName: 'B5', capacity: 1, reserved: false, qrToken: '7c9a93098fe9d5102d500404' },
  { storeName: '스시 하루', tableName: 'C1', capacity: 6, reserved: false, qrToken: '84439b5a135132f322b3cd42' },
  { storeName: '스시 하루', tableName: 'C2', capacity: 6, reserved: false, qrToken: 'ef960b04d1ddb38aca1e0bd4' },
];

const api = {
  // QR 코드의 토큰으로 자리를 찾습니다. 없으면 null.
  // 나중에: GET /api/qr/:token
  async getTableByQr(token) {
    return SAMPLE_TABLES.find(t => t.qrToken === token) || null;
  },

  // 사장님 가게의 자리 목록 (QR 토큰 포함)
  // 나중에: GET /api/owner/tables
  async getOwnerTables() {
    return SAMPLE_TABLES;
  },
};
