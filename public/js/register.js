const form = document.getElementById('regForm');
const fields = ['login','password','fullName','phone','email'];

fields.forEach(n => {
  const el = form.querySelector(`[name="${n}"]`);
  const fieldEl = el.closest('.field');
  el.addEventListener('blur', () => validateField(n, el.value, fieldEl));
  el.addEventListener('input', () => {
    if (fieldEl.classList.contains('invalid')) validateField(n, el.value, fieldEl);
  });
});

form.addEventListener('submit', async e => {
  e.preventDefault();
  const data = {};
  let ok = true;
  fields.forEach(n => {
    const el = form.querySelector(`[name="${n}"]`);
    data[n] = el.value.trim();
    if (!validateField(n, data[n], el.closest('.field'))) ok = false;
  });
  if (!ok) return;

  const btn = form.querySelector('button');
  btn.disabled = true;
  btn.innerHTML = '<span class="spinner"></span>Создание…';

  try {
    await API.register(data);
    showToast('Пользователь создан!', 'success');
    setTimeout(() => location.href = 'login.html', 900);
  } catch (err) {
    if (err.errors) {
      for (const [k, msg] of Object.entries(err.errors)) {
        const f = form.querySelector(`[name="${k}"]`)?.closest('.field');
        if (f) { f.classList.add('invalid'); f.querySelector('.error').textContent = msg; }
      }
    } else {
      showToast(err.error || 'Ошибка', 'error');
    }
  } finally {
    btn.disabled = false;
    btn.textContent = 'Создать пользователя';
  }
});