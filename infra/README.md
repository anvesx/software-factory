# The factory on Google Cloud

Written and validated, never planned or applied. There is no cloud access yet.

## The parts

| Folder | What it is for | Rough cost per month |
|---|---|---|
| `network` | Private network between the programs and the database | No charge for the network itself |
| `database` | Cloud SQL Postgres, private address, IAM sign-in | $9.40: `db-f1-micro` $7.67, 10 GiB SSD $1.70. Backups extra |
| `secrets` | Secret Manager: Google client secret, GitHub token | $0: two versions, six are free |
| `signing` | Cloud KMS key that signs approvals and test results | $0.06, plus $0.03 per 10,000 signatures |
| `run` | Cloud Run: web server, runner | Runner about $45 (1 vCPU, 512 MiB, always on). Web near $0 at low use |
| `identities` | One service account for the web server, one for the runner | $0 |

Total: about $55 a month before traffic. These are us-central1 list prices read on 2026-12-26:
[Cloud SQL](https://cloud.google.com/sql/pricing), [Cloud Run](https://cloud.google.com/run/pricing),
[Secret Manager](https://cloud.google.com/secret-manager/pricing),
[Cloud KMS](https://cloud.google.com/kms/pricing). `db-f1-micro` has no SLA: it is a test size.

## Check it

Keep Terraform's downloads outside this folder, or the gate reads them.

```sh
export TF_DATA_DIR="$(mktemp -d)"
terraform -chdir=infra init -backend=false -lockfile=readonly
terraform -chdir=infra validate
terraform -chdir=infra fmt -check -recursive
```

## Missing before it can run

- The job that runs agents, its service account and its model keys.
- The KMS signer: the `Signer` port has no Cloud KMS connector.
- Model Armor: nothing screens text in the cloud.
- Start files for the web server and the runner. The image fails on purpose until they exist.
- Code that reads the `FACTORY_*` settings and signs in to Cloud SQL with an IAM token.
- The runner listens on no port, and a Cloud Run service must. Give it one, or use a worker pool.
- A load balancer, certificate and DNS record for `domain`, and permission for browsers to call `web`.
  `domain` only sets `FACTORY_ORIGIN` today.
- A place to push the image, and a remote place for Terraform state.

## When access is given

1. Choose the state backend.
2. Create the secrets first, then add a value to each by hand. A service does not start without one.
3. Grant both database users rights on the `factory` database. IAM sign-in alone gives none.
4. Set `project_id`, `region`, `domain` and `image`. None has a default.
