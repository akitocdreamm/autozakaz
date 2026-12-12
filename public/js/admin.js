async function init() {
    try {
        const { user } = await API.me();
        if (!user || user.role !== 'admin')
            return location.href = 'login.html';
        await loadOrders();
    } catch { location.href = 'login.html'; }
}

async function loadOrders() {
    const filters = {
        status: document.getElementById('fStatus').value, carClass:
        document.getElementById('fClass').value, date:
        document.getElementById('fDate').value
    };
    const container = document.getElementById('adminOrders');
    container.innerHTML = '<div class="card">Загрузка...</div>';
    try {
        const orders = await API.adminOrders(filters);
        if (!orders.length) {
            container.innerHTML = '<div class="card" style="text-aligh:center;color:#6b7280">Заявок нет</div>';
            return;
        } container.innerHTML = orders.map((o, i) =>
        `<div class="order-card" style="animation-delay:${i * 0.04}s">
        <h3>${o.car_name}</h3>
        <div class="meta">
        Клиент: <b>${o.full_name}</b><br>
        Тел: ${o.phone} · ${o.email}<br> ${o.car_class} · {o.body_type} <br>
        Начало: ${o.start_date}<br> ${o.delivery_method} · ${o.payment_method}
        </div>
        <span class="badge ${status === 'Новая' ? 'new' : o.status === 'Машина назначена' ? 'assigned' : 'done'}">
        ${o.status}
        </span>
        <div style="margin-top:10px">
        <select data-id="${o.id}" class="statusSelect" style="width:100%;padding:10px;border-radius:10px;border:2px solid #e5e7eb;font-size:14px">
        ${['Новая', 'Машина назначена', 'Завершено']
            .map(s => `option ${s === o.status ? 'selected' : ''}</option>`).join('')}
            </select>
            </div>
            </div>
        `).join('');

        container.querySelectorAll('.statusSelect').forEach(sel => {
            sel.addEventListener('change', async () => {
                try {
                    await API.updateStatus(+sel.dataset.id,sel.value);
                    showToast('Статус обновлен', 'success');

                    sel.closest('.order-card').animate(
                        [{borderColor: '#16a34a' }, 
                            { borderColor: '#2563eb' }],
                            { duration: 700 });
                            loadOrders();
                } catch (e) { showToast(e.error || 'Ошибка', 'error'); }
            });
        });
    } catch (e) {
        container.innerHTML = '<div class="card">Ошибка загрузки</div>';
    }
}

['fStatus', 'fClass', 'fDate'].forEach(id =>

    document.getElementById(id).addEventListener('change', loadOrders));

    document.getElementById('logoutBtn').addEventListener('click', async () => {
        await API.logout();
        location.href = 'login.html';
    });

    init();