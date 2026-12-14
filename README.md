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
See `docs/updating.md` (written in phase D1).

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
CLAUDE.md                  rules for every session (read first)
README.md                  this file
product-version            the pinned Fleet-Suite-Production tag
package.json               no dependencies; `node --test` runs the tests
config/
  demo-project.sha256      sha256 of the demo Firebase project id (never the id)
  demo.env.example         every non-secret variable, with placeholders
  demo.env.local           (gitignored) the real values, on the owner's machine
scripts/
  install-git-guards.mjs   installs the pre-push guard (run once per clone)
  git-guard/check-push.mjs the guard: Fleet-Suite-Demo only, no force-push
tests/                     node:test tests for the scripts
```

Added in phase D1: `scripts/check-target.mjs`, `fetch-product.mjs`,
`local-build.mjs`, `local-deploy.mjs`, `local-seed.mjs`,
`local-reset.mjs`; the workflows `verify-pin.yml`, `deploy-demo.yml`,
`reset-demo.yml`; and `docs/` (setup, runbook, updating, acceptance,
prospect access).

## First steps on a new clone (Windows Command Prompt)

```bat
cd %USERPROFILE%\work\Fleet-Suite-Demo
node scripts\install-git-guards.mjs
node --test
```

Requires Node.js 22 and Git for Windows.
