let currentUser = null;
let currentOrderId = null;
let currentRating = 0;

async function init() {
    try {
        const { user } = await API.me();
        if (!user) return location.href = 'login.html';
        currentUser = user;
        if (user.role === 'admin') return location.href = 'admin.html';
        loadOrders();
    } catch { location.href = 'login.html'; }
}

async function loadOrders() {
    const list = document.getElementById('ordersList');
    list.innerHTML = '<div class="card">Загрузка...</div>';
    try {
        const orders = await API.orders();
        if (!orders.length) {
            list.innerHTML = `<div class="card" style="text-align:center;color:#6b7280">У вас пока нет заявок.<br><br>
            <button class="btn" onclick="location.href='create-order.html'">Создать заявку</button>
            </div>`;
            return;
        }
        list.innerHTML = orders.map((o, i) => `
        <div class="order-card" style="animation-delay:${i * 0.05}s">
        <h3>${o.car_name}</h3>
        <div class ="meta">Класс: ${o.car_class} · Кузов: ${o.body_type}<br>
        Начало аренды: ${o.start_date}
        <br>
        Получение: ${o.delivery_method} · Оплата: ${o.payment_method}
        </div>
        <span class="badge ${o.status === 'Новая' ? 'new' : o.status === 'Машина назначена' ? 'assigned' : 'done'}"> ${o.status}
        </span> ${o.status === 'Завершено' && !o.rewiew_id ? `
            <button class="review-btn" data-id="${o.id}">Оставить отзыв</button>` : ''}
            ${o.review_id ? `
                <div class="meta" style="margin-top:8px;color:#16a34a">⭐Ваша оценка: ${o.rating}/5</div>` : ''}
                </div>
        `).join('');

        list.querySelectorAll('.review-btn').forEach(b => b.addEventListener('click', () =>
        openReview(+b.dataset.id)));
    } catch (e) {
        list.innerHTML = '<div class="card">Ошибка загрузки</div>';
    }
}

function openReview(orderId) {
    currentOrderId = orderId;
    currentRating = 0;
    document.querySelectorAll('#stars span').forEach(s =>
        s.classList.remove('active'));

        document.getElementById('reviewText').value = '';

        document.getElementById('reviewDialog').showModal();
}

document.getElementById('stars').addEventListener('click', e => {
    if (e.target.dataset.v) {
        currentRating = +e.target.dataset.v;
        document.querySelectorAll('#stars span').forEach(s =>
            s.classList.toggle('active',+s.dataset.v <= currentRating));
    }
});

document.getElementById('sendReview').addEventListener('click', async () => {
    const text = document.getElementById('reviewText').value.trim();
    if (!currentRating || !text) return showToast('Поставьте оценку и напишите отзыв', 'error');
    try {
        await API.review({ orderId: currentOrderId, rating: currentRating, text });

        document.getElementById('reviewDialog').closest();
        showToast('Спасибо за отзыв!', 'success');
        loadOrders();
    } catch (e) { showToast(e.error || 'Ошибка', 'error'); }
});

document.getElementById('closeDialog').addEventListener('click', () => 
document.getElementById('reviewDialog').close());
document.getElementById('logoutBtn').addEventListener('click', async () => {
    await API.logout();
    location.href = 'login.html';
});

init();