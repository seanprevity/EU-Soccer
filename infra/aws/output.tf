output "github_deploy_role_arn" {
  description = "Put this in the deploy workflow"
  value       = aws_iam_role.github_deploy_ec2.arn
}