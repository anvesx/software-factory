# The web server and the runner on Cloud Run. Neither one is open to the public.
locals {
  programs = {
    web = {
      ingress   = "INGRESS_TRAFFIC_INTERNAL_LOAD_BALANCER"
      min       = 0
      max       = 2
      always_on = false
      secret    = { FACTORY_GOOGLE_CLIENT_SECRET = "google-client-secret" }
    }
    # The runner ticks every second: exactly one copy, with its processor never paused.
    runner = {
      ingress   = "INGRESS_TRAFFIC_INTERNAL_ONLY"
      min       = 1
      max       = 1
      always_on = true
      secret    = { FACTORY_GITHUB_TOKEN = "github-token" }
    }
  }
}

resource "google_cloud_run_v2_service" "program" {
  for_each = local.programs
  name     = "factory-${each.key}"
  location = var.region
  ingress  = each.value.ingress

  template {
    service_account = var.accounts[each.key]

    scaling {
      min_instance_count = each.value.min
      max_instance_count = each.value.max
    }

    vpc_access {
      egress = "PRIVATE_RANGES_ONLY"
      network_interfaces {
        subnetwork = var.subnet_id
      }
    }

    containers {
      image = var.image
      resources {
        limits   = { cpu = "1", memory = "512Mi" }
        cpu_idle = !each.value.always_on
      }
      dynamic "env" {
        for_each = {
          FACTORY_ORIGIN        = "https://${var.domain}"
          FACTORY_DATABASE_HOST = var.database.host
          FACTORY_DATABASE_NAME = var.database.name
          FACTORY_DATABASE_USER = var.database.users[each.key]
          FACTORY_SIGNING_KEY   = var.signing_key
        }
        content {
          name  = env.key
          value = env.value
        }
      }
      dynamic "env" {
        for_each = each.value.secret
        content {
          name = env.key
          value_source {
            secret_key_ref {
              secret  = var.secret_ids[env.value]
              version = "latest"
            }
          }
        }
      }
    }
  }
}
