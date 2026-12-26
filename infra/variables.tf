# What a person must give. None has a default, so nothing is created by accident.
variable "project_id" {
  type        = string
  description = "Google Cloud project that holds everything."
}

variable "region" {
  type        = string
  description = "Region for every regional resource."
}

variable "domain" {
  type        = string
  description = "Host name people open the console on, without https://."
}

variable "image" {
  type        = string
  description = "Full name of the image built from infra/Dockerfile."
}
