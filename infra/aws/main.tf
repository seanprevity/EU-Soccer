data "aws_caller_identity" "current" {}
data "aws_region" "current" {}

locals {
  account_id    = data.aws_caller_identity.current.account_id
  region        = data.aws_region.current.region
  instance_arn  = "arn:aws:ec2:${local.region}:${local.account_id}:instance/${var.instance_id}"
  boundary_arn  = "arn:aws:iam::${local.account_id}:policy/github-deploy-boundary"
  run_shell_doc = "arn:aws:ssm:${local.region}::document/AWS-RunShellScript"
}

# ---- Let AWS trust GitHub Actions' OIDC tokens ----

resource "aws_iam_openid_connect_provider" "github" {
  url            = "https://token.actions.githubusercontent.com"
  client_id_list = ["sts.amazonaws.com"]
}

# ---- Role the deploy job assumes ----

# Only workflow runs in this repo, deploying to the production environment, may assume it
data "aws_iam_policy_document" "github_deploy_trust" {
  statement {
    effect  = "Allow"
    actions = ["sts:AssumeRoleWithWebIdentity"]

    principals {
      type        = "Federated"
      identifiers = [aws_iam_openid_connect_provider.github.arn]
    }

    condition {
      test     = "StringEquals"
      variable = "token.actions.githubusercontent.com:aud"
      values   = ["sts.amazonaws.com"]
    }

    condition {
      test     = "StringEquals"
      variable = "token.actions.githubusercontent.com:sub"
      values   = ["repo:${var.github_repository}:environment:${var.github_environment}"]
    }
  }
}

resource "aws_iam_role" "github_deploy_ec2" {
  name                 = "github-deploy-ec2"
  description          = "Assumed by GitHub Actions to deploy the app to EC2 through SSM"
  assume_role_policy   = data.aws_iam_policy_document.github_deploy_trust.json
  permissions_boundary = local.boundary_arn
  max_session_duration = 3600
}

# Run the AWS "run shell script" command on this one instance, and read the result
data "aws_iam_policy_document" "github_deploy_permissions" {
  statement {
    sid       = "RunDeployOnTheInstance"
    effect    = "Allow"
    actions   = ["ssm:SendCommand"]
    resources = [local.instance_arn, local.run_shell_doc]
  }

  statement {
    sid    = "ReadCommandResults"
    effect = "Allow"
    actions = [
      "ssm:GetCommandInvocation",
      "ssm:ListCommandInvocations",
    ]
    resources = ["*"]
  }
}

resource "aws_iam_role_policy" "github_deploy_ec2" {
  name   = "deploy-via-ssm"
  role   = aws_iam_role.github_deploy_ec2.id
  policy = data.aws_iam_policy_document.github_deploy_permissions.json
}