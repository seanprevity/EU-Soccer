variable "instance_id" {
  type        = string
  description = "EC2 instance that runs the API and workers"
}

variable "github_repository" {
  type    = string
  default = "seanprevity/EU-Soccer"
}

variable "github_environment" {
  type        = string
  default     = "api-production"
  description = "GitHub Environment allowed to deploy (restricted to main in repo settings)"
}