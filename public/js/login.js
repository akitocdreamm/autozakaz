
const form = document.getElementById('loginForm');
const loginInput = form.querySelector('[name="login"]');
const passInput = form.querySelector('[name="password"]');

[['login', loginInput], ['password', passInput]].forEach(([n, el]) => {
  el.addEventListener('blur', () => validateField(n, el.value, el.closest('.field')));
});

form.addEventListener('submit', async e => {
  e.preventDefault();
  let ok = true;
  [['login', loginInput], ['password', passInput]].forEach(([n, el]) => {
    if (!validateField(n, el.value, el.closest('.field'))) ok = false;
  });
  if (!ok) return;

  const btn = form.querySelector('button');
  btn.disabled = true;
  btn.innerHTML = '<span class="spinner"></span>Вход…';
  try {
    const res = await API.login({ login: loginInput.value.trim(), password: passInput.value });
    showToast(`Добро пожаловать, ${res.user.fullName}!`, 'success');
    setTimeout(() => location.href = res.user.role === 'admin' ? 'admin.html' : 'orders.html', 700);
  } catch (err) {
    showToast(err.error || 'Ошибка', 'error');
  } finally {
    btn.disabled = false;
    btn.textContent = 'Войти';
  }
});