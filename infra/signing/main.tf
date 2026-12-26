# The key that signs approvals and test results. The private half never leaves Cloud KMS.
variable "region" {
  type = string
}

variable "signers" {
  type        = map(string)
  description = "Service account email of each program."
}

resource "google_kms_key_ring" "factory" {
  name     = "factory"
  location = var.region
}

resource "google_kms_crypto_key" "records" {
  name     = "records"
  key_ring = google_kms_key_ring.factory.id
  purpose  = "ASYMMETRIC_SIGN"

  version_template {
    algorithm        = "EC_SIGN_P256_SHA256"
    protection_level = "SOFTWARE"
  }

  # Losing the key makes every signed record impossible to check.
  lifecycle {
    prevent_destroy = true
  }
}

resource "google_kms_crypto_key_iam_member" "signer" {
  for_each      = var.signers
  crypto_key_id = google_kms_crypto_key.records.id
  role          = "roles/cloudkms.signerVerifier"
  member        = "serviceAccount:${each.value}"
}

output "key_version" {
  value = "${google_kms_crypto_key.records.id}/cryptoKeyVersions/1"
}
