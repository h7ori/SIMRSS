###############################################################
# main.tf — Terraform Provider & Backend Configuration
###############################################################

terraform {
  required_version = ">= 1.6.0"

  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 5.0"
    }
  }

  # Uncomment block below to store Terraform state in S3 (recommended for teams)
  # backend "s3" {
  #   bucket = "simrs-terraform-state"
  #   key    = "production/terraform.tfstate"
  #   region = "ap-southeast-1"
  # }
}

provider "aws" {
  region = var.aws_region

  default_tags {
    tags = {
      Project     = var.project_name
      Environment = var.environment
      ManagedBy   = "Terraform"
      Team        = "Cloud-Tech-Group"
    }
  }
}
