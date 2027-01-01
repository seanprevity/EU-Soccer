terraform {
  required_version = ">= 1.11"

  cloud {
    organization = "seanprevity"

    workspaces {
      name = "epl-grafana"
    }
  }

  required_providers {
    grafana = {
      source  = "grafana/grafana"
      version = "~> 5.3"
    }
  }
}

provider "grafana" {}