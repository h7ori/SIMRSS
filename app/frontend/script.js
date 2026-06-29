/* ============================================================
   SIMRS — Frontend JavaScript
   API-driven CRUD with mock-data fallback for offline demo
   ============================================================ */

const API_BASE = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1'
  ? 'http://localhost:3000/api'
  : '/api';

/* ─── State ────────────────────────────────────────────── */
let allPatients     = [];
let allAppointments = [];
let allDoctors      = [];

/* ============================================================
   MOCK DATA — fallback when backend is unavailable
   ============================================================ */
const MOCK_DOCTORS = [
  { id:1, name:'dr. Andi Pratama, Sp.PD',    specialization:'Penyakit Dalam',          phone:'081234567801', schedule:'Senin-Jumat, 08:00-14:00' },
  { id:2, name:'dr. Siti Rahayu, Sp.JP',     specialization:'Jantung & Pembuluh Darah',phone:'081234567802', schedule:'Senin, Rabu, Jumat' },
  { id:3, name:'dr. Budi Santoso, Sp.OG',    specialization:'Obstetri & Ginekologi',   phone:'081234567803', schedule:'Selasa-Sabtu' },
  { id:4, name:'dr. Dewi Lestari, Sp.A',     specialization:'Anak',                    phone:'081234567804', schedule:'Senin-Jumat' },
  { id:5, name:'dr. Rizky Firmansyah, Sp.B', specialization:'Bedah Umum',              phone:'081234567805', schedule:'Senin, Selasa, Kamis' },
  { id:6, name:'dr. Maya Indah, Sp.N',       specialization:'Neurologi',               phone:'081234567806', schedule:'Rabu-Sabtu' },
];

const MOCK_PATIENTS = [
  { id:1,  name:'Ahmad Fauzi',      age:34, gender:'Laki-laki', phone:'081111111101', blood_type:'A+',  diagnosis:'Hipertensi Grade II',          doctor_id:1, status:'Rawat Jalan', created_at:new Date().toISOString() },
  { id:2,  name:'Sari Dewi',        age:27, gender:'Perempuan', phone:'081111111102', blood_type:'B+',  diagnosis:'Kehamilan Trimester III',       doctor_id:3, status:'Rawat Inap',  created_at:new Date().toISOString() },
  { id:3,  name:'Budi Hartono',     age:52, gender:'Laki-laki', phone:'081111111103', blood_type:'O+',  diagnosis:'Penyakit Jantung Koroner',     doctor_id:2, status:'Rawat Inap',  created_at:new Date().toISOString() },
  { id:4,  name:'Rina Kusuma',      age:19, gender:'Perempuan', phone:'081111111104', blood_type:'AB-', diagnosis:'Demam Berdarah Dengue',         doctor_id:4, status:'Rawat Jalan', created_at:new Date().toISOString() },
  { id:5,  name:'Denny Wijaya',     age:45, gender:'Laki-laki', phone:'081111111105', blood_type:'A-',  diagnosis:'Appendisitis Akut',             doctor_id:5, status:'Selesai',     created_at:new Date().toISOString() },
  { id:6,  name:'Lestari Purnama',  age:61, gender:'Perempuan', phone:'081111111106', blood_type:'B-',  diagnosis:'Stroke Iskemik',               doctor_id:6, status:'Rawat Inap',  created_at:new Date().toISOString() },
  { id:7,  name:'Farhan Aditya',    age:8,  gender:'Laki-laki', phone:'081111111107', blood_type:'O-',  diagnosis:'ISPA',                          doctor_id:4, status:'Rawat Jalan', created_at:new Date().toISOString() },
  { id:8,  name:'Nur Hasanah',      age:38, gender:'Perempuan', phone:'081111111108', blood_type:'A+',  diagnosis:'Diabetes Melitus Tipe 2',      doctor_id:1, status:'Rawat Jalan', created_at:new Date().toISOString() },
  { id:9,  name:'Teguh Prabowo',    age:29, gender:'Laki-laki', phone:'081111111109', blood_type:'B+',  diagnosis:'Gastritis Kronik',              doctor_id:1, status:'Selesai',     created_at:new Date().toISOString() },
  { id:10, name:'Wulandari Sari',   age:43, gender:'Perempuan', phone:'081111111110', blood_type:'O+',  diagnosis:'Migren Kronis',                doctor_id:6, status:'Darurat',     created_at:new Date().toISOString() },
];

const MOCK_APPOINTMENTS = [
  { id:1, patient_id:1, doctor_id:1, patient_name:'Ahmad Fauzi',     doctor_name:'dr. Andi Pratama, Sp.PD',    specialization:'Penyakit Dalam',   appointment_date:new Date(Date.now()+86400000).toISOString(),   complaint:'Kontrol tekanan darah',      status:'Terjadwal' },
  { id:2, patient_id:2, doctor_id:3, patient_name:'Sari Dewi',       doctor_name:'dr. Budi Santoso, Sp.OG',   specialization:'Obstetri',          appointment_date:new Date().toISOString(),                       complaint:'Pemeriksaan kehamilan',      status:'Terjadwal' },
  { id:3, patient_id:3, doctor_id:2, patient_name:'Budi Hartono',    doctor_name:'dr. Siti Rahayu, Sp.JP',    specialization:'Jantung',           appointment_date:new Date(Date.now()+172800000).toISOString(),  complaint:'Nyeri dada dan sesak',       status:'Terjadwal' },
  { id:4, patient_id:4, doctor_id:4, patient_name:'Rina Kusuma',     doctor_name:'dr. Dewi Lestari, Sp.A',    specialization:'Anak',              appointment_date:new Date().toISOString(),                       complaint:'Demam tinggi',               status:'Terjadwal' },
  { id:5, patient_id:5, doctor_id:5, patient_name:'Denny Wijaya',    doctor_name:'dr. Rizky Firmansyah, Sp.B',specialization:'Bedah Umum',        appointment_date:new Date(Date.now()-259200000).toISOString(),  complaint:'Nyeri perut kanan bawah',    status:'Selesai'   },
  { id:6, patient_id:8, doctor_id:1, patient_name:'Nur Hasanah',     doctor_name:'dr. Andi Pratama, Sp.PD',   specialization:'Penyakit Dalam',   appointment_date:new Date(Date.now()+86400000).toISOString(),   complaint:'Cek gula darah',             status:'Terjadwal' },
];

/* ─── API Helper ────────────────────────────────────────── */
let useMock = false;

async function apiFetch(path, opts = {}) {
  const res = await fetch(API_BASE + path, {
    headers: { 'Content-Type': 'application/json' },
    ...opts,
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

/* ─── Page Navigation ───────────────────────────────────── */
const PAGE_TITLES = {
  dashboard:    ['Dashboard', 'Ringkasan sistem hari ini'],
  patients:     ['Data Pasien', 'Kelola data pasien rumah sakit'],
  appointments: ['Jadwal Temu', 'Kelola jadwal kunjungan dokter'],
  doctors:      ['Data Dokter', 'Daftar dokter yang bertugas'],
};

function showPage(name) {
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
  document.getElementById('page-' + name).classList.add('active');
  document.getElementById('nav-' + name).classList.add('active');
  const [title, crumb] = PAGE_TITLES[name];
  document.getElementById('page-title').textContent     = title;
  document.getElementById('page-breadcrumb').textContent = crumb;
  if (window.innerWidth <= 900) document.getElementById('sidebar').classList.remove('open');
  return false;
}

function toggleSidebar() {
  document.getElementById('sidebar').classList.toggle('open');
}

/* ─── Toast Notifications ───────────────────────────────── */
function toast(msg, type = 'success') {
  const el = document.createElement('div');
  el.className = `toast toast-${type}`;
  const icons = { success:'✅', error:'❌', info:'ℹ️' };
  el.innerHTML = `<span>${icons[type]||'✅'}</span><span>${msg}</span>`;
  document.getElementById('toast-container').appendChild(el);
  setTimeout(() => {
    el.classList.add('hiding');
    el.addEventListener('animationend', () => el.remove());
  }, 3000);
}

/* ─── Modal helpers ─────────────────────────────────────── */
function openModal(id)  { document.getElementById(id).classList.add('open'); }
function closeModal(id) { document.getElementById(id).classList.remove('open'); }

/* ─── Health Check ──────────────────────────────────────── */
async function checkHealth() {
  const dot = document.getElementById('status-dot');
  const val = document.getElementById('status-value');
  try {
    const data = await apiFetch('/health');
    if (data.status === 'healthy') {
      dot.className = 'status-dot online';
      val.textContent = 'Online (AWS)';
      useMock = false;
    }
  } catch {
    dot.className = 'status-dot offline';
    val.textContent = 'Demo Mode';
    useMock = true;
  }
}

/* ─── Stats ─────────────────────────────────────────────── */
async function loadStats() {
  if (useMock) {
    const inpatient = MOCK_PATIENTS.filter(p => p.status === 'Rawat Inap').length;
    const today = new Date().toDateString();
    const todayAppts = MOCK_APPOINTMENTS.filter(a => new Date(a.appointment_date).toDateString() === today).length;
    document.getElementById('stat-patients').textContent  = MOCK_PATIENTS.length;
    document.getElementById('stat-today').textContent     = todayAppts;
    document.getElementById('stat-doctors').textContent   = MOCK_DOCTORS.length;
    document.getElementById('stat-inpatient').textContent = inpatient;
    return;
  }
  try {
    const d = await apiFetch('/stats');
    document.getElementById('stat-patients').textContent  = d.total_patients;
    document.getElementById('stat-today').textContent     = d.active_today;
    document.getElementById('stat-doctors').textContent   = d.total_doctors;
    document.getElementById('stat-inpatient').textContent = d.inpatient_count;
  } catch { toast('Gagal memuat statistik', 'error'); }
}

/* ─── Patients ──────────────────────────────────────────── */
async function loadPatients() {
  if (useMock) { allPatients = [...MOCK_PATIENTS]; }
  else {
    try { allPatients = await apiFetch('/patients'); }
    catch { allPatients = [...MOCK_PATIENTS]; useMock = true; }
  }
  renderPatients(allPatients);
  renderDashboardRecent();
}

function renderPatients(list) {
  const tbody = document.getElementById('patients-body');
  if (!list.length) { tbody.innerHTML = '<tr><td colspan="8" class="loading-row">Tidak ada data pasien.</td></tr>'; return; }
  const doctorMap = Object.fromEntries(allDoctors.map(d => [d.id, d.name]));
  tbody.innerHTML = list.map((p, i) => `
    <tr>
      <td><strong>${i + 1}</strong></td>
      <td><strong>${p.name}</strong><br/><small style="color:var(--text-muted)">${p.phone || '-'}</small></td>
      <td>${p.age} th / ${p.gender === 'Laki-laki' ? '♂' : '♀'}</td>
      <td><span class="badge badge-blue">${p.blood_type || '-'}</span></td>
      <td style="max-width:180px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;" title="${p.diagnosis || ''}">${p.diagnosis || '-'}</td>
      <td style="max-width:160px;font-size:12px">${doctorMap[p.doctor_id] || '-'}</td>
      <td>${statusBadge(p.status)}</td>
      <td>
        <div class="actions-cell">
          <button class="btn-icon btn-icon-edit" onclick="openPatientModal(${p.id})" title="Edit">✏️</button>
          <button class="btn-icon btn-icon-delete" onclick="confirmDelete('patient', ${p.id}, '${p.name}')" title="Hapus">🗑️</button>
        </div>
      </td>
    </tr>
  `).join('');
}

function renderDashboardRecent() {
  const recent = [...allPatients].slice(0, 6);
  document.getElementById('dashboard-recent-body').innerHTML = recent.map(p => `
    <tr>
      <td><strong>${p.name}</strong></td>
      <td style="max-width:200px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${p.diagnosis || '-'}</td>
      <td>${statusBadge(p.status)}</td>
      <td style="color:var(--text-muted);font-size:12px">${formatDate(p.created_at)}</td>
    </tr>
  `).join('');
}

function filterPatients() {
  const q = document.getElementById('patient-search').value.toLowerCase();
  renderPatients(allPatients.filter(p =>
    p.name.toLowerCase().includes(q) || (p.diagnosis||'').toLowerCase().includes(q)
  ));
}

/* Patient Modal */
function openPatientModal(id = null) {
  const form = document.getElementById('patient-form');
  form.reset();
  document.getElementById('patient-id').value = '';

  // Populate doctor dropdown
  const sel = document.getElementById('p-doctor');
  sel.innerHTML = '<option value="">Pilih dokter...</option>' +
    allDoctors.map(d => `<option value="${d.id}">${d.name}</option>`).join('');

  if (id) {
    const p = allPatients.find(x => x.id === id);
    if (!p) return;
    document.getElementById('patient-modal-title').textContent = 'Edit Data Pasien';
    document.getElementById('patient-submit-btn').textContent  = 'Perbarui Pasien';
    document.getElementById('patient-id').value    = p.id;
    document.getElementById('p-name').value        = p.name;
    document.getElementById('p-age').value         = p.age;
    document.getElementById('p-gender').value      = p.gender;
    document.getElementById('p-phone').value       = p.phone || '';
    document.getElementById('p-blood').value       = p.blood_type || '';
    document.getElementById('p-address').value     = p.address || '';
    document.getElementById('p-diagnosis').value   = p.diagnosis || '';
    document.getElementById('p-status').value      = p.status;
    document.getElementById('p-doctor').value      = p.doctor_id || '';
  } else {
    document.getElementById('patient-modal-title').textContent = 'Tambah Pasien Baru';
    document.getElementById('patient-submit-btn').textContent  = 'Simpan Pasien';
  }
  openModal('patient-modal');
}

async function submitPatient(e) {
  e.preventDefault();
  const id = document.getElementById('patient-id').value;
  const payload = {
    name:      document.getElementById('p-name').value,
    age:       parseInt(document.getElementById('p-age').value),
    gender:    document.getElementById('p-gender').value,
    phone:     document.getElementById('p-phone').value,
    blood_type:document.getElementById('p-blood').value,
    address:   document.getElementById('p-address').value,
    diagnosis: document.getElementById('p-diagnosis').value,
    doctor_id: parseInt(document.getElementById('p-doctor').value) || null,
    status:    document.getElementById('p-status').value,
  };

  try {
    if (useMock) {
      if (id) {
        const idx = allPatients.findIndex(p => p.id === parseInt(id));
        allPatients[idx] = { ...allPatients[idx], ...payload };
        toast(`Data ${payload.name} berhasil diperbarui!`, 'success');
      } else {
        const newId = Math.max(...allPatients.map(p => p.id), 0) + 1;
        allPatients.unshift({ id: newId, ...payload, created_at: new Date().toISOString() });
        toast(`Pasien ${payload.name} berhasil ditambahkan!`, 'success');
      }
    } else {
      if (id) {
        await apiFetch(`/patients/${id}`, { method:'PUT', body: JSON.stringify(payload) });
        toast(`Data ${payload.name} berhasil diperbarui!`, 'success');
      } else {
        await apiFetch('/patients', { method:'POST', body: JSON.stringify(payload) });
        toast(`Pasien ${payload.name} berhasil ditambahkan!`, 'success');
      }
      await loadPatients();
    }
    renderPatients(allPatients);
    renderDashboardRecent();
    loadStats();
    closeModal('patient-modal');
  } catch (err) { toast('Terjadi kesalahan: ' + err.message, 'error'); }
}

/* ─── Appointments ──────────────────────────────────────── */
async function loadAppointments() {
  if (useMock) { allAppointments = [...MOCK_APPOINTMENTS]; }
  else {
    try { allAppointments = await apiFetch('/appointments'); }
    catch { allAppointments = [...MOCK_APPOINTMENTS]; }
  }
  renderAppointments(allAppointments);
}

function renderAppointments(list) {
  const tbody = document.getElementById('appointments-body');
  if (!list.length) { tbody.innerHTML = '<tr><td colspan="8" class="loading-row">Tidak ada jadwal.</td></tr>'; return; }
  tbody.innerHTML = list.map((a, i) => `
    <tr>
      <td><strong>${i + 1}</strong></td>
      <td><strong>${a.patient_name}</strong></td>
      <td style="font-size:12px">${a.doctor_name}</td>
      <td><span class="badge badge-blue" style="font-size:11px">${a.specialization || '-'}</span></td>
      <td style="white-space:nowrap;font-size:12px">${formatDateTime(a.appointment_date)}</td>
      <td style="max-width:160px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:12px" title="${a.complaint||''}">${a.complaint || '-'}</td>
      <td>${apptBadge(a.status)}</td>
      <td>
        <div class="actions-cell">
          <button class="btn-icon btn-icon-edit" onclick="openApptModal(${a.id})" title="Edit">✏️</button>
          <button class="btn-icon btn-icon-delete" onclick="confirmDelete('appt', ${a.id}, 'jadwal ini')" title="Hapus">🗑️</button>
        </div>
      </td>
    </tr>
  `).join('');
}

function filterAppointments() {
  const q = document.getElementById('appt-search').value.toLowerCase();
  renderAppointments(allAppointments.filter(a =>
    a.patient_name.toLowerCase().includes(q) || a.doctor_name.toLowerCase().includes(q)
  ));
}

function openApptModal(id = null) {
  document.getElementById('appt-form').reset();
  document.getElementById('appt-id').value = '';

  const pSel = document.getElementById('a-patient');
  pSel.innerHTML = '<option value="">Pilih pasien...</option>' +
    allPatients.map(p => `<option value="${p.id}">${p.name}</option>`).join('');

  const dSel = document.getElementById('a-doctor');
  dSel.innerHTML = '<option value="">Pilih dokter...</option>' +
    allDoctors.map(d => `<option value="${d.id}">${d.name}</option>`).join('');

  if (id) {
    const a = allAppointments.find(x => x.id === id);
    if (!a) return;
    document.getElementById('appt-modal-title').textContent = 'Edit Jadwal Temu';
    document.getElementById('appt-id').value    = a.id;
    document.getElementById('a-patient').value  = a.patient_id;
    document.getElementById('a-doctor').value   = a.doctor_id;
    document.getElementById('a-date').value     = a.appointment_date.slice(0, 16);
    document.getElementById('a-complaint').value= a.complaint || '';
    document.getElementById('a-status').value   = a.status;
  } else {
    document.getElementById('appt-modal-title').textContent = 'Tambah Jadwal Temu';
  }
  openModal('appt-modal');
}

async function submitAppt(e) {
  e.preventDefault();
  const id = document.getElementById('appt-id').value;
  const patientId = parseInt(document.getElementById('a-patient').value);
  const doctorId  = parseInt(document.getElementById('a-doctor').value);
  const patient = allPatients.find(p => p.id === patientId);
  const doctor  = allDoctors.find(d => d.id === doctorId);
  const payload = { patient_id: patientId, doctor_id: doctorId,
    appointment_date: document.getElementById('a-date').value,
    complaint: document.getElementById('a-complaint').value,
    status: document.getElementById('a-status').value };

  try {
    if (useMock) {
      if (id) {
        const idx = allAppointments.findIndex(a => a.id === parseInt(id));
        allAppointments[idx] = { ...allAppointments[idx], ...payload,
          patient_name: patient?.name, doctor_name: doctor?.name, specialization: doctor?.specialization };
        toast('Jadwal berhasil diperbarui!', 'success');
      } else {
        const newId = Math.max(...allAppointments.map(a => a.id), 0) + 1;
        allAppointments.unshift({ id: newId, ...payload,
          patient_name: patient?.name, doctor_name: doctor?.name, specialization: doctor?.specialization });
        toast('Jadwal berhasil ditambahkan!', 'success');
      }
    } else {
      if (id) await apiFetch(`/appointments/${id}`, { method:'PUT', body: JSON.stringify(payload) });
      else    await apiFetch('/appointments', { method:'POST', body: JSON.stringify(payload) });
      await loadAppointments();
      toast('Jadwal berhasil disimpan!', 'success');
    }
    renderAppointments(allAppointments);
    closeModal('appt-modal');
  } catch (err) { toast('Terjadi kesalahan: ' + err.message, 'error'); }
}

/* ─── Doctors ───────────────────────────────────────────── */
async function loadDoctors() {
  if (useMock) { allDoctors = [...MOCK_DOCTORS]; }
  else {
    try { allDoctors = await apiFetch('/doctors'); }
    catch { allDoctors = [...MOCK_DOCTORS]; }
  }
  renderDoctors(allDoctors);
}

function renderDoctors(list) {
  const grid = document.getElementById('doctors-grid');
  if (!list.length) { grid.innerHTML = '<div class="loading-row">Tidak ada data dokter.</div>'; return; }
  grid.innerHTML = list.map(d => `
    <div class="doctor-card">
      <div class="doctor-avatar">${d.name.split(' ').slice(1,3).map(w=>w[0]).join('').slice(0,2).toUpperCase()}</div>
      <div class="doctor-name">${d.name}</div>
      <div class="doctor-spec">${d.specialization}</div>
      <div class="doctor-info">
        📞 ${d.phone || '-'}<br/>
        🕐 ${d.schedule || '-'}
      </div>
    </div>
  `).join('');
}

function filterDoctors() {
  const q = document.getElementById('doctor-search').value.toLowerCase();
  renderDoctors(allDoctors.filter(d =>
    d.name.toLowerCase().includes(q) || d.specialization.toLowerCase().includes(q)
  ));
}

/* ─── Delete Confirm ────────────────────────────────────── */
function confirmDelete(type, id, label) {
  document.getElementById('confirm-text').textContent = `Apakah Anda yakin ingin menghapus "${label}"? Tindakan ini tidak dapat dibatalkan.`;
  const btn = document.getElementById('confirm-delete-btn');
  btn.onclick = () => doDelete(type, id);
  openModal('confirm-modal');
}

async function doDelete(type, id) {
  try {
    if (type === 'patient') {
      if (useMock) { allPatients = allPatients.filter(p => p.id !== id); }
      else { await apiFetch(`/patients/${id}`, { method:'DELETE' }); await loadPatients(); }
      renderPatients(allPatients);
      renderDashboardRecent();
      loadStats();
      toast('Pasien berhasil dihapus.', 'success');
    } else {
      if (useMock) { allAppointments = allAppointments.filter(a => a.id !== id); }
      else { await apiFetch(`/appointments/${id}`, { method:'DELETE' }); await loadAppointments(); }
      renderAppointments(allAppointments);
      toast('Jadwal berhasil dihapus.', 'success');
    }
    closeModal('confirm-modal');
  } catch (err) { toast('Gagal menghapus: ' + err.message, 'error'); }
}

/* ─── Helpers ───────────────────────────────────────────── */
function statusBadge(s) {
  const map = { 'Rawat Jalan':'badge-blue', 'Rawat Inap':'badge-orange', 'Selesai':'badge-green', 'Darurat':'badge-red' };
  return `<span class="badge ${map[s]||'badge-gray'}">${s||'-'}</span>`;
}

function apptBadge(s) {
  const map = { 'Terjadwal':'badge-blue', 'Selesai':'badge-green', 'Dibatalkan':'badge-gray' };
  return `<span class="badge ${map[s]||'badge-gray'}">${s||'-'}</span>`;
}

function formatDate(iso) {
  if (!iso) return '-';
  return new Date(iso).toLocaleDateString('id-ID', { day:'2-digit', month:'short', year:'numeric' });
}

function formatDateTime(iso) {
  if (!iso) return '-';
  return new Date(iso).toLocaleString('id-ID', { day:'2-digit', month:'short', year:'numeric', hour:'2-digit', minute:'2-digit' });
}

/* ─── Init ──────────────────────────────────────────────── */
async function init() {
  await checkHealth();
  await loadDoctors();
  await Promise.all([loadPatients(), loadAppointments(), loadStats()]);
}

init();
