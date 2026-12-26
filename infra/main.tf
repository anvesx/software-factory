# The root: the settings a person must give, and how the parts connect.
terraform {
  required_version = ">= 1.9"
  required_providers {
    google = {
      source  = "hashicorp/google"
      version = "~> 7.0"
    }
  }
}

provider "google" {
  project = var.project_id
  region  = var.region
}

resource "google_project_service" "api" {
  for_each = toset([
    "cloudkms", "compute", "iam", "run", "secretmanager", "servicenetworking", "sqladmin",
  ])
  service            = "${each.key}.googleapis.com"
  disable_on_destroy = false
}

module "network" {
  source     = "./network"
  region     = var.region
  depends_on = [google_project_service.api]
}

module "identities" {
  source     = "./identities"
  project_id = var.project_id
  depends_on = [google_project_service.api]
}

module "database" {
  source     = "./database"
  region     = var.region
  network_id = module.network.network_id
  users      = module.identities.emails
  depends_on = [module.network]
}

module "secrets" {
  source     = "./secrets"
  readers    = module.identities.emails
  depends_on = [google_project_service.api]
}

module "signing" {
  source     = "./signing"
  region     = var.region
  signers    = module.identities.emails
  depends_on = [google_project_service.api]
}

module "run" {
  source      = "./run"
  region      = var.region
  domain      = var.domain
  image       = var.image
  accounts    = module.identities.emails
  subnet_id   = module.network.subnet_id
  database    = module.database.settings
  secret_ids  = module.secrets.ids
  signing_key = module.signing.key_version
  depends_on  = [module.identities, module.database, module.secrets, module.signing]
}
