/**
 * admin.js — Admin dashboard controller
 * Manages hospital CRUD operations via the authenticated API.
 */

const API = '/api';
let authToken = null;
let editingId = null;
let allHospitals = [];

// ── Boot ──────────────────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  authToken = localStorage.getItem('hl_admin_token');
  if (authToken) {
    const user = localStorage.getItem('hl_admin_user');
    showDashboard(user);
  }
});

// ── Auth ──────────────────────────────────────────────────────────────────
async function handleLogin(e) {
  e.preventDefault();
  const username = document.getElementById('username').value.trim();
  const password = document.getElementById('password').value;
  const errEl    = document.getElementById('login-error');
  const btn      = document.getElementById('login-btn');

  errEl.classList.add('hidden');
  btn.disabled = true;
  btn.textContent = 'Signing in…';

  try {
    const res = await apiFetch('/auth/login', 'POST', { username, password }, false);
    if (!res.ok) {
      const d = await res.json();
      errEl.textContent = d.error || 'Login failed.';
      errEl.classList.remove('hidden');
      return;
    }
    const data = await res.json();
    authToken = data.token;
    localStorage.setItem('hl_admin_token', authToken);
    localStorage.setItem('hl_admin_user', data.username);
    showDashboard(data.username);
  } catch {
    errEl.textContent = 'Network error. Please try again.';
    errEl.classList.remove('hidden');
  } finally {
    btn.disabled = false;
    btn.textContent = 'Sign In';
  }
}

function logout() {
  authToken = null;
  localStorage.removeItem('hl_admin_token');
  localStorage.removeItem('hl_admin_user');
  document.getElementById('dashboard').classList.add('hidden');
  document.getElementById('login-screen').classList.remove('hidden');
}

function showDashboard(username) {
  document.getElementById('login-screen').classList.add('hidden');
  document.getElementById('dashboard').classList.remove('hidden');
  document.getElementById('admin-name').textContent = username || 'Admin';
  loadHospitals();
}

// ── Hospital table ────────────────────────────────────────────────────────
async function loadHospitals() {
  try {
    const res = await apiFetch('/hospitals', 'GET');
    if (res.status === 401 || res.status === 403) { logout(); return; }
    const data = await res.json();
    allHospitals = data;
    renderTable(data);
    updateStats(data);
  } catch {
    showToast('Failed to load hospital data.', 'error');
  }
}

function updateStats(data) {
  const active   = data.filter(h => h.is_active).length;
  const inactive = data.length - active;
  const teaching = data.filter(h => h.hospital_type === 'teaching').length;
  document.getElementById('stat-total').textContent    = data.length;
  document.getElementById('stat-active').textContent   = active;
  document.getElementById('stat-inactive').textContent = inactive;
  document.getElementById('stat-teaching').textContent = teaching;
}

function renderTable(data) {
  const tbody = document.getElementById('hospitals-tbody');
  const empty = document.getElementById('table-empty');

  tbody.innerHTML = '';

  if (!data.length) {
    empty.classList.remove('hidden');
    return;
  }
  empty.classList.add('hidden');

  data.forEach((h, i) => {
    const tr = document.createElement('tr');
    const updated = h.updated_at
      ? new Date(h.updated_at).toLocaleDateString('en-GB')
      : '—';

    const deactivateBtn = h.is_active
      ? `<button class="btn-danger" onclick="deactivateHospital(${h.hospital_id})">Deactivate</button>`
      : `<button class="btn-restore" onclick="reactivateHospital(${h.hospital_id})">Reactivate</button>`;

    // Extract city from address (last meaningful part)
    const addrParts = (h.address || '').split(',');
    const city = addrParts.length > 1 ? addrParts[addrParts.length - 2].trim() : addrParts[0].trim();

    tr.innerHTML = `
      <td>${i + 1}</td>
      <td style="max-width:260px;font-weight:600;">${escHtml(h.name)}</td>
      <td><span class="type-pill">${escHtml(h.hospital_type)}</span></td>
      <td>${escHtml(city)}</td>
      <td>${escHtml(h.phone)}</td>
      <td><span class="status-pill ${h.is_active ? 'status-active' : 'status-inactive'}">
            ${h.is_active ? 'Active' : 'Inactive'}
          </span></td>
      <td style="white-space:nowrap;">${updated}</td>
      <td>
        <div class="action-btns">
          <button class="btn-edit" onclick='openEditModal(${JSON.stringify(h)})'>Edit</button>
          ${deactivateBtn}
        </div>
      </td>
    `;
    tbody.appendChild(tr);
  });
}

// ── Modal ─────────────────────────────────────────────────────────────────
function openAddModal() {
  editingId = null;
  document.getElementById('modal-title').textContent = 'Add Hospital';
  document.getElementById('hospital-form').reset();
  document.getElementById('f-active').checked = true;
  document.getElementById('form-id').value = '';
  document.getElementById('form-error').classList.add('hidden');
  document.getElementById('f-active-row').classList.add('hidden');
  document.getElementById('form-submit-btn').textContent = 'Add Hospital';
  document.getElementById('hospital-modal').classList.remove('hidden');
}

function openEditModal(hospital) {
  editingId = hospital.hospital_id;
  document.getElementById('modal-title').textContent = 'Edit Hospital';
  document.getElementById('form-id').value = hospital.hospital_id;
  document.getElementById('f-name').value        = hospital.name || '';
  document.getElementById('f-address').value     = hospital.address || '';
  document.getElementById('f-lat').value         = hospital.latitude || '';
  document.getElementById('f-lon').value         = hospital.longitude || '';
  document.getElementById('f-phone').value       = hospital.phone || '';
  document.getElementById('f-email').value       = hospital.email || '';
  document.getElementById('f-type').value        = hospital.hospital_type || '';
  document.getElementById('f-hours').value       = hospital.operating_hours || '';
  document.getElementById('f-24hrs').checked     = !!hospital.is_24hrs;
  document.getElementById('f-active').checked    = !!hospital.is_active;
  document.getElementById('f-specialties').value = hospital.specialties_str || '';
  document.getElementById('f-active-row').classList.remove('hidden');
  document.getElementById('form-submit-btn').textContent = 'Save Changes';
  document.getElementById('form-error').classList.add('hidden');
  document.getElementById('hospital-modal').classList.remove('hidden');
}

function closeModal() {
  document.getElementById('hospital-modal').classList.add('hidden');
  editingId = null;
}

function closeModalOnBackdrop(e) {
  if (e.target === document.getElementById('hospital-modal')) closeModal();
}

async function submitHospitalForm(e) {
  e.preventDefault();
  const errEl = document.getElementById('form-error');
  const btn   = document.getElementById('form-submit-btn');
  errEl.classList.add('hidden');

  const specialtyRaw = document.getElementById('f-specialties').value;
  const specialties  = specialtyRaw.split(',').map(s => s.trim()).filter(Boolean);

  const payload = {
    name:            document.getElementById('f-name').value.trim(),
    address:         document.getElementById('f-address').value.trim(),
    latitude:        parseFloat(document.getElementById('f-lat').value),
    longitude:       parseFloat(document.getElementById('f-lon').value),
    phone:           document.getElementById('f-phone').value.trim(),
    email:           document.getElementById('f-email').value.trim() || null,
    hospital_type:   document.getElementById('f-type').value,
    operating_hours: document.getElementById('f-hours').value.trim() || null,
    is_24hrs:        document.getElementById('f-24hrs').checked,
    is_active:       document.getElementById('f-active').checked,
    specialties
  };

  btn.disabled = true;
  btn.textContent = 'Saving…';

  try {
    const method = editingId ? 'PUT' : 'POST';
    const url    = editingId ? `/hospitals/${editingId}` : '/hospitals';
    const res    = await apiFetch(url, method, payload);

    if (!res.ok) {
      const d = await res.json();
      errEl.textContent = d.error || 'Save failed.';
      errEl.classList.remove('hidden');
      return;
    }

    closeModal();
    showToast(editingId ? 'Hospital updated.' : 'Hospital added.', 'success');
    await loadHospitals();
  } catch {
    errEl.textContent = 'Network error. Please try again.';
    errEl.classList.remove('hidden');
  } finally {
    btn.disabled = false;
    btn.textContent = editingId ? 'Save Changes' : 'Add Hospital';
  }
}

async function deactivateHospital(id) {
  if (!confirm('Deactivate this hospital? It will no longer appear in public searches.')) return;
  try {
    const res = await apiFetch(`/hospitals/${id}`, 'DELETE');
    if (!res.ok) { showToast('Deactivation failed.', 'error'); return; }
    showToast('Hospital deactivated.', 'success');
    await loadHospitals();
  } catch {
    showToast('Network error.', 'error');
  }
}

async function reactivateHospital(id) {
  // Find the hospital and re-PUT with is_active = true
  const h = allHospitals.find(x => x.hospital_id === id);
  if (!h) return;
  try {
    const res = await apiFetch(`/hospitals/${id}`, 'PUT', { ...h, is_active: true });
    if (!res.ok) { showToast('Reactivation failed.', 'error'); return; }
    showToast('Hospital reactivated.', 'success');
    await loadHospitals();
  } catch {
    showToast('Network error.', 'error');
  }
}

// ── API helper ────────────────────────────────────────────────────────────
async function apiFetch(path, method = 'GET', body = null, withAuth = true) {
  const headers = { 'Content-Type': 'application/json' };
  if (withAuth && authToken) headers['Authorization'] = `Bearer ${authToken}`;
  const opts = { method, headers };
  if (body) opts.body = JSON.stringify(body);
  return fetch(`${API}${path}`, opts);
}

// ── Toast ─────────────────────────────────────────────────────────────────
let toastTimer = null;
function showToast(msg, type = '') {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.className = `toast${type ? ' ' + type : ''}`;
  el.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.add('hidden'), 3500);
}

function escHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
