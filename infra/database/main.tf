# Cloud SQL Postgres with a private address only. Programs sign in with IAM, so there is no password.
variable "region" {
  type = string
}

variable "network_id" {
  type = string
}

variable "users" {
  type        = map(string)
  description = "Service account email of each program."
}

resource "google_sql_database_instance" "factory" {
  name             = "factory"
  region           = var.region
  database_version = "POSTGRES_17"

  settings {
    # Without this, Postgres 16 and later default to Enterprise Plus, which has no small tier.
    edition           = "ENTERPRISE"
    tier              = "db-f1-micro"
    availability_type = "ZONAL"
    disk_size         = 10

    # Private address, encrypted, and Google sign-in below: a client certificate would add nothing.
    # nosemgrep: gcp-sql-database-require-ssl
    ip_configuration {
      ipv4_enabled    = false
      private_network = var.network_id
      # nosemgrep: gcp-sql-database-ssl-insecure-value-postgres-mysql
      ssl_mode = "ENCRYPTED_ONLY"
    }

    backup_configuration {
      enabled = true
    }

    database_flags {
      name  = "cloudsql.iam_authentication"
      value = "on"
    }
  }
}

resource "google_sql_database" "factory" {
  name     = "factory"
  instance = google_sql_database_instance.factory.name
}

resource "google_sql_user" "program" {
  for_each = var.users
  instance = google_sql_database_instance.factory.name
  type     = "CLOUD_IAM_SERVICE_ACCOUNT"
  name     = trimsuffix(each.value, ".gserviceaccount.com")
}

output "settings" {
  value = {
    host  = google_sql_database_instance.factory.private_ip_address
    name  = google_sql_database.factory.name
    users = { for program, user in google_sql_user.program : program => user.name }
  }
}
