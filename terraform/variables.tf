###############################################################
# variables.tf — Input variables for SIMRS IaaS Infrastructure
###############################################################

variable "aws_region" {
  description = "AWS region to deploy all resources"
  type        = string
  default     = "ap-southeast-1" # Singapore — closest to Indonesia
}

variable "project_name" {
  description = "Prefix for all resource names"
  type        = string
  default     = "simrs"
}

variable "environment" {
  description = "Deployment environment"
  type        = string
  default     = "production"
}

# ─── VPC & Networking ───────────────────────────────────────

variable "vpc_cidr" {
  description = "CIDR block for the VPC"
  type        = string
  default     = "10.0.0.0/16"
}

variable "availability_zones" {
  description = "Availability zones to use (must be at least 2 for HA)"
  type        = list(string)
  default     = ["ap-southeast-1a", "ap-southeast-1b"]
}

variable "public_subnet_cidrs" {
  description = "CIDR blocks for public subnets (one per AZ)"
  type        = list(string)
  default     = ["10.0.1.0/24", "10.0.2.0/24"]
}

variable "private_app_subnet_cidrs" {
  description = "CIDR blocks for private app subnets (one per AZ)"
  type        = list(string)
  default     = ["10.0.11.0/24", "10.0.12.0/24"]
}

variable "private_db_subnet_cidrs" {
  description = "CIDR blocks for private database subnets (one per AZ)"
  type        = list(string)
  default     = ["10.0.21.0/24", "10.0.22.0/24"]
}

# ─── EC2 / Auto Scaling ──────────────────────────────────────

variable "instance_type" {
  description = "EC2 instance type for app servers"
  type        = string
  default     = "t3.micro" # Free tier eligible
}

variable "ami_id" {
  description = "Amazon Linux 2023 AMI ID (ap-southeast-1)"
  type        = string
  default     = "ami-0df7a207adb9748c7" # Amazon Linux 2023 in ap-southeast-1
}

variable "key_pair_name" {
  description = "Name of the EC2 Key Pair for SSH access (must exist in AWS)"
  type        = string
  default     = "simrs-keypair"
}

variable "asg_min_size" {
  description = "Minimum number of EC2 instances in the Auto Scaling Group"
  type        = number
  default     = 2
}

variable "asg_max_size" {
  description = "Maximum number of EC2 instances in the Auto Scaling Group"
  type        = number
  default     = 4
}

variable "asg_desired_capacity" {
  description = "Desired number of EC2 instances at steady state"
  type        = number
  default     = 2
}

variable "cpu_scale_out_threshold" {
  description = "CPU % threshold to trigger scale-out"
  type        = number
  default     = 70
}

variable "cpu_scale_in_threshold" {
  description = "CPU % threshold to trigger scale-in"
  type        = number
  default     = 30
}

# ─── RDS ────────────────────────────────────────────────────

variable "db_instance_class" {
  description = "RDS instance class"
  type        = string
  default     = "db.t3.micro"
}

variable "db_name" {
  description = "Name of the initial database"
  type        = string
  default     = "simrs_db"
}

variable "db_username" {
  description = "Master username for RDS"
  type        = string
  default     = "admin"
}

variable "db_password" {
  description = "Master password for RDS (use Secrets Manager in production)"
  type        = string
  sensitive   = true
  default     = "SimrsP@ss2024!"
}

variable "db_allocated_storage" {
  description = "Storage in GB for RDS"
  type        = number
  default     = 20
}

# ─── S3 ─────────────────────────────────────────────────────

variable "s3_bucket_name" {
  description = "Name of the S3 bucket for static assets and backups"
  type        = string
  default     = "simrs-assets-bucket-2024"
}

# ─── CloudWatch ──────────────────────────────────────────────

variable "alert_email" {
  description = "Email address to receive CloudWatch alarm notifications"
  type        = string
  default     = "admin@simrs.example.com"
}
