###############################################################
# alb.tf — Application Load Balancer (Public, Multi-AZ)
###############################################################

# ─── Application Load Balancer ──────────────────────────────
resource "aws_lb" "main" {
  name               = "${var.project_name}-alb"
  internal           = false
  load_balancer_type = "application"
  security_groups    = [aws_security_group.alb.id]

  # Span both public subnets for Multi-AZ coverage
  subnets = aws_subnet.public[*].id

  enable_deletion_protection = false # Set true for production

  access_logs {
    bucket  = aws_s3_bucket.assets.id
    prefix  = "alb-logs"
    enabled = true
  }

  tags = { Name = "${var.project_name}-alb" }
}

# ─── Target Group ────────────────────────────────────────────
resource "aws_lb_target_group" "app" {
  name        = "${var.project_name}-tg"
  port        = 3000
  protocol    = "HTTP"
  vpc_id      = aws_vpc.main.id
  target_type = "instance"

  health_check {
    enabled             = true
    path                = "/api/health"
    port                = "traffic-port"
    protocol            = "HTTP"
    healthy_threshold   = 2
    unhealthy_threshold = 3
    timeout             = 5
    interval            = 30
    matcher             = "200"
  }

  tags = { Name = "${var.project_name}-tg-app" }
}

# ─── HTTP Listener (redirects to HTTPS) ──────────────────────
resource "aws_lb_listener" "http" {
  load_balancer_arn = aws_lb.main.arn
  port              = 80
  protocol          = "HTTP"

  default_action {
    type = "forward"
    target_group_arn = aws_lb_target_group.app.arn

    # Uncomment to force HTTPS redirect when you have a certificate:
    # type = "redirect"
    # redirect {
    #   port        = "443"
    #   protocol    = "HTTPS"
    #   status_code = "HTTP_301"
    # }
  }
}

# ─── HTTPS Listener (requires ACM Certificate) ───────────────
# Uncomment when you have an SSL certificate in ACM:
# resource "aws_lb_listener" "https" {
#   load_balancer_arn = aws_lb.main.arn
#   port              = 443
#   protocol          = "HTTPS"
#   ssl_policy        = "ELBSecurityPolicy-TLS13-1-2-2021-06"
#   certificate_arn   = "arn:aws:acm:ap-southeast-1:ACCOUNT_ID:certificate/CERT_ID"
#
#   default_action {
#     type             = "forward"
#     target_group_arn = aws_lb_target_group.app.arn
#   }
# }
