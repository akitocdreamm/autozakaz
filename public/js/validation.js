const Rules = {
  login: v => /^[A-Za-z0-9]{6,}$/.test(v),
  password: v => v && v.length >= 8,
  fullName: v => /^[А-Яа-яЁё\s]+$/.test(v) && v.trim().length > 0,
  phone: v => /^8\(\d{3}\)\d{3}-\d{2}-\d{2}$/.test(v),
  email: v => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)
};
const Messages = {
  login: 'Логин: латиница/цифры, ≥ 6 символов',
  password: 'Пароль: минимум 8 символов',
  fullName: 'ФИО: только кириллица и пробелы',
  phone: 'Телефон: 8(XXX)XXX-XX-XX',
  email: 'Некорректный email'
};
function validateField(name, value, fieldEl) {
  const ok = Rules[name](value);
  const errEl = fieldEl.querySelector('.error');
  if (ok) { fieldEl.classList.remove('invalid'); errEl.textContent = ''; }
  else    { fieldEl.classList.add('invalid');    errEl.textContent = Messages[name]; }
  return ok;
}
function showToast(msg, type = '') {
  let t = document.querySelector('.toast');
  if (!t) { t = document.createElement('div'); t.className = 'toast'; document.body.appendChild(t); }
  t.textContent = msg;
  t.className = `toast ${type} show`;
  clearTimeout(t._t);
  t._t = setTimeout(() => t.classList.remove('show'), 3000);
}