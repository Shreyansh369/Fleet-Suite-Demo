# Fleet Suite Demo — rules for every session in this repository

This repository, `Fleet-Suite-Demo`, deploys the **public sales demo** of
Fleet Suite. It holds **no application source**. It pins one released tag
of the private product repository `Shreyansh369/Fleet-Suite-Production`
(the tag is in `product-version`), builds that tag with demo
configuration, deploys it to the one demo Firebase project, and resets
the demo data on a schedule.

The product's side of the arrangement is its `docs/demo-integration.md`
**at the pinned tag**. Read it there; do not assume. If it differs from
anything here, follow it and tell the owner what differs.

## First, at the start of every session

Run `node scripts/install-git-guards.mjs` before any other git command,
and confirm it prints "Installed pre-push guard in …" and "Remote OK" for
every remote. `cat "$(git rev-parse --git-path hooks)/pre-push"` must show
`# fleet-suite-demo-git-guard`.

## 1. Do not touch the original client application

- Never clone, fetch, open, `cd` into, add as a remote, or push to
  `github.com/Shreyansh369/advance-auto-rentals`, or any URL or folder
  containing `advance-auto-rentals`.
- Never interact with Vercel. The demo is hosted on Firebase Hosting only.
- Never run any command against the client's Firebase project.

## 2. Never write to Fleet-Suite-Production

- Read it only at the pinned tag: in CI through the **read-only deploy
  key** (`PRODUCT_REPO_DEPLOY_KEY`), locally through a temporary HTTPS
  clone in `.tmp/product-<tag>` that the scripts delete afterwards.
- Never push to it, open PRs on it, modify files in a checkout of it, or
  copy its source files into this repository.
- If a product change is needed, write it up as a request for the
  Fleet-Suite-Production session instead.

## 3. Git discipline

- Before every git command run `git rev-parse --show-toplevel` and
  `git remote -v`. Stop if the top level is not this repository, or if any
  remote does not resolve to `Shreyansh369/Fleet-Suite-Demo` (HTTPS with or
  without `.git`, SSH, or a local Git proxy URL ending in that path;
  case-insensitive). The pre-push hook enforces this and also refuses any
  URL containing `advance-auto-rentals` or `Fleet-Suite-Production`.
- No force-push, ever, and no deleting remote branches (the hook refuses
  both). Never rewrite, amend or rebase pushed history.
- Push only when the owner says "push". Before the first push, run
  `git ls-remote origin`; if the remote already has commits, stop.
- If the environment allows only one designated session branch, commit
  there and open PRs from it into `main`. Every change reaches `main`
  through a PR.

## 4. Exactly one Firebase project

- This repository deploys to and seeds exactly one project: the demo
  project. Its sha256 (of the trimmed, lower-case id) is in
  `config/demo-project.sha256`. The plain id is never committed: it lives
  in the GitHub secret `FIREBASE_PROJECT_ID` and in the gitignored
  `config/demo.env.local` only.
- Every deploy, seed, reset and verify first runs
  `node scripts/check-target.mjs` (the hash must match), then the
  product's own guard (`pnpm build:check -- --project <id> --confirm <id>
  --mode demo` before a deploy; `demo:seed` and `demo:verify` run it
  themselves), which rejects the client's project and every forbidden id.
- Every Firebase CLI command passes `--project <id>` explicitly. Never
  `firebase use`, never rely on `.firebaserc`.

## 5. Approval before any real-project action

- Never deploy, seed or reset the real demo project until the owner says
  "deploy" or "seed" after seeing the exact command. Always show a dry run
  first.
- Cloud sessions have no Firebase or Google login and cannot reach the
  real project. Test every script against the local emulators with a
  `demo-` project id; give the owner the exact Windows Command Prompt
  commands for the real project and wait for the results.
- Never deploy `storage` or `functions`. Deploys use
  `--only firestore:rules,firestore:indexes,hosting` or a subset.

## 6. No secrets in git

No passwords, service-account JSON, SSH private keys, ADC files or
`.env*.local` files. Local runs authenticate with Google Cloud CLI
Application Default Credentials (`gcloud auth application-default login`);
no service-account key files, locally or in CI (CI uses Workload Identity
Federation). If WIF cannot be set up, stop and propose options; never
switch silently to a long-lived key. Run gitleaks before every push.

## 7. Public repository: nothing secret in a PR run or a log

Fleet-Suite-Demo is **public** (free Actions minutes for the scheduled
reset). Anyone can open a pull request, and a `pull_request` workflow runs
the PR's own code. Therefore:

- **Never use `pull_request_target`**, in any workflow or action.
- A workflow triggered by `pull_request` references **no secret**, no
  `environment:`, no `id-token`, and has `permissions: contents: read`
  only. Checks that need a secret (verify-pin needs the read-only deploy
  key) run on `push` to this repository's own branches instead; forks
  cannot push here, and the result still shows on the PR.
- Secrets reach a workflow **only** as `${{ secrets.NAME }}`, as the whole
  value of an `env:` or `with:` entry, so GitHub masks them. Never inline a
  secret in a `run:` script.
- **No script or workflow echoes environment values, tokens, passwords or
  credential/ADC paths.** No `set -x`, no `printenv`, no bare `env`; `echo`
  only writes computed values to `$GITHUB_OUTPUT`. Scripts may print the
  project id, the ADC account and quota project (the owner asked for
  those), and the commands they run (which never carry secrets).
- `tests/workflows.test.mjs` enforces these rules; never weaken it.
- The `demo` environment is restricted to `main`, and fork PR workflows
  need approval (docs/setup.md, E0).

## 8. Synthetic data only

All demo data comes from the product's synthetic generator
(`pnpm demo:seed`). Never add real names, phone numbers, licence numbers
or photos.

## 9. Free tiers only

The demo runs on Firebase Spark and Cloudinary Free, with no billing
attached. If something needs billing, stop and explain the problem, a
free-tier alternative, a paid alternative and the trade-off.

## Decisions already made by the owner

- Demo project: the one whose hash is in `config/demo-project.sha256`,
  served on its default `web.app` domain.
- App Check is **off** for the demo. The product supports reCAPTCHA
  Enterprise only; one optional variable `RECAPTCHA_ENTERPRISE_SITE_KEY`
  stays, empty. A bot can exhaust the daily Spark quota; the remedy is to
  wait for the quota reset (docs/runbook.md).
- The demo password is public by design: `DEMO_ADMIN_PASSWORD`,
  `DEMO_OPS_PASSWORD` and `NEXT_PUBLIC_DEMO_PASSWORD_HINT` hold the same
  value. Rotating it means changing all three, rebuilding, redeploying,
  then resetting.
- The repository stays public. CI reaches Google only through Workload
  Identity Federation bound to repository id 1494231306 and environment
  `demo`; the deployer service account has the six roles in docs/setup.md
  (F3), Service Usage Consumer included.
- pnpm script arguments follow `--`: `pnpm demo:seed -- --project <id> …`.
- `pnpm build:check` is the product guard before a deploy.

## Engineering

- The owner's machine runs Windows: every script is a Node `.mjs` file,
  never bash, and works from Command Prompt. Scripts fail fast on any
  error and never modify files inside the product checkout.
- Write comments generously and keep scripts explicit. Never weaken, skip
  or delete a test to get a green run; if a test is wrong, explain and ask.
- Add no paid services, Cloud Functions, Firebase Storage or billing.

## Useful commands

```bash
node scripts/install-git-guards.mjs            # once per clone
node --test                                     # this repository's tests
node scripts/check-target.mjs --project <id>    # is this the demo project?

# Rehearse against the emulators (no Google login; "demo-" ids only):
node scripts/local-emulators.mjs                # terminal 1, until Ctrl+C
node scripts/local-seed.mjs --init-demo --apply --emulator --env <emulator env file>
node scripts/local-reset.mjs --apply --emulator --env <emulator env file>
node scripts/local-build.mjs --emulator --env <emulator env file>
node scripts/local-deploy.mjs --dry-run --env <env file>   # builds and guards; never deploys
```

Commands against the real demo project (`local-seed`/`local-reset` with
`--apply`, `local-deploy` without `--dry-run`, `local-offline`) are run by
the owner only, on their machine, after seeing the dry run.
