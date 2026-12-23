-- 테이블잇 MariaDB 설계 초안
-- 실행: mariadb -u 사용자 -p < db/schema.sql

CREATE DATABASE IF NOT EXISTS tableit CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE tableit;

-- 회원 (손님 / 사장님)
CREATE TABLE members (
  member_id     INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  role          ENUM('guest','owner') NOT NULL,
  login_id      VARCHAR(30) UNIQUE,                 -- 구글 로그인만 쓰면 NULL
  password_hash VARCHAR(255),                       -- 비밀번호 원문은 저장하지 않음
  google_id     VARCHAR(64) UNIQUE,
  nickname      VARCHAR(30) NOT NULL,
  email         VARCHAR(100) NOT NULL,
  phone         VARCHAR(20),
  birth_date    DATE,
  gender        ENUM('male','female'),
  photo_url     VARCHAR(255),
  allergy_note  VARCHAR(200),                       -- 그 밖의 알레르기
  created_at    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- 가게
CREATE TABLE stores (
  store_id    INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  owner_id    INT UNSIGNED NOT NULL,
  name        VARCHAR(50) NOT NULL,
  business_no VARCHAR(12) NOT NULL UNIQUE,
  category    VARCHAR(20) NOT NULL,                 -- 한식, 양식, 일식, 중식
  address     VARCHAR(200) NOT NULL,
  photo_url   VARCHAR(255),
  open_time   TIME NOT NULL,
  close_time  TIME NOT NULL,
  FOREIGN KEY (owner_id) REFERENCES members(member_id)
) ENGINE=InnoDB;

-- 자리 (배치와 QR)
CREATE TABLE store_tables (
  table_id  INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  store_id  INT UNSIGNED NOT NULL,
  name      VARCHAR(20) NOT NULL,                   -- A1, B1 ...
  capacity  TINYINT UNSIGNED NOT NULL,
  pos_x     SMALLINT NOT NULL DEFAULT 0,
  pos_y     SMALLINT NOT NULL DEFAULT 0,
  width     SMALLINT UNSIGNED NOT NULL DEFAULT 80,
  height    SMALLINT UNSIGNED NOT NULL DEFAULT 60,
  shape     ENUM('square','circle') NOT NULL DEFAULT 'square',
  qr_token  CHAR(24) NOT NULL UNIQUE,               -- 추측할 수 없는 무작위 값
  is_active BOOLEAN NOT NULL DEFAULT TRUE,          -- 삭제 대신 숨김 (지난 주문 보존)
  UNIQUE (store_id, name),
  FOREIGN KEY (store_id) REFERENCES stores(store_id)
) ENGINE=InnoDB;

-- 메뉴와 옵션
CREATE TABLE menus (
  menu_id     INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  store_id    INT UNSIGNED NOT NULL,
  name        VARCHAR(50) NOT NULL,
  price       INT UNSIGNED NOT NULL,
  description VARCHAR(200),
  photo_url   VARCHAR(255),
  is_active   BOOLEAN NOT NULL DEFAULT TRUE,
  FOREIGN KEY (store_id) REFERENCES stores(store_id)
) ENGINE=InnoDB;

CREATE TABLE menu_option_groups (
  group_id    INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  menu_id     INT UNSIGNED NOT NULL,
  name        VARCHAR(30) NOT NULL,                 -- 고추냉이, 추가 선택
  is_required BOOLEAN NOT NULL DEFAULT FALSE,
  is_multiple BOOLEAN NOT NULL DEFAULT FALSE,
  FOREIGN KEY (menu_id) REFERENCES menus(menu_id)
) ENGINE=InnoDB;

CREATE TABLE menu_options (
  option_id   INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  group_id    INT UNSIGNED NOT NULL,
  name        VARCHAR(30) NOT NULL,
  extra_price INT UNSIGNED NOT NULL DEFAULT 0,
  FOREIGN KEY (group_id) REFERENCES menu_option_groups(group_id)
) ENGINE=InnoDB;

-- 알레르기
CREATE TABLE allergens (
  allergen_id TINYINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name        VARCHAR(20) NOT NULL UNIQUE
) ENGINE=InnoDB;

CREATE TABLE member_allergens (
  member_id   INT UNSIGNED NOT NULL,
  allergen_id TINYINT UNSIGNED NOT NULL,
  PRIMARY KEY (member_id, allergen_id),
  FOREIGN KEY (member_id) REFERENCES members(member_id) ON DELETE CASCADE,
  FOREIGN KEY (allergen_id) REFERENCES allergens(allergen_id)
) ENGINE=InnoDB;

CREATE TABLE menu_allergens (
  menu_id     INT UNSIGNED NOT NULL,
  allergen_id TINYINT UNSIGNED NOT NULL,
  PRIMARY KEY (menu_id, allergen_id),
  FOREIGN KEY (menu_id) REFERENCES menus(menu_id) ON DELETE CASCADE,
  FOREIGN KEY (allergen_id) REFERENCES allergens(allergen_id)
) ENGINE=InnoDB;

-- 예약 (같은 자리·시간이 겹치는지는 서버에서 트랜잭션으로 확인)
CREATE TABLE reservations (
  reservation_id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  member_id      INT UNSIGNED NOT NULL,
  store_id       INT UNSIGNED NOT NULL,
  table_id       INT UNSIGNED NOT NULL,
  visit_at       DATETIME NOT NULL,
  party_size     TINYINT UNSIGNED NOT NULL,
  `status`       ENUM('waiting','confirmed','seated','done','rejected','cancelled') NOT NULL DEFAULT 'waiting',
  reject_reason  VARCHAR(200),
  created_at     DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_table_time (table_id, visit_at),
  INDEX idx_member (member_id, visit_at),
  INDEX idx_store (store_id, visit_at),
  FOREIGN KEY (member_id) REFERENCES members(member_id),
  FOREIGN KEY (store_id) REFERENCES stores(store_id),
  FOREIGN KEY (table_id) REFERENCES store_tables(table_id)
) ENGINE=InnoDB;

-- 결제 (예약 메뉴는 선결제, 추가 주문은 식사 후 한 번에)
CREATE TABLE payments (
  payment_id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  amount     INT UNSIGNED NOT NULL,
  method     VARCHAR(20) NOT NULL,
  `status`   ENUM('paid','refunded') NOT NULL DEFAULT 'paid',
  paid_at    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- 주문. QR로 예약 없이 주문하면 reservation_id, member_id 가 NULL
CREATE TABLE orders (
  order_id       INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  table_id       INT UNSIGNED NOT NULL,
  reservation_id INT UNSIGNED,
  member_id      INT UNSIGNED,
  payment_id     INT UNSIGNED,                      -- NULL 이면 아직 결제 전
  kind           ENUM('prepaid','extra') NOT NULL,
  ordered_at     DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_table_unpaid (table_id, payment_id),
  FOREIGN KEY (table_id) REFERENCES store_tables(table_id),
  FOREIGN KEY (reservation_id) REFERENCES reservations(reservation_id),
  FOREIGN KEY (member_id) REFERENCES members(member_id),
  FOREIGN KEY (payment_id) REFERENCES payments(payment_id)
) ENGINE=InnoDB;

-- 이름과 가격은 주문 당시 값을 복사 (나중에 메뉴 가격이 바뀌어도 유지)
CREATE TABLE order_items (
  order_item_id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  order_id      INT UNSIGNED NOT NULL,
  menu_id       INT UNSIGNED NOT NULL,
  menu_name     VARCHAR(50) NOT NULL,
  unit_price    INT UNSIGNED NOT NULL,
  quantity      TINYINT UNSIGNED NOT NULL,
  request_note  VARCHAR(200),
  cook_status   ENUM('received','cooking','done') NOT NULL DEFAULT 'received',
  FOREIGN KEY (order_id) REFERENCES orders(order_id),
  FOREIGN KEY (menu_id) REFERENCES menus(menu_id)
) ENGINE=InnoDB;

CREATE TABLE order_item_options (
  order_item_id INT UNSIGNED NOT NULL,
  option_id     INT UNSIGNED NOT NULL,
  option_name   VARCHAR(30) NOT NULL,
  extra_price   INT UNSIGNED NOT NULL DEFAULT 0,
  PRIMARY KEY (order_item_id, option_id),
  FOREIGN KEY (order_item_id) REFERENCES order_items(order_item_id),
  FOREIGN KEY (option_id) REFERENCES menu_options(option_id)
) ENGINE=InnoDB;

-- 찜 / 리뷰 / 검색 기록
CREATE TABLE wishes (
  member_id  INT UNSIGNED NOT NULL,
  store_id   INT UNSIGNED NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (member_id, store_id),
  FOREIGN KEY (member_id) REFERENCES members(member_id) ON DELETE CASCADE,
  FOREIGN KEY (store_id) REFERENCES stores(store_id)
) ENGINE=InnoDB;

CREATE TABLE reviews (
  review_id      INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  reservation_id INT UNSIGNED NOT NULL UNIQUE,      -- 방문 한 번에 리뷰 하나
  rating         TINYINT UNSIGNED NOT NULL CHECK (rating BETWEEN 1 AND 5),
  content        VARCHAR(1000) NOT NULL,
  owner_reply    VARCHAR(1000),
  created_at     DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  replied_at     DATETIME,
  FOREIGN KEY (reservation_id) REFERENCES reservations(reservation_id)
) ENGINE=InnoDB;

CREATE TABLE search_history (
  search_id   INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  member_id   INT UNSIGNED NOT NULL,
  keyword     VARCHAR(50) NOT NULL,
  searched_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_member_time (member_id, searched_at),
  FOREIGN KEY (member_id) REFERENCES members(member_id) ON DELETE CASCADE
) ENGINE=InnoDB;

INSERT INTO allergens (name) VALUES
  ('달걀'),('우유'),('밀'),('대두'),('땅콩'),('견과류'),('새우'),('게'),('조개류'),('생선'),('복숭아');
