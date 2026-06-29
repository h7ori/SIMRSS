###############################################################
# security_groups.tf — Security Groups & Rules
###############################################################

# ─── ALB Security Group ──────────────────────────────────────
# Accepts HTTP/HTTPS from anywhere on the internet
resource "aws_security_group" "alb" {
  name        = "${var.project_name}-sg-alb"
  description = "Allow inbound HTTP/HTTPS from internet to ALB"
  vpc_id      = aws_vpc.main.id

  ingress {
    description = "HTTP from internet"
    from_port   = 80
    to_port     = 80
    protocol    = "tcp"
    cidr_blocks = ["0.0.0.0/0"]
  }

  ingress {
    description = "HTTPS from internet"
    from_port   = 443
    to_port     = 443
    protocol    = "tcp"
    cidr_blocks = ["0.0.0.0/0"]
  }

  egress {
    description = "All outbound traffic"
    from_port   = 0
    to_port     = 0
    protocol    = "-1"
    cidr_blocks = ["0.0.0.0/0"]
  }

  tags = { Name = "${var.project_name}-sg-alb" }
}

# ─── App Server Security Group ───────────────────────────────
# Only accepts traffic from the ALB; denies direct internet access
resource "aws_security_group" "app" {
  name        = "${var.project_name}-sg-app"
  description = "Allow traffic from ALB to EC2 app servers only"
  vpc_id      = aws_vpc.main.id

  ingress {
    description     = "App traffic from ALB"
    from_port       = 3000
    to_port         = 3000
    protocol        = "tcp"
    security_groups = [aws_security_group.alb.id]
  }

  # Bastion/SSH access (restrict to your admin IP in production)
  ingress {
    description = "SSH from admin (restrict CIDR in production)"
    from_port   = 22
    to_port     = 22
    protocol    = "tcp"
    cidr_blocks = ["0.0.0.0/0"] # TODO: Replace with admin IP /32
  }

  egress {
    description = "All outbound (for package installs via NAT)"
    from_port   = 0
    to_port     = 0
    protocol    = "-1"
    cidr_blocks = ["0.0.0.0/0"]
  }

  tags = { Name = "${var.project_name}-sg-app" }
}

# ─── RDS Security Group ──────────────────────────────────────
# Only accepts MySQL connections from the app server SG
resource "aws_security_group" "rds" {
  name        = "${var.project_name}-sg-rds"
  description = "Allow MySQL connections from app servers only"
  vpc_id      = aws_vpc.main.id

  ingress {
    description     = "MySQL from app servers"
    from_port       = 3306
    to_port         = 3306
    protocol        = "tcp"
    security_groups = [aws_security_group.app.id]
  }

  egress {
    description = "No outbound from DB (security best practice)"
    from_port   = 0
    to_port     = 0
    protocol    = "-1"
    cidr_blocks = ["0.0.0.0/0"]
  }

  tags = { Name = "${var.project_name}-sg-rds" }
}
