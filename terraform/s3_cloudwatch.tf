###############################################################
# s3_cloudwatch.tf — S3 Bucket + SNS + CloudWatch Dashboard
###############################################################

# ─── S3 Bucket ───────────────────────────────────────────────
resource "aws_s3_bucket" "assets" {
  bucket = var.s3_bucket_name
  tags   = { Name = "${var.project_name}-assets" }
}

resource "aws_s3_bucket_versioning" "assets" {
  bucket = aws_s3_bucket.assets.id
  versioning_configuration { status = "Enabled" }
}

resource "aws_s3_bucket_server_side_encryption_configuration" "assets" {
  bucket = aws_s3_bucket.assets.id
  rule {
    apply_server_side_encryption_by_default {
      sse_algorithm = "AES256"
    }
  }
}

# Block all public access to the bucket
resource "aws_s3_bucket_public_access_block" "assets" {
  bucket                  = aws_s3_bucket.assets.id
  block_public_acls       = true
  block_public_policy     = true
  ignore_public_acls      = true
  restrict_public_buckets = true
}

# Lifecycle: move old ALB logs to Glacier after 30 days, delete after 90
resource "aws_s3_bucket_lifecycle_configuration" "assets" {
  bucket = aws_s3_bucket.assets.id

  rule {
    id     = "archive-alb-logs"
    status = "Enabled"
    filter { prefix = "alb-logs/" }

    transition {
      days          = 30
      storage_class = "GLACIER"
    }
    expiration { days = 90 }
  }
}

# ─── SNS Topic for Alerts ────────────────────────────────────
resource "aws_sns_topic" "alerts" {
  name = "${var.project_name}-alerts"
}

resource "aws_sns_topic_subscription" "email" {
  topic_arn = aws_sns_topic.alerts.arn
  protocol  = "email"
  endpoint  = var.alert_email
}

# ─── CloudWatch Log Group for App ────────────────────────────
resource "aws_cloudwatch_log_group" "app_logs" {
  name              = "/aws/ec2/${var.project_name}/app"
  retention_in_days = 14
}

# ─── CloudWatch Dashboard ────────────────────────────────────
resource "aws_cloudwatch_dashboard" "main" {
  dashboard_name = "${var.project_name}-dashboard"

  dashboard_body = jsonencode({
    widgets = [
      {
        type = "metric", x = 0, y = 0, width = 12, height = 6,
        properties = {
          title   = "EC2 CPU Utilization (ASG)"
          metrics = [["AWS/EC2","CPUUtilization","AutoScalingGroupName", aws_autoscaling_group.app.name]]
          period  = 60, stat = "Average", region = var.aws_region
          annotations = { horizontal = [{ value = var.cpu_scale_out_threshold, color = "#ff0000", label = "Scale Out" }] }
        }
      },
      {
        type = "metric", x = 12, y = 0, width = 12, height = 6,
        properties = {
          title   = "ALB Request Count"
          metrics = [["AWS/ApplicationELB","RequestCount","LoadBalancer", aws_lb.main.arn_suffix]]
          period  = 60, stat = "Sum", region = var.aws_region
        }
      },
      {
        type = "metric", x = 0, y = 6, width = 12, height = 6,
        properties = {
          title   = "ALB Target Response Time (ms)"
          metrics = [["AWS/ApplicationELB","TargetResponseTime","LoadBalancer", aws_lb.main.arn_suffix]]
          period  = 60, stat = "Average", region = var.aws_region
        }
      },
      {
        type = "metric", x = 12, y = 6, width = 12, height = 6,
        properties = {
          title   = "RDS CPU & Free Storage"
          metrics = [
            ["AWS/RDS","CPUUtilization","DBInstanceIdentifier", aws_db_instance.mysql.identifier],
            ["AWS/RDS","FreeStorageSpace","DBInstanceIdentifier", aws_db_instance.mysql.identifier]
          ]
          period  = 60, stat = "Average", region = var.aws_region
        }
      }
    ]
  })
}
