terraform {
  cloud {
    organization = "seanprevity"

    workspaces {
      name = "epl-aws"
    }
  }

  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 6.0"
    }
  }
}

provider "aws" {
  region = "us-east-2"

  default_tags {
    tags = {
      Project   = "eu-soccer"
      ManagedBy = "terraform"
    }
  }
}