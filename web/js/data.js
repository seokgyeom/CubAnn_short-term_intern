/* 화면에 보여줄 예시 데이터입니다. 저장되지 않으며 새로고침하면 처음으로 돌아갑니다.
   나중에 서버를 연결할 때 이 파일의 내용을 서버에서 받아온 값으로 바꾸면 됩니다. */
const ALLERGENS = ['달걀', '우유', '밀', '대두', '땅콩', '견과류', '새우', '게', '조개류', '생선', '복숭아'];
const CATEGORIES = ['한식', '양식', '일식', '중식'];

/* 자리 위치와 크기는 가로 320 × 세로 400 크기의 배치판 기준입니다. */
const BOARD = { w: 320, h: 400 };
const LAYOUT = [
  ['A1', 2, 12, 12, 88, 60], ['A2', 2, 112, 12, 88, 60], ['B1', 1, 240, 12, 64, 48],
  ['A3', 2, 12, 84, 88, 60], ['A4', 2, 112, 84, 88, 60], ['B2', 1, 240, 76, 64, 48],
  ['C1', 6, 12, 160, 188, 104], ['B3', 1, 240, 140, 64, 48], ['B4', 1, 240, 204, 64, 48],
  ['C2', 6, 12, 280, 188, 104], ['B5', 1, 240, 268, 64, 48],
];
const QR_TOKENS = {
  A1: '3fe485c3688e5553716e0c7b', A2: '4c41262ba9e45f184f801532', A3: '07835922f53d70c530b4fe18',
  A4: '3eeba267a99f8d78b1386bf9', B1: 'af5d0da8963398b601a81268', B2: '3d3c7eda0660b01d3e3ba284',
  B3: 'cee28fcf0eb491bfcc66903c', B4: '1eca3dc081eea7d8b507c18d', B5: '7c9a93098fe9d5102d500404',
  C1: '84439b5a135132f322b3cd42', C2: 'ef960b04d1ddb38aca1e0bd4',
};
const makeTables = (tokens = {}) => LAYOUT.map(([name, cap, x, y, w, h], i) =>
  ({ id: i + 1, name, cap, x, y, w, h, shape: 'square', qr: tokens[name] || null }));

let nextId = 1000;
const newId = () => ++nextId;
const group = (name, required, multiple, options) =>
  ({ name, required, multiple, options: options.map(([n, price = 0]) => ({ name: n, price })) });
const menu = (emoji, name, price, desc, allergens, groups = []) =>
  ({ id: newId(), emoji, photo: '', name, price, desc, allergens, groups });
const review = (user, stars, text, date, reply = '') => ({ id: newId(), user, stars, text, date, reply });

const wasabi = () => group('고추냉이', true, false, [['보통'], ['적게'], ['빼기']]);
const spicy = () => group('맵기', true, false, [['보통'], ['순하게'], ['맵게']]);

const STORES = [
  { id: 1, name: '스시 하루', cat: '일식', emoji: '🍣', color: 'g3', photo: '', addr: '유성구 대학로 82', lat: 36.3625, lng: 127.3445, open: '12:00', close: '22:00', wish: 3021, rec: 5, tables: makeTables(QR_TOKENS),
    menus: [
      menu('🍣', '런치 오마카세', 55000, '스시 10피스와 계절 요리', ['생선', '새우', '달걀'], [wasabi(), group('추가 선택', false, true, [['성게알', 8000], ['연어알', 5000]])]),
      menu('🍱', '디너 오마카세', 110000, '스시 14피스, 사시미, 디저트', ['생선', '새우', '달걀', '우유'], [wasabi(), group('추가 선택', false, true, [['성게알', 8000], ['연어알', 5000]])]),
      menu('🍚', '연어 덮밥', 17000, '숙성 연어와 연어알', ['생선', '대두'], [wasabi(), group('밥 양', true, false, [['보통'], ['많이', 1000]])]),
      menu('🍜', '우동', 9000, '가쓰오 육수 우동', ['밀', '대두', '생선'], [group('추가 선택', false, true, [['유부', 1000], ['면 추가', 2000]])]),
    ],
    reviews: [
      review('맛잘알', 5, '재료가 신선하고 직원분들이 친절해요.', '2026-12-14', '찾아주셔서 감사합니다!'),
      review('먹방러', 5, '양이 넉넉하고 맛있어요. 주말에는 예약하고 가세요.', '2026-12-08'),
      review('지우', 4, '분위기가 조용해서 데이트하기 좋아요.', '2026-11-29'),
    ] },
  { id: 2, name: '정담 한상', cat: '한식', emoji: '🍲', color: 'g1', photo: '', addr: '중구 중앙로 126', lat: 36.3285, lng: 127.4245, open: '11:00', close: '22:00', wish: 1284, rec: 4, tables: makeTables(),
    menus: [
      menu('🥩', '한우 불고기 정식', 18000, '달큰한 한우 불고기와 반찬 7가지', ['대두', '밀'], [group('밥', true, false, [['흰쌀밥'], ['잡곡밥']])]),
      menu('🍲', '된장찌개 정식', 11000, '집된장으로 끓인 차돌 된장찌개', ['대두', '조개류'], [spicy()]),
      menu('🥞', '해물파전', 16000, '오징어와 새우를 넣은 바삭한 파전', ['밀', '달걀', '새우']),
      menu('🥤', '식혜', 4000, '직접 담근 식혜', []),
    ],
    reviews: [review('밥심', 5, '반찬이 다 맛있어요.', '2026-12-10'), review('소담', 4, '부모님과 가기 좋아요.', '2026-12-02')] },
  { id: 3, name: '트라토리아 루체', cat: '양식', emoji: '🍝', color: 'g4', photo: '', addr: '서구 둔산로 52', lat: 36.3512, lng: 127.3790, open: '11:00', close: '23:00', wish: 2310, rec: 3, tables: makeTables(),
    menus: [
      menu('🍝', '트러플 크림 파스타', 24000, '트러플 향을 더한 크림 파스타', ['밀', '우유', '달걀'], [group('면 익힘', true, false, [['보통'], ['단단하게'], ['부드럽게']])]),
      menu('🍕', '마르게리타', 22000, '화덕에서 구운 피자', ['밀', '우유'], [group('추가 선택', false, true, [['치즈 추가', 3000]])]),
      menu('🥩', '채끝 스테이크', 46000, '채끝 200g과 구운 채소', ['우유'], [group('굽기', true, false, [['미디엄'], ['레어'], ['웰던']])]),
      menu('🥗', '콥 샐러드', 14000, '닭가슴살과 아보카도', ['달걀', '우유', '견과류']),
    ],
    reviews: [review('면순이', 5, '크림 파스타가 진해요.', '2026-12-12'), review('올리브', 4, '창가 자리가 좋아요.', '2026-12-05'), review('도우', 4, '피자가 담백해요.', '2026-11-30')] },
  { id: 4, name: '홍운 반점', cat: '중식', emoji: '🥟', color: 'g5', photo: '', addr: '동구 중앙로 203', lat: 36.3318, lng: 127.4325, open: '11:00', close: '21:00', wish: 874, rec: 1, tables: makeTables(),
    menus: [
      menu('🍜', '짜장면', 8000, '직접 볶은 춘장으로 만든 짜장', ['밀', '대두'], [group('양', true, false, [['보통'], ['곱빼기', 1000]])]),
      menu('🌶', '짬뽕', 10000, '불맛 나는 해물 짬뽕', ['밀', '새우', '조개류'], [spicy()]),
      menu('🍖', '찹쌀 탕수육', 24000, '겉은 바삭하고 속은 쫄깃해요', ['밀', '달걀'], [group('소스', true, false, [['따로'], ['부어서']])]),
      menu('🥟', '군만두', 7000, '직접 빚은 고기만두 8개', ['밀', '대두']),
    ],
    reviews: [review('곱빼기', 4, '탕수육이 바삭해요.', '2026-12-09'), review('춘장', 4, '양이 많아요.', '2026-11-27')] },
  { id: 5, name: '브런치 앤 코', cat: '양식', emoji: '🥞', color: 'g2', photo: '', addr: '유성구 문화원로 77', lat: 36.3575, lng: 127.3500, open: '09:00', close: '17:00', wish: 960, rec: 2, tables: makeTables(),
    menus: [
      menu('🍳', '에그 베네딕트', 16000, '수란과 베이컨', ['달걀', '우유', '밀']),
      menu('🥞', '리코타 팬케이크', 15000, '리코타 치즈와 베리', ['달걀', '우유', '밀'], [group('추가 선택', false, true, [['베리 추가', 3000], ['시럽 추가', 500]])]),
      menu('🥪', '클럽 샌드위치', 13000, '닭가슴살과 토마토', ['밀', '달걀']),
      menu('☕', '플랫 화이트', 5500, '진한 우유 커피', ['우유'], [group('온도', true, false, [['따뜻하게'], ['차갑게']])]),
    ],
    reviews: [review('늦잠', 5, '팬케이크가 폭신해요.', '2026-12-13'), review('커피콩', 3, '주말 아침에는 붐벼요.', '2026-12-06')] },
];

/* 서비스 지역: 대전. 첫 번째 장소(대전시청)가 내 위치를 알 수 없거나 대전 밖일 때의 기준입니다.
   위치를 직접 고를 때 쓰는 목록 (가게와 장소의 좌표는 대략적인 예시 값) */
const PLACES = [
  { name: '대전시청', lat: 36.3504, lng: 127.3845 }, { name: '유성온천역', lat: 36.3537, lng: 127.3415 },
  { name: '충남대', lat: 36.3688, lng: 127.3465 }, { name: '중앙로역', lat: 36.3288, lng: 127.4252 },
  { name: '대전역', lat: 36.3324, lng: 127.4342 }, { name: '대전복합터미널', lat: 36.3503, lng: 127.4373 },
];
const AREA = { name: '대전', km: 30 };   // 대전시청에서 이 거리 안이면 대전으로 봅니다.

/* QR 코드의 값으로 가게와 자리를 찾습니다. 없으면 null. */
function findTableByQr(token) {
  for (const store of STORES) {
    const table = store.tables.find(t => t.qr && t.qr === token);
    if (table) return { store, table };
  }
  return null;
}
