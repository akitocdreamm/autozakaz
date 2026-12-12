const Database = require('better-sqlite3');
const bcrypt = require('bcryptjs');
const path = require('path');

const db = new Database(path.join(__dirname, 'autozakaz.db'));
db.pragma('foreign_keys = ON');

db.exec(`
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  login TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  full_name TEXT NOT NULL,
  phone TEXT NOT NULL,
  email TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'user',
  created_at TEXT DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS cars (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  class TEXT NOT NULL,        -- эконом / комфорт / бизнес
  body_type TEXT NOT NULL,    -- седан / хэтчбек / кроссовер / минивэн
  busy INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS orders (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  car_id INTEGER NOT NULL,
  start_date TEXT NOT NULL,
  delivery_method TEXT NOT NULL,  -- самовывоз / доставка
  payment_method TEXT NOT NULL,   -- при получении / СБП
  status TEXT NOT NULL DEFAULT 'Новая',
  created_at TEXT DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (car_id) REFERENCES cars(id)
);

CREATE TABLE IF NOT EXISTS reviews (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  order_id INTEGER UNIQUE NOT NULL,
  user_id INTEGER NOT NULL,
  rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
  text TEXT NOT NULL,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
  FOREIGN KEY (user_id) REFERENCES users(id)
);
`);

// Начальное наполнение
const carCount = db.prepare('SELECT COUNT(*) AS c FROM cars').get().c;
if (carCount === 0) {
  const insert = db.prepare('INSERT INTO cars (name, class, body_type) VALUES (?, ?, ?)');
  const cars = [
    ['Lada Vesta', 'эконом', 'седан'],
    ['Kia Rio', 'эконом', 'седан'],
    ['Hyundai Solaris', 'эконом', 'хэтчбек'],
    ['Toyota Camry', 'комфорт', 'седан'],
    ['Skoda Octavia', 'комфорт', 'седан'],
    ['Nissan X-Trail', 'комфорт', 'кроссовер'],
    ['BMW 5 Series', 'бизнес', 'седан'],
    ['Audi A6', 'бизнес', 'седан'],
    ['Mercedes V-Class', 'бизнес', 'минивэн']
  ];
  const tx = db.transaction(() => cars.forEach(c => insert.run(...c)));
  tx();
}

// Администратор
const admin = db.prepare("SELECT id FROM users WHERE login = 'Auto2027'").get();
if (!admin) {
  db.prepare(`INSERT INTO users (login, password_hash, full_name, phone, email, role)
              VALUES (?, ?, ?, ?, ?, 'admin')`)
    .run('Auto2027', bcrypt.hashSync('Demo27', 10),
         'Администратор Портал', '8(900)000-00-00', 'admin@autozakaz.ru');
}

module.exports = db;