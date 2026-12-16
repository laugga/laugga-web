# Deployment

Three deploys, all to Firebase Hosting:

```mermaid
flowchart LR
    PR["a pull request's branch"] -- "make deploy-preview, by whoever pushed" --> Preview["a preview channel<br/>in the Development project"]
    Dev["a merge into dev"] -- "deploy-development.yml" --> DevSite["the Development project's site"]
    Tag["a pushed final tag X.Y.Z"] -- "deploy-production.yml" --> Prod["the production project's site"]
```

|          | `make deploy-preview`                                                                     | `deploy-development.yml` (`make deploy-development` by hand)             | `deploy-production.yml`                       |
| -------- | ----------------------------------------------------------------------------------------- | ------------------------------------------------------------ | --------------------------------------------- |
| What     | a Hosting preview channel: a complete copy of the site on its own URL, for a pull request | the Development project's own site, serving the latest `dev` | the production site                           |
| Build    | `make build ENVIRONMENT=development`                                                      | `make build ENVIRONMENT=development`                         | `make build test-unit ENVIRONMENT=production` |
| URL      | `https://<project id>--<channel>-<hash>.web.app`, printed as `Channel URL`                | `https://<project id>.web.app`                               | the production project's domain               |
| Lifetime | 30 days after the last deploy                                                             | until the next merge                                         | until the next final tag                      |

**Nothing deploys until the repository has its projects.** While the
project id a deploy uses is `REPLACE-ME`, that `make` deploy refuses; while
`deploy-development.yml`'s two values are, a run warns and deploys nothing; while
`deploy-production.yml`'s are, a final tag's run fails.

## A preview per pull request

- **One channel per task.** `make deploy-preview` names the channel from the task id in
  the branch: the full version without its `+<sha>`, lowercased, so
  `LM-611+a1b2c3d` deploys to `lm-611`. A later push replaces the build behind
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

## Where the Firebase ids are

| Where                                                          | What                                                                                                |
| -------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| `make/deploy.mk` → `FIREBASE_PROJECT`                          | the Development project's ID                                                                        |
| `make/deploy.mk` → `FIREBASE_PRODUCTION_PROJECT`               | the production project's ID, which `make deploy-production` deploys to                             |
| `.firebaserc` → `default`, `development`                       | the Development project's ID, so a `firebase` command given no `--project` never reaches production |
| `.firebaserc` → `production`                                   | the production project's ID, for a `firebase` command run by hand                                   |
| `deploy-development.yml` → `WORKLOAD_IDENTITY_PROVIDER`, `SERVICE_ACCOUNT` | the Development project's number and ID                                                             |
| `deploy-production.yml` → the same two                         | the production project's number and ID                                                              |
