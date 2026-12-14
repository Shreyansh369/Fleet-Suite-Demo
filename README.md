# Fleet Suite Demo

The deployment repository for the **public sales demo** of Fleet Suite,
a white-label vehicle-rental management product.

**No application source code lives here.** The application is in the
private repository `Shreyansh369/Fleet-Suite-Production`. This repository:

1. **pins** one released tag of that repository (`product-version`);
2. **builds** that tag with demo configuration
   (`NEXT_PUBLIC_INSTANCE_MODE=demo`);
3. **deploys** it to the one demo Firebase project (Firebase Hosting,
   Firestore rules and indexes; nothing else);
4. **resets** the demo data with the product's synthetic seed, on a
   schedule, so whatever prospects type is gone within hours.

Everything runs on free tiers: Firebase Spark and Cloudinary Free, no
billing attached.

## How a product update reaches the demo

```
Fleet-Suite-Production            Fleet-Suite-Demo
──────────────────────            ────────────────
new tag vX.Y.Z  ───────────────►  PR changes product-version to vX.Y.Z
                                  verify-pin (CI) builds and tests the tag
                                  owner merges into main
                                  deploy-demo builds, guards, deploys, resets
                                  owner runs docs/acceptance.md
```

The product promises a stable interface for this repository in its
`docs/demo-integration.md`; a change to it comes with a minor version
bump, so moving the pin is always a deliberate, reviewed step.
See `docs/updating.md`.

## Who may change what

| What | Who | How |
|---|---|---|
| The application itself | the Fleet-Suite-Production session / owner | a new tag there; never from here |
| `product-version` (the pin) | the owner | a PR here; merge after `verify-pin` passes |
| Scripts, workflows, docs here | the owner, or a Claude Code session on its session branch | a PR into `main` |
| The demo Firebase project (deploy, seed, reset) | the owner, after seeing the exact command and a dry run; later the `deploy-demo` / `reset-demo` workflows | scripts in `scripts/`, workflows in `.github/workflows/` |
| GitHub `demo` environment, secrets, deploy key, WIF | the owner, in the GitHub and Google Cloud consoles | `docs/setup.md` |

Nothing here may ever write to Fleet-Suite-Production, touch the
original client application, or reach any Firebase project other than
the demo (see `CLAUDE.md`).

## Layout

```
CLAUDE.md                    rules for every session (read first)
README.md                    this file
product-version              the pinned Fleet-Suite-Production tag
package.json                 no dependencies; `node --test` runs the tests
config/
  demo-project.sha256        sha256 of the demo Firebase project id
  demo.env.example           every non-secret variable, with placeholders
  demo.env.local             (gitignored) the real values, on the owner's machine
scripts/                     Node .mjs only, Windows-compatible
  check-target.mjs           sha256(project id) must equal config/demo-project.sha256
  check-adc.mjs              prints the ADC account and quota project; refuses key files
  check-demo-env.mjs         checks the demo configuration (local file or CI variables)
  fetch-product.mjs          clones the pinned tag into .tmp/product-<tag>, read-only
  local-build.mjs            clone → install → demo build → build-info → product guard
  local-deploy.mjs           local-build → guards → shows the deploy → typed id → deploy → smoke test
  local-seed.mjs             --init-demo or --reset; dry run unless --apply
  local-reset.mjs            the same as local-seed --reset
  local-offline.mjs          takes the demo offline (hosting:disable), after the guard
  local-emulators.mjs        local Auth + Firestore emulators, for rehearsals
  smoke.mjs                  checks the live site and its build-info.json
  check-build-info.mjs       checks a build's build-info.json (CI)
  read-pin.mjs               prints the pinned tag (CI)
  install-git-guards.mjs     installs the pre-push guard (once per clone)
  git-guard/check-push.mjs   the guard: Fleet-Suite-Demo only, no force-push
  lib/                       shared helpers
.github/
  workflows/pr-checks.yml    every PR: this repo's tests, no secrets (public repo)
  workflows/verify-pin.yml   pushes to branches here: the product at the pin (verify, demo build)
  workflows/deploy-demo.yml  manual, or a merged pin bump: build, guard, deploy, smoke, reset
  workflows/reset-demo.yml   every 6 hours and manual: reset and verify
  actions/product-setup/     checks out and installs the product at the pin (read-only key)
docs/
  setup.md                   one-time console steps (Firebase, ADC, Cloudinary, GitHub, WIF)
  runbook.md                 resets, passwords, vandalism, quota, offline, rollback
  updating.md                how a new product tag reaches the demo
  acceptance.md              checklist after every pin bump (live demo, roles, uploads, reset, isolation)
tests/                       node:test tests for the scripts
```

The workflows stay switched off until phase D4 (repository variable
`DEMO_AUTOMATION_ENABLED`); until then everything runs from the owner's
machine with the `local-*` scripts. Coming in phase D5:
`docs/prospect-access.md`.

## First steps on a new clone (Windows Command Prompt)

```bat
cd %USERPROFILE%\work\Fleet-Suite-Demo
node scripts\install-git-guards.mjs
node --test
```

Requires Node.js 22 and Git for Windows; `docs/setup.md` lists the rest.
