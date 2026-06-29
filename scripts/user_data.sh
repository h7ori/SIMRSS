#!/bin/bash
# ============================================================
# user_data.sh — EC2 Bootstrap Script (Amazon Linux 2023)
# Runs once on first launch via Auto Scaling Launch Template
# Variables injected by Terraform templatefile()
# ============================================================
set -e

LOG=/var/log/simrs-setup.log
exec > >(tee -a $LOG) 2>&1

echo "=========================================="
echo "  SIMRS Bootstrap Started: $(date)"
echo "=========================================="

# ─── 1. System Updates ────────────────────────────────────────
dnf update -y
dnf install -y curl git unzip

# ─── 2. Install Node.js 20 (LTS) ─────────────────────────────
curl -fsSL https://rpm.nodesource.com/setup_20.x | bash -
dnf install -y nodejs
node --version && npm --version
echo "✅ Node.js installed"

# ─── 3. Install CloudWatch Agent ──────────────────────────────
dnf install -y amazon-cloudwatch-agent
cat > /opt/aws/amazon-cloudwatch-agent/etc/amazon-cloudwatch-agent.json << 'EOF'
{
  "logs": {
    "logs_collected": {
      "files": {
        "collect_list": [
          {
            "file_path": "/var/log/simrs-setup.log",
            "log_group_name": "/aws/ec2/simrs/app",
            "log_stream_name": "{instance_id}/setup"
          },
          {
            "file_path": "/opt/simrs/app.log",
            "log_group_name": "/aws/ec2/simrs/app",
            "log_stream_name": "{instance_id}/app"
          }
        ]
      }
    }
  }
}
EOF
systemctl enable amazon-cloudwatch-agent
systemctl start amazon-cloudwatch-agent
echo "✅ CloudWatch Agent started"

# ─── 4. Create App Directory ──────────────────────────────────
mkdir -p /opt/simrs
cd /opt/simrs

# ─── 5. Create .env file ──────────────────────────────────────
cat > /opt/simrs/.env << EOF
NODE_ENV=production
PORT=3000
DB_HOST=${db_host}
DB_PORT=3306
DB_NAME=${db_name}
DB_USER=${db_user}
DB_PASS=${db_pass}
EOF
echo "✅ Environment file created"

# ─── 6. Copy application code from S3 ────────────────────────
# (In production: aws s3 cp s3://${s3_bucket}/app.tar.gz /opt/simrs/)
# For initial setup, create app inline:

mkdir -p /opt/simrs/frontend /opt/simrs/backend

# Download frontend + backend from S3 if available
aws s3 sync s3://${s3_bucket}/app/ /opt/simrs/ --region ap-southeast-1 2>/dev/null || echo "⚠️  S3 sync skipped (bucket may be empty on first deploy)"

echo "✅ App files ready"

# ─── 7. Install Node.js Dependencies ─────────────────────────
cd /opt/simrs/backend
if [ -f package.json ]; then
  npm install --production
  echo "✅ npm install complete"
else
  echo "⚠️  No package.json found — check S3 upload"
fi

# ─── 8. Initialize Database (run once on first instance only) ─
# Use a simple lock to avoid running on every scale-out instance
DB_INIT_LOCK="/opt/simrs/.db_initialized"
if [ ! -f "$DB_INIT_LOCK" ]; then
  echo "Running DB initialization..."
  if command -v mysql &>/dev/null; then
    mysql -h "${db_host}" -u "${db_user}" -p"${db_pass}" < /opt/simrs/scripts/db_init.sql && \
      touch "$DB_INIT_LOCK" && echo "✅ DB initialized"
  else
    dnf install -y mysql && \
    mysql -h "${db_host}" -u "${db_user}" -p"${db_pass}" < /opt/simrs/scripts/db_init.sql && \
      touch "$DB_INIT_LOCK" && echo "✅ DB initialized"
  fi
fi

# ─── 9. Create systemd Service ────────────────────────────────
cat > /etc/systemd/system/simrs.service << EOF
[Unit]
Description=SIMRS — Sistem Informasi Manajemen Rumah Sakit
After=network.target

[Service]
Type=simple
User=ec2-user
WorkingDirectory=/opt/simrs/backend
EnvironmentFile=/opt/simrs/.env
ExecStart=/usr/bin/node server.js
Restart=always
RestartSec=5
StandardOutput=append:/opt/simrs/app.log
StandardError=append:/opt/simrs/app.log

[Install]
WantedBy=multi-user.target
EOF

systemctl daemon-reload
systemctl enable simrs
systemctl start simrs
echo "✅ SIMRS service started"

# ─── 10. Health Check Verification ───────────────────────────
sleep 5
if curl -sf http://localhost:3000/api/health > /dev/null; then
  echo "✅ Health check PASSED — server is running"
else
  echo "⚠️  Health check FAILED — check /opt/simrs/app.log"
fi

echo "=========================================="
echo "  SIMRS Bootstrap Completed: $(date)"
echo "=========================================="
