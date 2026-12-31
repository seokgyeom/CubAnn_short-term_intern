import express from 'express';
import { createPool } from 'mariadb';
import { randomBytes, scryptSync } from 'node:crypto';

// DB 접속 정보는 .env 파일에서 읽습니다. (.env.example 참고)
const db = createPool({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
});

const app = express();
app.use(express.json());
app.use(express.static('web')); // 웹페이지 보여주기

// 가게 목록 API
app.get('/api/stores', async (req, res) => {
  const rows = await db.query('SELECT id, name, location, description FROM store ORDER BY id');
  res.json(rows);
});

// 회원가입 API
app.post('/api/signup', async (req, res) => {
  const { id, password, name, gender, birth, role } = req.body;
  if (!id || !password || !name) return res.status(400).json({ error: '빈칸을 확인해주세요' });
  if (id.length > 30 || name.length > 20) return res.status(400).json({ error: '아이디는 30자, 닉네임은 20자까지예요' });
  if (!/^(?=.*[A-Z])(?=.*[a-z])(?=.*\d).{6,16}$/.test(password)) return res.status(400).json({ error: '비밀번호는 대문자, 소문자, 숫자를 넣어 6~16자로 입력해주세요' });
  const salt = randomBytes(16).toString('hex');
  const hash = salt + ':' + scryptSync(password, salt, 64).toString('hex');
  try {
    await db.query(
      `INSERT INTO user (id, password, name, gender, age, role)
       VALUES (?, ?, ?, ?, TIMESTAMPDIFF(YEAR, ?, CURDATE()), ?)`,
      [id, hash, name, gender, birth, role]);
    res.status(201).json({ ok: true });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') return res.status(409).json({ error: '이미 있는 아이디예요' });
    throw err;
  }
});


// 오류의 자세한 내용은 터미널에만 남깁니다.
app.use((err, req, res, next) => {
  console.error(err);
  res.status(err.status ?? 500).json({ error: '요청을 처리하지 못했어요' });
});

// 이 컴퓨터에서만 접속할 수 있습니다.
app.listen(3000, '127.0.0.1', () => console.log('http://localhost:3000'));
