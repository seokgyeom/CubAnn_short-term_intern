import express from 'express';
import { createPool } from 'mariadb';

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

// 오류의 자세한 내용은 터미널에만 남깁니다.
app.use((err, req, res, next) => {
  console.error(err);
  res.status(err.status ?? 500).json({ error: '요청을 처리하지 못했어요' });
});

// 이 컴퓨터에서만 접속할 수 있습니다.
app.listen(3000, '127.0.0.1', () => console.log('http://localhost:3000'));
