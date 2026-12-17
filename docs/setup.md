# One-time setup

Everything here is done by the owner, by hand, once. Claude Code sessions
have no Firebase, Google or GitHub-settings access and never do these steps.

| Part | What | Needed before |
|---|---|---|
| A | Your Windows machine | D3 (first deploy) |
| B | Firebase demo project | D3 |
| C | Application Default Credentials (for the seed) | D3 |
| D | Cloudinary Free (demo account) | D3 |
| E | GitHub: deploy key, `demo` environment, branch protection | D4 (automation) |
| F | Workload Identity Federation (CI → Google, no keys) | D4 |
| G | Switching the automation on | D4, last |

All commands are for **Windows Command Prompt** (`cmd.exe`), not
PowerShell. Paste one block at a time.

**Status (2026-12-15):** A–D done (D3); E0–E3, F and G done, and D4
complete: every workflow has run once successfully (`docs/acceptance.md`,
"Automation (D4)").

The demo project id is `fleet-suite-demo`, served at
`https://fleet-suite-demo.web.app`. Nothing here needs a billing account; if
any console asks you to add one or to "upgrade", stop and tell the session.

---

## A. Your machine (before D3)

Install, accepting the defaults:

1. **Node.js 22 LTS** (nodejs.org; the product needs `>=22 <25`).
2. **Git for Windows** (git-scm.com). It brings Git Credential Manager, which
   the scripts use to read the private product repository with your own
   GitHub login.
3. **pnpm**: `npm install --global pnpm@11.19.0`
   (pnpm switches itself to the product's pinned version automatically).
4. **Google Cloud CLI** (cloud.google.com/sdk → Windows installer). Only for
   Application Default Credentials (part C) and, in D4, for part F.
5. *(Optional)* **Java 21** (Temurin), only to rehearse a seed on the local
   emulators with `scripts\local-emulators.mjs`.

Check:

```bat
node --version
git --version
pnpm --version
gcloud --version
```

Clone this repository and install its git guard:

```bat
mkdir %USERPROFILE%\work
cd /d %USERPROFILE%\work
git clone https://github.com/Shreyansh369/Fleet-Suite-Demo.git
cd Fleet-Suite-Demo
node scripts\install-git-guards.mjs
node --test
```

`install-git-guards` must print `Remote OK: https://github.com/Shreyansh369/Fleet-Suite-Demo`.

Check that your Git login can read the product at the pinned tag (it
clones into `.tmp\`, read-only), then delete the clone:

```bat
node scripts\fetch-product.mjs
node scripts\fetch-product.mjs --clean
```

Create your local configuration from the template (it is gitignored):

```bat
copy config\demo.env.example config\demo.env.local
notepad config\demo.env.local
```

Fill it in as you finish parts B and D. Then check it:

```bat
node scripts\check-target.mjs --env config\demo.env.local
node scripts\check-demo-env.mjs --purpose build --env config\demo.env.local
```

---

## B. Firebase demo project (before D3)

In the [Firebase console](https://console.firebase.google.com), project
**fleet-suite-demo**:

1. **Plan.** Bottom-left shows **Spark**. Do not click Upgrade. In the
   Google Cloud console → Billing, the project must show *no billing
   account*.
2. **Firestore.** Build → Firestore Database → Create database →
   **Standard edition** → location: the region you chose (if undecided,
   `us-east1` suits the dataset's New York time zone; it cannot be changed
   later) → **Start in production mode**. The real rules arrive with the
   first deploy.
3. **Authentication.** Build → Authentication → Get started.
   - Sign-in method → **Email/Password** → enable (leave
     "Email link (passwordless)" off) → Save.
   - Sign-in method → **Google** → enable → choose your support email → Save.
   - Settings → **Authorized domains**: `fleet-suite-demo.web.app` and
     `fleet-suite-demo.firebaseapp.com` must be listed (they are by default).
   - Settings → **User actions** → **Email enumeration protection** → on
     (it is on by default for new projects; check it).
4. **Web app.** Project settings (gear) → General → Your apps → **Add app** →
   Web (`</>`) → nickname `fleet-suite-demo-web` → leave "Also set up Firebase
   Hosting" unticked → Register. Copy from the config shown into
   `config\demo.env.local`:

   | Console field | Variable |
   |---|---|
   | `apiKey` | `NEXT_PUBLIC_FIREBASE_API_KEY` |
   | `authDomain` | `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN` |
   | `messagingSenderId` | `NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID` |
   | `appId` | `NEXT_PUBLIC_FIREBASE_APP_ID` |

   and set `FIREBASE_PROJECT_ID=fleet-suite-demo`. (`projectId`,
   `storageBucket` and `measurementId` are not used.) These values are public:
   they ship in the site's JavaScript.
5. **Hosting.** Build → Hosting → **Get started**, then click through the
   wizard without running its commands (this creates the
   `fleet-suite-demo` site; our scripts do the deploying).
6. **App Check: off** (owner's decision). Do not register an App Check
   provider; leave `NEXT_PUBLIC_RECAPTCHA_ENTERPRISE_SITE_KEY` empty. The
   product supports reCAPTCHA Enterprise only, and App Check cannot be
   enforced on Firestore on Spark anyway (docs/runbook.md, "Quota
   exhaustion").
7. **Do not** enable Storage, Functions, Extensions or billing.

---

## C. Application Default Credentials for the seed (before D3)

The seed uses the Firebase Admin SDK, which signs in with Application
Default Credentials (ADC), not with `firebase login`. Use your own Google
login; **never a service-account key file** (the scripts refuse one).

```bat
gcloud auth application-default login
```

A browser opens: sign in with the Google account that owns
`fleet-suite-demo` and allow access. Then make the demo project the quota
project (Firebase Authentication's admin API refuses user credentials
without one):

```bat
gcloud auth application-default set-quota-project fleet-suite-demo
```

**Check before any seed** (the seed and reset scripts run the same check
themselves, and stop unless it passes):

```bat
node scripts\check-adc.mjs
```

It prints the ADC file, its type, the **quota project** and the **account**,
and must end with `check-adc: these credentials may seed the demo project.`
It refuses a service-account key, an empty or different quota project, and
an expired login.

ADC lives in `%APPDATA%\gcloud\application_default_credentials.json`,
outside this repository. Make sure `GOOGLE_APPLICATION_CREDENTIALS` is not
set (`echo %GOOGLE_APPLICATION_CREDENTIALS%` prints the name back when it is
unset). To sign out later: `gcloud auth application-default revoke`.

The Firebase CLI (used for the deploy) has its own login. `local-deploy.mjs`
shows which account it is logged in as and runs `firebase login` for you if
it is not.

---

## D. Cloudinary Free, demo account (before D3)

In a **separate Cloudinary account for the demo** (never a client's):

1. Note the **cloud name** (Dashboard) → `NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME`.
2. Settings (gear) → **Upload** → **Upload presets** → **Add upload preset**:
   - Preset name: `fleet-suite-demo-unsigned` →
     `NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET`
   - Signing mode: **Unsigned**
   - Asset folder: `fleet-suite-demo` (fixed)
   - **Disallow public ID**: on ("Use filename or externally defined public
     ID" off; "Unique filename" on)
   - Upload control / Media analysis: **Allowed formats** `jpg,png,webp`
   - Transform → **Incoming transformation**: `c_limit,w_1600,h_1600`
     (keeps every stored image within 1600 × 1600)
   - If your console offers a maximum file size for the preset, set it
     (for example 2 MB); the browser already shrinks photos before upload.
   - Save.

The preset name ships in the public JavaScript, so these limits are what
actually binds anyone posting to it directly. Console labels move from time
to time; if one of these options is missing, tell the session which.

---

## E. GitHub (for D4)

### E0. Public-repository hardening (do this first)

Fleet-Suite-Demo is public, so anyone can open a pull request. These three
settings keep its secrets and Google access away from anyone else's code:

**(a) Fork pull requests need your approval.** Settings → Actions →
General → *Approval for running fork pull request workflows from
contributors* → **Require approval for all external contributors** → Save.
(`pr-checks` holds no secrets anyway; this also stops strangers from using
your Actions minutes.)

**(b) The `demo` environment deploys from `main` only.** Settings →
Environments → `demo` (create it as in E2 if it does not exist yet) →
*Deployment branches and tags* → **Selected branches and tags** → Add rule
→ `main`. Only `main` can then reach the deploy credentials, the passwords
and the project id; `deploy-demo` and `reset-demo` run from `main` only.

**(c) Workflow permissions default to read-only.** Settings → Actions →
General → *Workflow permissions* → **Read repository contents and packages
permissions**, and leave *Allow GitHub Actions to create and approve pull
requests* unticked → Save. Each workflow asks for `id-token: write` itself
where it needs it (deploy and reset only).

### E1. Read-only deploy key for the product

On your machine (`-N ""` means no passphrase; the key only ever reads):

```bat
ssh-keygen -t ed25519 -N "" -C "fleet-suite-demo-ci-readonly" -f %USERPROFILE%\fsd-deploy-key
type %USERPROFILE%\fsd-deploy-key.pub
```

1. **Fleet-Suite-Production** → Settings → Deploy keys → **Add deploy key**:
   title `Fleet-Suite-Demo CI (read-only)`, paste the `.pub` line, leave
   **Allow write access unticked** → Add key.
2. Print the private key and copy all of it, including the `BEGIN` and `END`
   lines:

   ```bat
   type %USERPROFILE%\fsd-deploy-key
   ```

   **Fleet-Suite-Demo** → Settings → Secrets and variables → Actions →
   **Repository secrets** → New: name `PRODUCT_REPO_DEPLOY_KEY`, value the
   private key.
3. Delete both files:

   ```bat
   del %USERPROFILE%\fsd-deploy-key %USERPROFILE%\fsd-deploy-key.pub
   ```

### E2. The `demo` environment

Fleet-Suite-Demo → Settings → Environments → **New environment** → `demo`:

- **Deployment branches and tags**: *Selected branches and tags* → `main`
  (E0 b).
- **No required reviewers**: the scheduled reset must run unattended. The
  deploy is gated by the PR review of `product-version` instead.
- **Environment variables** (values are public anyway):

  | Name | Value |
  |---|---|
  | `FIREBASE_API_KEY` | web app `apiKey` |
  | `FIREBASE_AUTH_DOMAIN` | `fleet-suite-demo.firebaseapp.com` |
  | `FIREBASE_MESSAGING_SENDER_ID` | web app `messagingSenderId` |
  | `FIREBASE_APP_ID` | web app `appId` |
  | `CLOUDINARY_CLOUD_NAME` | demo cloud name |
  | `CLOUDINARY_UPLOAD_PRESET` | `fleet-suite-demo-unsigned` |
  | `RECAPTCHA_ENTERPRISE_SITE_KEY` | leave unset (App Check off) |
  | `PRODUCT_NAME` | `Fleet Suite` |
  | `DEMO_ADMIN_EMAIL` | `demo-admin@fleet-suite-demo.example.com` |
  | `DEMO_OPS_EMAIL` | `demo-ops@fleet-suite-demo.example.com` |
  | `DEMO_PASSWORD_HINT` | the shared demo password (same as in `demo.env.local`) |

- **Environment secrets**:

  | Name | Value |
  |---|---|
  | `FIREBASE_PROJECT_ID` | `fleet-suite-demo` |
  | `GCP_WIF_PROVIDER` | from F5 |
  | `GCP_DEPLOYER_SERVICE_ACCOUNT` | from F5 |
  | `DEMO_ADMIN_PASSWORD` | the same shared demo password |
  | `DEMO_OPS_PASSWORD` | the same shared demo password |

  The two password secrets must equal `DEMO_PASSWORD_HINT`, or the one-click
  sign-in signs in with a password that does not work; every workflow checks this
  before seeding (`scripts/check-demo-env.mjs`).

### E3. Protect `main`

Settings → Rules → Rulesets → **New branch ruleset** (or edit the existing
one: this repository's is named `protect-main`), target the default
branch, enforcement **Active**:

- Restrict deletions; Block force pushes.
- Require a pull request before merging, with **0** required approvals
  (the owner merges their own PRs).
- Require status checks to pass: `repo-tests` now; add `verify-pin` after G.
  (`repo-tests` runs on the PR itself; `verify-pin` runs on the push of the
  PR's branch, which must be a branch of this repository, and shows on the
  PR. A PR from a fork never gets `verify-pin`, so it cannot be merged.)

---

## F. Workload Identity Federation (for D4)

GitHub Actions gets short-lived Google credentials for one service account,
only from this repository and only in the `demo` environment. No key file
exists anywhere. IAM and Workload Identity Federation are free and need no
billing account; if any command below asks for billing, **stop** and tell
the session (it will propose options; it will not switch to a key).

Sign the CLI itself in (separate from ADC):

```bat
gcloud auth login
```

**F1. APIs** (free):

```bat
gcloud services enable iam.googleapis.com iamcredentials.googleapis.com sts.googleapis.com --project fleet-suite-demo
```

**F2. Pool and provider**, bound to Fleet-Suite-Demo (repository id
`1494231306`, which survives a rename) and its `demo` environment:

```bat
gcloud iam workload-identity-pools create github-demo --project=fleet-suite-demo --location=global --display-name="GitHub Fleet-Suite-Demo"
```

```bat
gcloud iam workload-identity-pools providers create-oidc fleet-suite-demo-gh --project=fleet-suite-demo --location=global --workload-identity-pool=github-demo --display-name="Fleet-Suite-Demo Actions" --issuer-uri="https://token.actions.githubusercontent.com" --attribute-mapping="google.subject=assertion.sub,attribute.repository=assertion.repository,attribute.repository_id=assertion.repository_id,attribute.environment=assertion.environment" --attribute-condition="assertion.repository_id=='1494231306' && assertion.environment=='demo'"
```

**F3. Deployer service account** and its roles, on the demo project only:

```bat
gcloud iam service-accounts create fleet-suite-demo-deployer --project=fleet-suite-demo --display-name="Fleet Suite demo deployer (GitHub Actions)"
```

```bat
for %R in (roles/firebasehosting.admin roles/firebaserules.admin roles/datastore.indexAdmin roles/datastore.user roles/firebaseauth.admin roles/serviceusage.serviceUsageConsumer) do gcloud projects add-iam-policy-binding fleet-suite-demo --member="serviceAccount:fleet-suite-demo-deployer@fleet-suite-demo.iam.gserviceaccount.com" --role=%R --condition=None
```

| Role | Why |
|---|---|
| Firebase Hosting Admin | deploy the site |
| Firebase Rules Admin | deploy Firestore rules |
| Cloud Datastore Index Admin | deploy Firestore indexes |
| Cloud Datastore User | the seed reads and writes Firestore |
| Firebase Authentication Admin | the seed manages the demo accounts and deletes visitors' |
| Service Usage Consumer | the Firebase CLI checks the project's APIs before deploying |

**F4. Let the pool use the service account** (first get the project number):

```bat
gcloud projects describe fleet-suite-demo --format="value(projectNumber)"
```

Replace `PROJECT_NUMBER` below with that number:

```bat
gcloud iam service-accounts add-iam-policy-binding fleet-suite-demo-deployer@fleet-suite-demo.iam.gserviceaccount.com --project=fleet-suite-demo --role=roles/iam.workloadIdentityUser --member="principalSet://iam.googleapis.com/projects/PROJECT_NUMBER/locations/global/workloadIdentityPools/github-demo/attribute.repository_id/1494231306"
```

**F5. The two secrets** for the `demo` environment (E2):

- `GCP_WIF_PROVIDER` = `projects/PROJECT_NUMBER/locations/global/workloadIdentityPools/github-demo/providers/fleet-suite-demo-gh`
- `GCP_DEPLOYER_SERVICE_ACCOUNT` = `fleet-suite-demo-deployer@fleet-suite-demo.iam.gserviceaccount.com`

---

## G. Switch the automation on (D4, last)

Fleet-Suite-Demo → Settings → Secrets and variables → Actions →
**Variables** (repository, not environment) → New:
`DEMO_AUTOMATION_ENABLED` = `true`.

Until this variable exists, `verify-pin`, `deploy-demo` and `reset-demo`
are skipped (only this repository's own tests run on PRs). Then follow
phase D4: a test PR for `verify-pin`, one manual run each of `deploy-demo`
and `reset-demo`, and check that the 6-hour schedule shows under Actions.
