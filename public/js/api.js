const API = {
  async request(url, opts = {}) {
    const res = await fetch(url, {
      headers: { 'Content-Type': 'application/json' },
      credentials: 'same-origin',
      ...opts
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw data;
    return data;
  },
  register: body => API.request('/api/register', { method: 'POST', body: JSON.stringify(body) }),
  login:    body => API.request('/api/login',    { method: 'POST', body: JSON.stringify(body) }),
  logout:   ()   => API.request('/api/logout',   { method: 'POST' }),
  me:       ()   => API.request('/api/me'),
  cars:     ()   => API.request('/api/cars'),
  orders:   ()   => API.request('/api/orders'),
  createOrder: body => API.request('/api/orders', { method: 'POST', body: JSON.stringify(body) }),
  review:   body => API.request('/api/reviews', { method: 'POST', body: JSON.stringify(body) }),
  adminOrders: q => API.request('/api/admin/orders?' + new URLSearchParams(q)),
  updateStatus: (id, status) =>
    API.request(`/api/admin/orders/${id}`, { method: 'PATCH', body: JSON.stringify({ status }) })
};