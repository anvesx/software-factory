# A private network: the programs and the database talk here and nowhere else.
variable "region" {
  type = string
}

resource "google_compute_network" "factory" {
  name                    = "factory"
  auto_create_subnetworks = false
}

resource "google_compute_subnetwork" "run" {
  name                     = "factory-run"
  region                   = var.region
  network                  = google_compute_network.factory.id
  ip_cidr_range            = "10.10.0.0/24"
  private_ip_google_access = true
}

# Addresses Google uses to give Cloud SQL a private IP inside this network.
resource "google_compute_global_address" "services" {
  name          = "factory-services"
  purpose       = "VPC_PEERING"
  address_type  = "INTERNAL"
  prefix_length = 20
  network       = google_compute_network.factory.id
}

resource "google_service_networking_connection" "services" {
  network                 = google_compute_network.factory.id
  service                 = "servicenetworking.googleapis.com"
  reserved_peering_ranges = [google_compute_global_address.services.name]
}

output "network_id" {
  value      = google_compute_network.factory.id
  depends_on = [google_service_networking_connection.services]
}

output "subnet_id" {
  value = google_compute_subnetwork.run.id
}
