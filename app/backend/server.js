/**
 * SIMRS Backend — Sistem Informasi Manajemen Rumah Sakit
 * REST API Server (Express + MySQL)
 * 
 * Endpoints:
 *   GET    /api/health          → ALB health check
 *   GET    /api/stats           → Dashboard statistics
 *   GET    /api/patients        → List all patients
 *   POST   /api/patients        → Create a patient
 *   PUT    /api/patients/:id    → Update a patient
 *   DELETE /api/patients/:id    → Delete a patient
 *   GET    /api/doctors         → List doctors
 *   GET    /api/appointments    → List appointments
 *   POST   /api/appointments    → Create appointment
 *   PUT    /api/appointments/:id → Update appointment
 *   DELETE /api/appointments/:id → Delete appointment
 */

require('dotenv').config();
const express = require('express');
const cors    = require('cors');
const mysql   = require('mysql2/promise');
const path    = require('path');

const app  = express();
const PORT = process.env.PORT || 3000;

// ─── Middleware ──────────────────────────────────────────────
app.use(cors());
app.use(express.json());
// Serve frontend static files (works locally and on Railway/cloud)
app.use(express.static(path.join(__dirname, '../frontend')));

// ─── DB Connection Pool ──────────────────────────────────────
const pool = mysql.createPool({
  host    : process.env.DB_HOST     || 'localhost',
  port    : process.env.DB_PORT     || 3306,
  database: process.env.DB_NAME     || 'simrs_db',
  user    : process.env.DB_USER     || 'root',
  password: process.env.DB_PASS     || 'password',
  waitForConnections: true,
  connectionLimit   : 10,
  queueLimit        : 0,
});

// ─── Health Check (required by ALB) ─────────────────────────
app.get('/api/health', async (req, res) => {
  try {
    await pool.query('SELECT 1');
    res.status(200).json({ status: 'healthy', timestamp: new Date().toISOString() });
  } catch (err) {
    res.status(503).json({ status: 'unhealthy', error: err.message });
  }
});

// ─── Dashboard Stats ─────────────────────────────────────────
app.get('/api/stats', async (req, res) => {
  try {
    const [[{ total_patients }]]     = await pool.query('SELECT COUNT(*) AS total_patients FROM patients');
    const [[{ active_today }]]       = await pool.query("SELECT COUNT(*) AS active_today FROM appointments WHERE DATE(appointment_date) = CURDATE()");
    const [[{ total_doctors }]]      = await pool.query('SELECT COUNT(*) AS total_doctors FROM doctors');
    const [[{ inpatient_count }]]    = await pool.query("SELECT COUNT(*) AS inpatient_count FROM patients WHERE status = 'Rawat Inap'");

    res.json({ total_patients, active_today, total_doctors, inpatient_count });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ─── Patients CRUD ───────────────────────────────────────────
app.get('/api/patients', async (req, res) => {
  try {
    const [rows] = await pool.query(
      'SELECT * FROM patients ORDER BY created_at DESC'
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/patients', async (req, res) => {
  const { name, age, gender, phone, address, blood_type, diagnosis, doctor_id, status } = req.body;
  if (!name || !age || !gender) {
    return res.status(400).json({ error: 'name, age, dan gender wajib diisi' });
  }
  try {
    const [result] = await pool.query(
      `INSERT INTO patients (name, age, gender, phone, address, blood_type, diagnosis, doctor_id, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [name, age, gender, phone, address, blood_type, diagnosis, doctor_id, status || 'Rawat Jalan']
    );
    const [rows] = await pool.query('SELECT * FROM patients WHERE id = ?', [result.insertId]);
    res.status(201).json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/patients/:id', async (req, res) => {
  const { id } = req.params;
  const { name, age, gender, phone, address, blood_type, diagnosis, doctor_id, status } = req.body;
  try {
    await pool.query(
      `UPDATE patients SET name=?, age=?, gender=?, phone=?, address=?, blood_type=?, diagnosis=?, doctor_id=?, status=?
       WHERE id=?`,
      [name, age, gender, phone, address, blood_type, diagnosis, doctor_id, status, id]
    );
    const [rows] = await pool.query('SELECT * FROM patients WHERE id = ?', [id]);
    if (rows.length === 0) return res.status(404).json({ error: 'Pasien tidak ditemukan' });
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/patients/:id', async (req, res) => {
  const { id } = req.params;
  try {
    const [result] = await pool.query('DELETE FROM patients WHERE id = ?', [id]);
    if (result.affectedRows === 0) return res.status(404).json({ error: 'Pasien tidak ditemukan' });
    res.json({ message: 'Pasien berhasil dihapus', id: Number(id) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ─── Doctors ─────────────────────────────────────────────────
app.get('/api/doctors', async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM doctors ORDER BY name ASC');
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ─── Appointments CRUD ───────────────────────────────────────
app.get('/api/appointments', async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT a.*, p.name AS patient_name, d.name AS doctor_name, d.specialization
       FROM appointments a
       JOIN patients p ON a.patient_id = p.id
       JOIN doctors  d ON a.doctor_id  = d.id
       ORDER BY a.appointment_date DESC`
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/appointments', async (req, res) => {
  const { patient_id, doctor_id, appointment_date, complaint, status } = req.body;
  try {
    const [result] = await pool.query(
      `INSERT INTO appointments (patient_id, doctor_id, appointment_date, complaint, status)
       VALUES (?, ?, ?, ?, ?)`,
      [patient_id, doctor_id, appointment_date, complaint, status || 'Terjadwal']
    );
    res.status(201).json({ id: result.insertId, message: 'Jadwal berhasil dibuat' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/appointments/:id', async (req, res) => {
  const { id } = req.params;
  const { patient_id, doctor_id, appointment_date, complaint, status } = req.body;
  try {
    await pool.query(
      `UPDATE appointments SET patient_id=?, doctor_id=?, appointment_date=?, complaint=?, status=?
       WHERE id=?`,
      [patient_id, doctor_id, appointment_date, complaint, status, id]
    );
    res.json({ message: 'Jadwal berhasil diperbarui', id: Number(id) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/appointments/:id', async (req, res) => {
  const { id } = req.params;
  try {
    const [result] = await pool.query('DELETE FROM appointments WHERE id = ?', [id]);
    if (result.affectedRows === 0) return res.status(404).json({ error: 'Jadwal tidak ditemukan' });
    res.json({ message: 'Jadwal berhasil dihapus', id: Number(id) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ─── Start Server ────────────────────────────────────────────
app.listen(PORT, () => {
  console.log(`✅ SIMRS API berjalan di port ${PORT}`);
  console.log(`   Health check: http://localhost:${PORT}/api/health`);
});
