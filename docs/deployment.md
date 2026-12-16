# Deployment

Three deploys, all to Firebase Hosting:

```mermaid
flowchart LR
    PR["a pull request's branch"] -- "make deploy-preview, by whoever pushed" --> Preview["a preview channel<br/>in the Development project"]
    Dev["a merge into dev"] -- "deploy-development.yml" --> DevSite["the Development project's site"]
    Tag["a pushed final tag X.Y.Z"] -- "deploy-production.yml" --> Prod["laug.ga<br/>(the production project)"]
```

|          | `make deploy-preview`                                                            | `deploy-development.yml` (`make deploy-development` by hand) | `deploy-production.yml`           |
| -------- | -------------------------------------------------------------------------------- | ------------------------------------------------------------ | --------------------------------- |
| What     | a Hosting preview channel: a complete copy of the site on its own URL, for a pull request | the Development project's own site, serving the latest `dev` | `laug.ga`                         |
| Build    | development                                                                      | development                                                  | production, then `make test-unit` |
| URL      | `https://laugga-development--<channel>-<hash>.web.app`, printed as `Channel URL` | `https://laugga-development.web.app`                         | `https://laug.ga`                 |
| Lifetime | 30 days after the last deploy                                                    | until the next merge                                         | until the next final tag          |

The Development project is **`laugga-development`** (number `656901280286`),
the Laugga Domain's; production is **`laugga-45434`** (number `1095622935123`),
which serves laug.ga, a named exception to the Domain's project naming
(OPS-72). Neither `firebase.json` nor the `make` deploys name a Hosting site, so
each deploys to the default site of its project.

## A preview per pull request

- **One channel per task.** `make deploy-preview` names the channel from the task id in
  the branch: the full version without its `+<sha>`, lowercased, so
  `LAU-12+a1b2c3d` deploys to `lau-12`. A later push replaces the build behind
  the same link.
- **It refuses before building**: on a dirty tree or unpushed commits, through
  `check-deployable`, a prerequisite of all three deploys; while the Development project's
  id is the placeholder; and on a host with no `firebase` CLI. So what it
  publishes is always a commit that exists on GitHub. Push first.
- **`make version` prints what this checkout builds**, as `LANE`, `VERSION`,
  `BUILD_NUMBER`, `FULL_VERSION` and `COMMIT` lines: it is how anything outside
  the repository asks, and what the channel name is taken from.
  `make deploy-info` prints the projects the deploys use.
- **CI never runs it.** It is run by whoever pushed the commit, with
  `npm i -g firebase-tools` and `firebase login` done once, as an account that
  can deploy Hosting in the Development project.

## How the workflows sign in

Neither stores a credential or reads a secret. Each hands the run's own GitHub
OIDC token to a Workload Identity provider and gets back a short-lived
credential as the service account `github-deploy`. The step runs after the
build, so the deploy is the only step with a credential. `deploy-development.yml`'s provider accepts a run on `dev` only, and
`deploy-production.yml`'s a run on a tag only, so neither sign-in can be tried
from a branch or a pull request.

## What has to exist on Google's side

The workflow only uses the sign-in: nothing in this repository makes it. In the
Development project, and again in the production one:

- **For the project, once**: an identity pool `github` with an OIDC provider `github`,
  which accepts GitHub's tokens from this organisation's repositories alone, and only
  for a run on `dev`, or on a tag in the production project; and a service
  account `github-deploy`, with no key;
- **For what is deployed**: that account's role, `roles/firebasehosting.admin`;
- **For each repository**: a `roles/iam.workloadIdentityUser` binding on that account which
  names the repository.

**Every repository that deploys to a project shares its account.** So the first may
be there already, from another repository, and the other two still missing: the
deploy then fails to sign in.

Both projects have all three for this repository: the Deploy of `dev` on 1
December 2026 and the Deploy production of `0.2.0` on 22 October 2026 signed in
with the two values each workflow names today. Its bindings are:

```sh
gcloud iam service-accounts add-iam-policy-binding github-deploy@laugga-development.iam.gserviceaccount.com --project laugga-development --role roles/iam.workloadIdentityUser --member "principalSet://iam.googleapis.com/projects/656901280286/locations/global/workloadIdentityPools/github/attribute.repository/laugga/laugga-web"
gcloud iam service-accounts add-iam-policy-binding github-deploy@laugga-45434.iam.gserviceaccount.com --project laugga-45434 --role roles/iam.workloadIdentityUser --member "principalSet://iam.googleapis.com/projects/1095622935123/locations/global/workloadIdentityPools/github/attribute.repository/laugga/laugga-web"
```

`ops firebase-app plan <checkout> laugga-web`, in `laugga/ops`, reads both
ends, and prints the commands that make what is missing.

## Where the Firebase ids are

| Where                                                          | What                                                                                                |
| -------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| `make/deploy.mk` → `FIREBASE_PROJECT`                          | the Development project's ID                                                                        |
| `make/deploy.mk` → `FIREBASE_PRODUCTION_PROJECT`               | the production project's ID, which `make deploy-production` deploys to                             |
| `.firebaserc` → `default`, `development`                       | the Development project's ID, so a `firebase` command given no `--project` never reaches production |
| `.firebaserc` → `production`                                   | the production project's ID, for a `firebase` command run by hand                                   |
| `deploy-development.yml` → `WORKLOAD_IDENTITY_PROVIDER`, `SERVICE_ACCOUNT` | the Development project's number and ID                                                             |
| `deploy-production.yml` → the same two                         | the production project's number and ID                                                              |
