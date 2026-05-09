const state = {
  pets: [],
  appointments: [],
  transactions: [],
  medicalRecords: [],
  science: []
};

const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => [...document.querySelectorAll(selector)];
const today = () => new Date().toISOString().slice(0, 10);
const currency = (value) => `¥${Number(value || 0).toFixed(2)}`;

async function api(path, options = {}) {
  const response = await fetch(path, {
    headers: { 'Content-Type': 'application/json' },
    ...options
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.message || '操作失败');
  return data;
}

function showToast(message) {
  const toast = $('#toast');
  toast.textContent = message;
  toast.classList.add('show');
  window.clearTimeout(showToast.timer);
  showToast.timer = window.setTimeout(() => toast.classList.remove('show'), 2200);
}

function formData(form) {
  return Object.fromEntries(new FormData(form).entries());
}

function resetForm(form) {
  form.reset();
  $$('input[type="date"]').forEach((input) => {
    if (!input.value) input.value = today();
  });
}

function card(html) {
  return `<article class="record-card">${html}</article>`;
}

function renderDashboard(dashboard) {
  $('#dashboard').innerHTML = [
    ['宠物档案', dashboard.stats.pets, '只宠物有记录'],
    ['会员数量', dashboard.stats.members, '有余额的会员'],
    ['今日预约', dashboard.stats.appointmentsToday, '单洗护安排'],
    ['今日收入', currency(dashboard.stats.incomeToday), '充值与收入合计']
  ]
    .map(([label, value, tip]) => `<article class="stat-card"><p class="eyebrow">${label}</p><strong>${value}</strong><p class="meta">${tip}</p></article>`)
    .join('');
}

function renderPetOptions() {
  const options = state.pets.map((pet) => `<option value="${pet.id}">${pet.name}｜${pet.ownerName}｜余额 ${currency(pet.balance)}</option>`).join('');
  $$('[data-pet-select]').forEach((select) => {
    select.innerHTML = options || '<option value="">请先新增宠物档案</option>';
  });
}

function renderPets() {
  $('#petList').innerHTML = state.pets
    .map((pet) => card(`
      <div class="record-top"><span class="record-title">${pet.name} · ${pet.species || '宠物'}</span><span class="badge">余额 ${currency(pet.balance)}</span></div>
      <p class="meta">主人：${pet.ownerName}｜电话：${pet.ownerPhone}</p>
      <p class="meta">品种：${pet.breed || '未填写'}｜生日：${pet.birthday || '未填写'}｜${pet.gender || '未填写'}</p>
      <p>${pet.notes || '暂无特殊注意事项。'}</p>
    `))
    .join('');
}

function renderAppointments() {
  $('#appointmentList').innerHTML = state.appointments
    .map((item) => card(`
      <div class="record-top"><span class="record-title">${item.date} ${item.time}｜${item.petName}</span><span class="badge">${item.status}</span></div>
      <p class="meta">${item.service}｜主人：${item.ownerName} ${item.ownerPhone}</p>
      <p>${item.notes || '无备注'}</p>
      <div class="status-row">
        ${['已预约', '已到店', '已完成', '已取消'].map((status) => `<button data-status="${status}" data-id="${item.id}">${status}</button>`).join('')}
      </div>
    `))
    .join('');
}

function renderTransactions() {
  $('#transactionList').innerHTML = state.transactions
    .map((item) => card(`
      <div class="record-top"><span class="record-title">${item.petName}｜${item.type}</span><span class="badge">${currency(item.amount)}</span></div>
      <p class="meta">${item.date}｜${item.paymentMethod}｜余额 ${currency(item.balanceAfter)}</p>
      <p>${item.description || '无说明'}</p>
    `))
    .join('');
}

function renderMedical() {
  $('#medicalList').innerHTML = state.medicalRecords
    .map((item) => card(`
      <div class="record-top"><span class="record-title">${item.petName}｜${item.category}</span><span class="badge">${item.recordDate}</span></div>
      <p><strong>观察：</strong>${item.symptom}</p>
      <p class="meta"><strong>处理/建议：</strong>${item.treatment || '未填写'}${item.nextReminder ? `｜下次提醒：${item.nextReminder}` : ''}</p>
    `))
    .join('');
}

function renderScience() {
  $('#scienceList').innerHTML = state.science
    .map((item) => card(`
      <div class="record-top"><span class="record-title">${item.title}</span><span class="badge">${item.topic}</span></div>
      <p>${item.body}</p>
      <p class="meta">${item.channelTip}</p>
    `))
    .join('');
}

async function refresh() {
  const [dashboard, pets, appointments, transactions, medicalRecords, science] = await Promise.all([
    api('/api/dashboard'),
    api('/api/pets'),
    api('/api/appointments'),
    api('/api/transactions'),
    api('/api/medical-records'),
    api('/api/science')
  ]);
  Object.assign(state, { pets, appointments, transactions, medicalRecords, science });
  renderDashboard(dashboard);
  renderPetOptions();
  renderPets();
  renderAppointments();
  renderTransactions();
  renderMedical();
  renderScience();
}

function bindForms() {
  $('[data-form="pet"]').addEventListener('submit', async (event) => {
    event.preventDefault();
    await api('/api/pets', { method: 'POST', body: JSON.stringify(formData(event.currentTarget)) });
    resetForm(event.currentTarget);
    showToast('宠物档案已保存');
    await refresh();
  });

  $('[data-form="appointment"]').addEventListener('submit', async (event) => {
    event.preventDefault();
    await api('/api/appointments', { method: 'POST', body: JSON.stringify(formData(event.currentTarget)) });
    resetForm(event.currentTarget);
    showToast('预约已保存');
    await refresh();
  });

  $('[data-form="transaction"]').addEventListener('submit', async (event) => {
    event.preventDefault();
    await api('/api/transactions', { method: 'POST', body: JSON.stringify(formData(event.currentTarget)) });
    resetForm(event.currentTarget);
    showToast('流水已记录，余额已更新');
    await refresh();
  });

  $('[data-form="medical"]').addEventListener('submit', async (event) => {
    event.preventDefault();
    await api('/api/medical-records', { method: 'POST', body: JSON.stringify(formData(event.currentTarget)) });
    resetForm(event.currentTarget);
    showToast('健康记录已保存');
    await refresh();
  });

  $('[data-form="science"]').addEventListener('submit', async (event) => {
    event.preventDefault();
    await api('/api/science/generate', { method: 'POST', body: JSON.stringify(formData(event.currentTarget)) });
    resetForm(event.currentTarget);
    showToast('今日科普已生成');
    await refresh();
  });

  $('#appointmentList').addEventListener('click', async (event) => {
    if (!event.target.matches('[data-status]')) return;
    await api(`/api/appointments/${event.target.dataset.id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status: event.target.dataset.status })
    });
    showToast('预约状态已更新');
    await refresh();
  });
}

function initDates() {
  $$('input[type="date"]').forEach((input) => {
    if (!input.value) input.value = today();
  });
}

bindForms();
initDates();
refresh().catch((error) => showToast(error.message));
