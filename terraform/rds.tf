###############################################################
# rds.tf — RDS MySQL (Single-AZ for Free Tier)
# Note: multi_az = false to stay within AWS Free Tier
#       Set multi_az = true for production HA
###############################################################

# ─── DB Subnet Group (spans both private DB subnets) ─────────
resource "aws_db_subnet_group" "mysql" {
  name        = "${var.project_name}-db-subnet-group"
  description = "Private DB subnets for RDS MySQL"
  subnet_ids  = aws_subnet.private_db[*].id

  tags = { Name = "${var.project_name}-db-subnet-group" }
}

# ─── RDS MySQL Instance ───────────────────────────────────────
resource "aws_db_instance" "mysql" {
  identifier        = "${var.project_name}-mysql"
  engine            = "mysql"
  engine_version    = "8.0"
  instance_class    = var.db_instance_class   # db.t3.micro = Free Tier
  allocated_storage = var.db_allocated_storage
  storage_type      = "gp2"

  db_name  = var.db_name
  username = var.db_username
  password = var.db_password

  db_subnet_group_name   = aws_db_subnet_group.mysql.name
  vpc_security_group_ids = [aws_security_group.rds.id]

  # ── Availability & Durability ──────────────────────────────
  multi_az              = false     # Set true for Multi-AZ (costs extra, not Free Tier)
  publicly_accessible   = false     # DB stays inside private subnet — never public!

  # ── Backup ────────────────────────────────────────────────
  backup_retention_period = 7       # Keep 7 days of automated backups
  backup_window           = "02:00-03:00"
  maintenance_window      = "Mon:03:00-Mon:04:00"

  # ── Security ──────────────────────────────────────────────
  storage_encrypted = true          # Encrypt data at rest
  deletion_protection = false       # Set true to prevent accidental deletion in prod

  skip_final_snapshot = true        # For dev/lab; set false in production

  # ── Monitoring ────────────────────────────────────────────
  monitoring_interval = 60
  monitoring_role_arn = aws_iam_role.rds_monitoring.arn

  tags = { Name = "${var.project_name}-rds-mysql" }
}

# ─── RDS Enhanced Monitoring Role ────────────────────────────
resource "aws_iam_role" "rds_monitoring" {
  name = "${var.project_name}-rds-monitoring-role"

  assume_role_policy = jsonencode({
    Version = "2012-10-17"
    Statement = [{
      Action    = "sts:AssumeRole"
      Effect    = "Allow"
      Principal = { Service = "monitoring.rds.amazonaws.com" }
    }]
  })
}

resource "aws_iam_role_policy_attachment" "rds_monitoring" {
  role       = aws_iam_role.rds_monitoring.name
  policy_arn = "arn:aws:iam::aws:policy/service-role/AmazonRDSEnhancedMonitoringRole"
}

# ─── RDS CloudWatch Alarm: Storage Low ───────────────────────
resource "aws_cloudwatch_metric_alarm" "rds_storage_low" {
  alarm_name          = "${var.project_name}-rds-storage-low"
  comparison_operator = "LessThanThreshold"
  evaluation_periods  = 1
  metric_name         = "FreeStorageSpace"
  namespace           = "AWS/RDS"
  period              = 300
  statistic           = "Average"
  threshold           = 2000000000   # 2 GB in bytes
  alarm_description   = "RDS free storage < 2GB"
  alarm_actions       = [aws_sns_topic.alerts.arn]

  dimensions = { DBInstanceIdentifier = aws_db_instance.mysql.identifier }
}
