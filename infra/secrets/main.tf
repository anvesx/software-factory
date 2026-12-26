# Empty secrets. A person adds each value later, so no value is ever in a file or in Terraform state.
variable "readers" {
  type        = map(string)
  description = "Service account email of each program."
}

locals {
  # Each secret and the one program that may read it.
  secrets = {
    "google-client-secret" = "web"
    "github-token"         = "runner"
  }
}

resource "google_secret_manager_secret" "factory" {
  for_each  = local.secrets
  secret_id = "factory-${each.key}"

  replication {
    auto {}
  }
}

resource "google_secret_manager_secret_iam_member" "reader" {
  for_each  = local.secrets
  secret_id = google_secret_manager_secret.factory[each.key].id
  role      = "roles/secretmanager.secretAccessor"
  member    = "serviceAccount:${var.readers[each.value]}"
}

output "ids" {
  value = { for name, secret in google_secret_manager_secret.factory : name => secret.secret_id }
}
