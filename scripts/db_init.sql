-- ============================================================
-- SIMRS Database Schema — Sistem Informasi Manajemen Rumah Sakit
-- Target: AWS RDS MySQL 8.0 (Multi-AZ)
-- ============================================================

CREATE DATABASE IF NOT EXISTS simrs_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE simrs_db;

-- ─── Doctors ────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS doctors (
  id             INT AUTO_INCREMENT PRIMARY KEY,
  name           VARCHAR(100) NOT NULL,
  specialization VARCHAR(100) NOT NULL,
  phone          VARCHAR(20),
  email          VARCHAR(100),
  schedule       VARCHAR(200),
  created_at     TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- ─── Patients ───────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS patients (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  name        VARCHAR(100) NOT NULL,
  age         INT NOT NULL,
  gender      ENUM('Laki-laki', 'Perempuan') NOT NULL,
  phone       VARCHAR(20),
  address     TEXT,
  blood_type  ENUM('A', 'B', 'AB', 'O', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'),
  diagnosis   TEXT,
  doctor_id   INT,
  status      ENUM('Rawat Jalan', 'Rawat Inap', 'Selesai', 'Darurat') DEFAULT 'Rawat Jalan',
  created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (doctor_id) REFERENCES doctors(id) ON DELETE SET NULL
) ENGINE=InnoDB;

-- ─── Appointments ────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS appointments (
  id               INT AUTO_INCREMENT PRIMARY KEY,
  patient_id       INT NOT NULL,
  doctor_id        INT NOT NULL,
  appointment_date DATETIME NOT NULL,
  complaint        TEXT,
  status           ENUM('Terjadwal', 'Selesai', 'Dibatalkan') DEFAULT 'Terjadwal',
  created_at       TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (patient_id) REFERENCES patients(id) ON DELETE CASCADE,
  FOREIGN KEY (doctor_id)  REFERENCES doctors(id)  ON DELETE CASCADE
) ENGINE=InnoDB;

-- ─── Indexes ─────────────────────────────────────────────────
CREATE INDEX idx_patients_status    ON patients(status);
CREATE INDEX idx_appt_date          ON appointments(appointment_date);
CREATE INDEX idx_appt_patient       ON appointments(patient_id);

-- ============================================================
-- Seed Data
-- ============================================================

INSERT INTO doctors (name, specialization, phone, email, schedule) VALUES
('dr. Andi Pratama, Sp.PD',     'Penyakit Dalam',   '081234567801', 'andi.pratama@simrs.id',   'Senin-Jumat, 08:00-14:00'),
('dr. Siti Rahayu, Sp.JP',      'Jantung & Pembuluh Darah', '081234567802', 'siti.rahayu@simrs.id', 'Senin, Rabu, Jumat, 09:00-13:00'),
('dr. Budi Santoso, Sp.OG',     'Obstetri & Ginekologi', '081234567803', 'budi.santoso@simrs.id', 'Selasa-Sabtu, 10:00-16:00'),
('dr. Dewi Lestari, Sp.A',      'Anak',             '081234567804', 'dewi.lestari@simrs.id',   'Senin-Jumat, 07:00-13:00'),
('dr. Rizky Firmansyah, Sp.B',  'Bedah Umum',       '081234567805', 'rizky.firmansyah@simrs.id','Senin, Selasa, Kamis, 13:00-18:00'),
('dr. Maya Indah, Sp.N',        'Neurologi',        '081234567806', 'maya.indah@simrs.id',      'Rabu-Sabtu, 08:00-14:00');

INSERT INTO patients (name, age, gender, phone, address, blood_type, diagnosis, doctor_id, status) VALUES
('Ahmad Fauzi',        34, 'Laki-laki',  '081111111101', 'Jl. Merdeka No. 10, Jakarta',        'A+',  'Hipertensi Grade II',             1, 'Rawat Jalan'),
('Sari Dewi',          27, 'Perempuan',  '081111111102', 'Jl. Sudirman No. 45, Bandung',        'B+',  'Kehamilan Trimester III',         3, 'Rawat Inap'),
('Budi Hartono',       52, 'Laki-laki',  '081111111103', 'Jl. Gatot Subroto No. 7, Surabaya',  'O+',  'Penyakit Jantung Koroner',        2, 'Rawat Inap'),
('Rina Kusuma',        19, 'Perempuan',  '081111111104', 'Jl. Diponegoro No. 22, Yogyakarta',   'AB-', 'Demam Berdarah Dengue',           4, 'Rawat Jalan'),
('Denny Wijaya',       45, 'Laki-laki',  '081111111105', 'Jl. Ahmad Yani No. 88, Medan',        'A-',  'Appendisitis Akut',               5, 'Selesai'),
('Lestari Purnama',    61, 'Perempuan',  '081111111106', 'Jl. Pahlawan No. 3, Semarang',        'B-',  'Stroke Iskemik',                  6, 'Rawat Inap'),
('Farhan Aditya',       8, 'Laki-laki',  '081111111107', 'Jl. Veteran No. 15, Malang',          'O-',  'ISPA (Infeksi Saluran Pernafasan)',4, 'Rawat Jalan'),
('Nur Hasanah',        38, 'Perempuan',  '081111111108', 'Jl. Pemuda No. 67, Makassar',         'A+',  'Diabetes Melitus Tipe 2',         1, 'Rawat Jalan'),
('Teguh Prabowo',      29, 'Laki-laki',  '081111111109', 'Jl. Kaliurang No. 20, Yogyakarta',    'B+',  'Gastritis Kronik',                1, 'Selesai'),
('Wulandari Sari',     43, 'Perempuan',  '081111111110', 'Jl. Imam Bonjol No. 5, Palembang',    'O+',  'Migren Kronis',                   6, 'Darurat');

INSERT INTO appointments (patient_id, doctor_id, appointment_date, complaint, status) VALUES
(1, 1, DATE_ADD(NOW(), INTERVAL  1 DAY), 'Kontrol tekanan darah tinggi',       'Terjadwal'),
(2, 3, DATE_ADD(NOW(), INTERVAL  0 DAY), 'Pemeriksaan kehamilan rutin',         'Terjadwal'),
(3, 2, DATE_ADD(NOW(), INTERVAL  2 DAY), 'Keluhan nyeri dada dan sesak napas',  'Terjadwal'),
(4, 4, NOW(),                            'Demam tinggi dan bintik merah',        'Terjadwal'),
(5, 5, DATE_ADD(NOW(), INTERVAL -3 DAY), 'Nyeri perut kanan bawah',             'Selesai'),
(6, 6, DATE_ADD(NOW(), INTERVAL  3 DAY), 'Kontrol pasca stroke',                'Terjadwal'),
(7, 4, NOW(),                            'Batuk dan pilek tidak sembuh',         'Terjadwal'),
(8, 1, DATE_ADD(NOW(), INTERVAL  1 DAY), 'Cek gula darah dan konsultasi diet',  'Terjadwal');
