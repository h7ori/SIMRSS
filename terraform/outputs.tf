###############################################################
# outputs.tf — Useful values after terraform apply
###############################################################

output "alb_dns_name" {
  description = "Public DNS of the Application Load Balancer — open this in your browser"
  value       = "http://${aws_lb.main.dns_name}"
}

output "vpc_id" {
  description = "VPC ID"
  value       = aws_vpc.main.id
}

output "public_subnet_ids" {
  description = "Public subnet IDs (ALB, NAT GW)"
  value       = aws_subnet.public[*].id
}

output "private_app_subnet_ids" {
  description = "Private app subnet IDs (EC2 ASG)"
  value       = aws_subnet.private_app[*].id
}

output "private_db_subnet_ids" {
  description = "Private DB subnet IDs (RDS)"
  value       = aws_subnet.private_db[*].id
}

output "rds_endpoint" {
  description = "RDS MySQL endpoint (accessible from app servers only)"
  value       = aws_db_instance.mysql.address
  sensitive   = true
}

output "s3_bucket_name" {
  description = "S3 bucket for assets and ALB logs"
  value       = aws_s3_bucket.assets.bucket
}

output "cloudwatch_dashboard_url" {
  description = "URL to the CloudWatch dashboard"
  value       = "https://${var.aws_region}.console.aws.amazon.com/cloudwatch/home?region=${var.aws_region}#dashboards:name=${var.project_name}-dashboard"
}

output "sns_topic_arn" {
  description = "SNS topic ARN for alert subscriptions"
  value       = aws_sns_topic.alerts.arn
}

output "deployment_summary" {
  description = "Quick summary of deployed resources"
  value = {
    region          = var.aws_region
    vpc_cidr        = var.vpc_cidr
    ec2_min         = var.asg_min_size
    ec2_max         = var.asg_max_size
    ec2_type        = var.instance_type
    db_class        = var.db_instance_class
    app_url         = "http://${aws_lb.main.dns_name}"
  }
}
