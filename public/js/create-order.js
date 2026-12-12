const form = document.getElementById('orderForm');
const carSelect = form.querySelector('[name="carId"]');

(async () => {
    try {
        const { user } = await API.me();
        if (!user) location.href = 'login.html';
        const cars = await API.cars();
        carSelect.innerHTML = '<option value="">-выберите -</option>' + cars.map(c => `<option value="${c.id}">${c.name} (${c.class}, ${c.body_type})</option>`).join('');
    } catch { location.href = 'login.html'; }
})();

form.addEventListener('submit', async e =>
{ e.preventDefault();
    const data = Object.fromEntries(new FormData(form));
    const required = ['carId', 'startDate', 'deliveryMethod', 'paymentMethod'];
    let ok = true;
    required.forEach(n => {
        const el = form.querySelector(`[name="${n}"]`);
        const fEl = el.closest('.field');
        const errEl = fEl.querySelector('.error');
        if (!data[n])
        { fEl.classList.add('invalid');
            errEl.textContent = 'Обязательное поле'; 
            ok = false; }
            else { fEl.classList.remove('invalid');
                errEl.textContent = ''; }
    });
    if (!ok) return;

    const btn = form.querySelector('button');
    btn.disabled = true;
    btn.innerHTML = '<span class="spinner"></span>Отправка...';
    try {
        await API.createOrder({
            carId: +data.carId,
            startDate: data.startDate,
            deliveryMethod: data.deliveryMethod,
            paymentMethod: data.paymentMethod
        });
        showToast('Заявка отправлена администратору!', 'success');
        setTimeout(() => location.href = 'orders.html', 900);
    } catch (err){
        showToast(err.error || 'Ошибка', 'error');
    } finally {
        btn.disabled = false;
        btn.textContent = 'Отправить';
    }
});