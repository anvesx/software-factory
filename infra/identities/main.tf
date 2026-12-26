# One service account per program. Rights on a single secret or key are given where it is made.
variable "project_id" {
  type = string
}

locals {
  programs = toset(["web", "runner"])
  # Connect to Cloud SQL, and sign in to it as yourself instead of with a password.
  database_roles = toset(["roles/cloudsql.client", "roles/cloudsql.instanceUser"])
}

resource "google_service_account" "program" {
  for_each     = local.programs
  account_id   = "factory-${each.key}"
  display_name = "Factory ${each.key}"
}

resource "google_project_iam_member" "database" {
  for_each = {
    for pair in setproduct(local.programs, local.database_roles) :
    "${pair[0]} ${pair[1]}" => { program = pair[0], role = pair[1] }
  }
  project = var.project_id
  role    = each.value.role
  member  = "serviceAccount:${google_service_account.program[each.value.program].email}"
}

output "emails" {
  value = { for name, account in google_service_account.program : name => account.email }
}
