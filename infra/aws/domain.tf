locals {
  domain     = "eu-soccer.com"
  api_domain = "api.eu-soccer.com"
  zone_id    = "Z0596192294HTQ7VOKXZG"
  api_id     = "cfo8h7uer2" # the API itself was created by hand, outside Terraform

  # From Vercel: Project > Settings > Domains
  vercel_apex_ip   = "216.198.79.1"
  vercel_www_cname = "fad149df026fcc5e.vercel-dns-017.com."
}

# ---- HTTPS certificate for the API ----

resource "aws_acm_certificate" "api" {
  domain_name       = local.api_domain
  validation_method = "DNS"

  lifecycle {
    create_before_destroy = true
  }
}

# Proves to AWS that we own the domain
resource "aws_route53_record" "api_cert_validation" {
  for_each = {
    for option in aws_acm_certificate.api.domain_validation_options :
    option.domain_name => option
  }

  zone_id = local.zone_id
  name    = each.value.resource_record_name
  type    = each.value.resource_record_type
  records = [each.value.resource_record_value]
  ttl     = 300
}

# Waits until the certificate has been issued
resource "aws_acm_certificate_validation" "api" {
  certificate_arn         = aws_acm_certificate.api.arn
  validation_record_fqdns = [for record in aws_route53_record.api_cert_validation : record.fqdn]
}

# ---- api.eu-soccer.com -> API Gateway ----

resource "aws_apigatewayv2_domain_name" "api" {
  domain_name = local.api_domain

  domain_name_configuration {
    certificate_arn = aws_acm_certificate_validation.api.certificate_arn
    endpoint_type   = "REGIONAL"
    security_policy = "TLS_1_2"
  }
}

resource "aws_apigatewayv2_api_mapping" "api" {
  api_id      = local.api_id
  domain_name = aws_apigatewayv2_domain_name.api.id
  stage       = "$default"
}

resource "aws_route53_record" "api" {
  zone_id = local.zone_id
  name    = local.api_domain
  type    = "A"

  alias {
    name                   = aws_apigatewayv2_domain_name.api.domain_name_configuration[0].target_domain_name
    zone_id                = aws_apigatewayv2_domain_name.api.domain_name_configuration[0].hosted_zone_id
    evaluate_target_health = false
  }
}

# ---- eu-soccer.com and www -> Vercel ----

resource "aws_route53_record" "apex" {
  zone_id = local.zone_id
  name    = local.domain
  type    = "A"
  ttl     = 300
  records = [local.vercel_apex_ip]
}

resource "aws_route53_record" "www" {
  zone_id = local.zone_id
  name    = "www.${local.domain}"
  type    = "CNAME"
  ttl     = 300
  records = [local.vercel_www_cname]
}