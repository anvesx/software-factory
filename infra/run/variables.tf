# What the root hands to the two services.
variable "region" {
  type = string
}

variable "domain" {
  type = string
}

variable "image" {
  type = string
}

variable "accounts" {
  type = map(string)
}

variable "subnet_id" {
  type = string
}

variable "database" {
  type = object({ host = string, name = string, users = map(string) })
}

variable "secret_ids" {
  type = map(string)
}

variable "signing_key" {
  type = string
}
