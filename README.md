# SIMRS — Sistem Informasi Manajemen Rumah Sakit
### Tugas Kelompok Cloud Technology — IaaS on AWS

> Sistem manajemen data pasien, dokter, dan jadwal temu rumah sakit yang di-deploy di atas infrastruktur AWS dengan arsitektur IaaS yang scalable dan highly available.

---

## 🏗️ Arsitektur IaaS

```
Internet
    │
[Route 53]  (opsional — domain kustom)
    │
[Application Load Balancer]   ← Public Subnet AZ-1a & AZ-1b
        │               │
 [EC2 t2.micro]   [EC2 t2.micro]  ← Private App Subnet (Auto Scaling Group)
        │               │
    [RDS MySQL 8.0]               ← Private DB Subnet (Single-AZ, terenkripsi)
    │
[S3 Bucket]  ← Aset statis + log ALB
[CloudWatch] ← Monitoring, alarm, dashboard
[SNS]        ← Notifikasi email
```

### Skema Subnet

| Subnet | CIDR | AZ | Tipe | Penggunaan |
|--------|------|----|------|-----------|
| Public-1 | 10.0.1.0/24 | ap-southeast-1a | Public | ALB, NAT Gateway |
| Public-2 | 10.0.2.0/24 | ap-southeast-1b | Public | ALB (HA) |
| Private-App-1 | 10.0.11.0/24 | ap-southeast-1a | Private | EC2 Web App |
| Private-App-2 | 10.0.12.0/24 | ap-southeast-1b | Private | EC2 Web App |
| Private-DB-1 | 10.0.21.0/24 | ap-southeast-1a | Private | RDS MySQL |
| Private-DB-2 | 10.0.22.0/24 | ap-southeast-1b | Private | RDS (subnet group) |

### Layanan AWS yang Digunakan

| Layanan | Fungsi |
|---------|--------|
| **VPC** | Jaringan terisolasi dengan 6 subnet di 2 AZ |
| **EC2 t2.micro** | Server aplikasi Node.js |
| **Auto Scaling Group** | Tambah/kurangi instance otomatis (2–4) |
| **Application Load Balancer** | Distribusi traffic ke semua instance |
| **RDS MySQL 8.0** | Database terenkripsi di subnet private |
| **S3** | Penyimpanan aset statis dan log |
| **CloudWatch** | Monitoring CPU, latency, dashboard |
| **SNS** | Alert email saat CPU tinggi |
| **IAM** | Role dan policy untuk akses aman |
| **Security Groups** | Firewall per layer (ALB → App → DB) |

### Aturan Keamanan (Security Groups)

| Rule | Source | Destination | Port | Action |
|------|--------|-------------|------|--------|
| Internet → ALB | 0.0.0.0/0 | ALB SG | 80, 443 | ALLOW |
| ALB → App | ALB SG | App SG | 3000 | ALLOW |
| App → DB | App SG | DB SG | 3306 | ALLOW |
| App → Internet | App SG | NAT GW | All | ALLOW (outbound) |
| Semua lainnya | Any | Any | Any | DENY |

---

## 🚀 Cara Deploy

### Prasyarat
- [Terraform](https://developer.hashicorp.com/terraform/install) ≥ 1.6
- [AWS CLI](https://aws.amazon.com/cli/) v2 + credentials (`aws configure`)
- Key Pair bernama `simrs-keypair` (buat di AWS Console → EC2 → Key Pairs)
- Node.js ≥ 18 (untuk testing lokal)

### A. Test Lokal (Tanpa AWS)

```bash
# 1. Clone / buka folder project
cd app/frontend

# 2. Buka index.html langsung di browser
# Aplikasi berjalan dalam "Demo Mode" dengan data mock
# TIDAK butuh backend atau database
start index.html
```

> 💡 **Untuk presentasi:** mode demo sudah cukup untuk menunjukkan semua fitur CRUD!

### B. Jalankan Backend Lokal (opsional)

```bash
# 1. Install MySQL lokal atau gunakan XAMPP/WAMP
# 2. Import schema
mysql -u root -p < scripts/db_init.sql

# 3. Setup backend
cd app/backend
cp .env.example .env
# Edit .env: ubah DB_HOST=localhost, DB_USER=root, dll.
npm install
npm start

# 4. Buka frontend
cd ../frontend
# Buka index.html di browser — akan auto-connect ke localhost:3000
```

### C. Deploy ke AWS dengan Terraform

```bash
# 1. Masuk ke folder terraform
cd terraform

# 2. Upload kode app ke S3 terlebih dahulu (setelah bucket dibuat)
# Jalankan terraform init + apply dua kali jika perlu

# 3. Inisialisasi Terraform
terraform init

# 4. Preview perubahan
terraform plan -var="db_password=GantiPassword123!"

# 5. Deploy infrastruktur (±5-10 menit)
terraform apply -var="db_password=GantiPassword123!" -auto-approve

# 6. Lihat output (URL aplikasi)
terraform output alb_dns_name
```

### D. Upload Kode ke S3 (setelah infrastruktur jadi)

```bash
# Upload folder app ke S3
aws s3 sync app/ s3://simrs-assets-bucket-2024/app/ --region ap-southeast-1

# Restart EC2 instance agar user_data mengambil kode terbaru
# (atau gunakan Instance Refresh di Auto Scaling Group)
```

### E. Hapus Infrastruktur (Setelah Presentasi)

```bash
cd terraform
terraform destroy -var="db_password=GantiPassword123!" -auto-approve
```

> ⚠️ Jalankan ini setelah presentasi untuk menghindari tagihan AWS!

---

## 📁 Struktur Proyek

```
Cloud_Tech/
├── app/
│   ├── frontend/
│   │   ├── index.html       ← UI utama SIMRS
│   │   ├── styles.css       ← Design system
│   │   └── script.js        ← CRUD logic + mock data
│   ├── backend/
│   │   ├── server.js        ← Express REST API
│   │   ├── package.json
│   │   └── .env.example
│   └── Dockerfile
├── terraform/
│   ├── main.tf              ← Provider config
│   ├── variables.tf         ← Input variables
│   ├── outputs.tf           ← Output values
│   ├── vpc.tf               ← VPC, subnets, routing
│   ├── security_groups.tf   ← Firewall rules
│   ├── alb.tf               ← Load balancer
│   ├── ec2.tf               ← Launch template + ASG
│   ├── rds.tf               ← Database
│   └── s3_cloudwatch.tf     ← Storage + monitoring
├── scripts/
│   ├── db_init.sql          ← Schema + seed data
│   └── user_data.sh         ← EC2 bootstrap script
└── README.md
```

---

## 🎯 Fitur Sistem (untuk Demo)

| Fitur | Keterangan |
|-------|-----------|
| **Dashboard** | Statistik real-time: total pasien, jadwal hari ini, dokter aktif, rawat inap |
| **Data Pasien** | CRUD lengkap: tambah, lihat, edit, hapus data pasien |
| **Jadwal Temu** | Buat dan kelola jadwal kunjungan dokter |
| **Data Dokter** | Tampilkan daftar dokter dan spesialisasi |
| **Mode Demo** | Berjalan offline dengan data mock — cocok untuk presentasi |

---

## 👥 Pembagian Tugas (5 Anggota)

| Anggota | Bagian |
|---------|--------|
| Anggota 1 | Presentasi: Latar belakang + Tujuan proyek |
| Anggota 2 | Presentasi: Arsitektur + Skema subnet + Security |
| Anggota 3 | Presentasi: Layanan cloud yang digunakan + Terraform |
| Anggota 4 | Demo: Tampilkan sistem, input data pasien baru |
| Anggota 5 | Demo: Update dan delete data, tampilkan CloudWatch |

---

## 📌 Latar Belakang Masalah

Rumah sakit tradisional mengelola data pasien secara manual atau dengan sistem lokal yang tidak scalable. Ketika jumlah pasien meningkat, server lokal tidak dapat menangani lonjakan trafik, menyebabkan sistem lambat atau down.

**Solusi Cloud IaaS:**
- **Scalability**: Auto Scaling Group menambah server otomatis saat trafik tinggi
- **Availability**: Load Balancer dan multi-AZ memastikan sistem tetap online meski satu server/AZ gagal
- **Security**: Subnet private, enkripsi data, security groups berlapis
- **Cost Efficiency**: Hanya bayar resource yang digunakan (pay-as-you-go)
