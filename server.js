const express = require('express');
const session = require('express-session');
const bcrypt = require('bcryptjs');
const path = require('path');
const db = require('./db/database');

const app = express();
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));
app.use(session({
  secret: 'autozakaz-secret',
  resave: false,
  saveUninitialized: false,
  cookie: { maxAge: 1000 * 60 * 60 }
}));

const V = {
  login: v => /^[A-Za-z0-9]{6,}$/.test(v),
  password: v => typeof v === 'string' && v.length >= 8,
  fullName: v => /^[А-Яа-яЁё\s]+$/.test(v) && v.trim().length > 0,
  phone: v => /^8\(\d{3}\)\d{3}-\d{2}-\d{2}$/.test(v),
  email: v => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)
};

app.post('/api/register', (req, res) => {
  const { login, password, fullName, phone, email } = req.body;
  const errors = {};
  if (!V.login(login)) errors.login = 'Логин: латиница/цифры, ≥ 6 символов';
  if (!V.password(password)) errors.password = 'Пароль: минимум 8 символов';
  if (!V.fullName(fullName)) errors.fullName = 'ФИО: только кириллица и пробелы';
  if (!V.phone(phone)) errors.phone = 'Телефон: 8(XXX)XXX-XX-XX';
  if (!V.email(email)) errors.email = 'Некорректный email';
  if (Object.keys(errors).length) return res.status(400).json({ errors });

  try {
    const hash = bcrypt.hashSync(password, 10);
    db.prepare(`INSERT INTO users (login, password_hash, full_name, phone, email)
                VALUES (?, ?, ?, ?, ?)`).run(login, hash, fullName, phone, email);
    res.json({ ok: true });
  } catch (e) {
    if (e.code === 'SQLITE_CONSTRAINT_UNIQUE')
      return res.status(409).json({ errors: { login: 'Логин уже занят' } });
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

app.post('/api/login', (req, res) => {
  const { login, password } = req.body;
  const user = db.prepare('SELECT * FROM users WHERE login = ?').get(login);
  if (!user || !bcrypt.compareSync(password, user.password_hash))
    return res.status(401).json({ error: 'Неверный логин или пароль' });
  req.session.user = { id: user.id, login: user.login, role: user.role, fullName: user.full_name };
  res.json({ ok: true, user: req.session.user });
});

app.post('/api/logout', (req, res) => req.session.destroy(() => res.json({ ok: true })));

app.get('/api/me', (req, res) => res.json({ user: req.session.user || null }));


const auth = (req, res, next) => req.session.user ? next() : res.status(401).json({ error: 'Не авторизован' });
const adminOnly = (req, res, next) =>
  req.session.user?.role === 'admin' ? next() : res.status(403).json({ error: 'Доступ запрещён' });

app.get('/api/cars', auth, (req, res) => {
  res.json(db.prepare('SELECT * FROM cars ORDER BY class, name').all());
});

app.get('/api/orders', auth, (req, res) => {
  const rows = db.prepare(`
    SELECT o.*, c.name AS car_name, c.class AS car_class, c.body_type,
           r.id AS review_id, r.rating, r.text AS review_text
    FROM orders o
    JOIN cars c ON c.id = o.car_id
    LEFT JOIN reviews r ON r.order_id = o.id
    WHERE o.user_id = ? ORDER BY o.created_at DESC`).all(req.session.user.id);
  res.json(rows);
});

app.post('/api/orders', auth, (req, res) => {
  const { carId, startDate, deliveryMethod, paymentMethod } = req.body;
  if (!carId || !startDate || !deliveryMethod || !paymentMethod)
    return res.status(400).json({ error: 'Заполните все поля' });
  const car = db.prepare('SELECT * FROM cars WHERE id = ?').get(carId);
  if (!car) return res.status(404).json({ error: 'Автомобиль не найден' });
  db.prepare(`INSERT INTO orders (user_id, car_id, start_date, delivery_method, payment_method)
              VALUES (?, ?, ?, ?, ?)`)
    .run(req.session.user.id, carId, startDate, deliveryMethod, paymentMethod);
  res.json({ ok: true });
});

app.post('/api/reviews', auth, (req, res) => {
  const { orderId, rating, text } = req.body;
  const order = db.prepare('SELECT * FROM orders WHERE id = ? AND user_id = ?')
                  .get(orderId, req.session.user.id);
  if (!order) return res.status(404).json({ error: 'Заявка не найдена' });
  if (order.status !== 'Завершено')
    return res.status(400).json({ error: 'Отзыв доступен только после завершения аренды' });
  if (!rating || rating < 1 || rating > 5 || !text?.trim())
    return res.status(400).json({ error: 'Заполните оценку и текст' });
  try {
    db.prepare('INSERT INTO reviews (order_id, user_id, rating, text) VALUES (?, ?, ?, ?)')
      .run(orderId, req.session.user.id, rating, text.trim());
    res.json({ ok: true });
  } catch {
    res.status(409).json({ error: 'Отзыв уже оставлен' });
  }
});

/* ---------- Админ ---------- */
app.get('/api/admin/orders', adminOnly, (req, res) => {
  const { status, carClass, date } = req.query;
  let sql = `SELECT o.*, u.full_name, u.phone, u.email,
                    c.name AS car_name, c.class AS car_class, c.body_type
             FROM orders o
             JOIN users u ON u.id = o.user_id
             JOIN cars c ON c.id = o.car_id WHERE 1=1`;
  const params = [];
  if (status)   { sql += ' AND o.status = ?';        params.push(status); }
  if (carClass) { sql += ' AND c.class = ?';         params.push(carClass); }
  if (date)     { sql += ' AND date(o.start_date) = date(?)'; params.push(date); }
  sql += ' ORDER BY o.created_at DESC';
  res.json(db.prepare(sql).all(...params));
});

app.patch('/api/admin/orders/:id', adminOnly, (req, res) => {
  const { status } = req.body;
  if (!['Новая', 'Машина назначена', 'Завершено'].includes(status))
    return res.status(400).json({ error: 'Неверный статус' });
  db.prepare('UPDATE orders SET status = ? WHERE id = ?').run(status, req.params.id);
  if (status === 'Машина назначена' || status === 'Завершено') {
    const o = db.prepare('SELECT car_id FROM orders WHERE id = ?').get(req.params.id);
    db.prepare('UPDATE cars SET busy = 1 WHERE id = ?').run(o.car_id);
  }
  res.json({ ok: true });
});

const PORT = 3000;
app.listen(PORT, () => console.log(`Сервер: http://localhost:${PORT}`));