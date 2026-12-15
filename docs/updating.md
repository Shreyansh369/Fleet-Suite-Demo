# How a new product version reaches the demo

The demo always runs exactly one released tag of Fleet-Suite-Production,
named in `product-version`. Moving it is a reviewed, one-line change here.
Nothing in this repository ever writes to Fleet-Suite-Production.

## The flow

1. **A new tag is created in Fleet-Suite-Production** (by its own session,
   after its own checks), for example `v0.2.0`.

2. **Read what changed for the demo.** The product promises that any change
   to its demo integration contract (`docs/demo-integration.md`: commands,
   flags, variables, outputs, exit codes) comes with a minor version bump and
   a `CHANGELOG.md` entry. Compare the two tags on GitHub:
   `https://github.com/Shreyansh369/Fleet-Suite-Production/compare/v0.1.0...v0.2.0`
   and read the diff of `docs/demo-integration.md` and `CHANGELOG.md`.
   - Patch bump (`0.1.0` → `0.1.1`): the contract is unchanged; only the pin
     moves.
   - Minor bump (`0.1.x` → `0.2.0`): the contract may have changed. Update the
     scripts, workflows, `config/demo.env.example` and docs in the same PR,
     and list what changed in the PR description.
   - The CHANGELOG says "demo only" or "not for clients" on some releases;
     that is fine here.

3. **A PR in this repository changes `product-version`** to the new tag (and
   whatever step 2 requires), from a branch, never directly on `main`. The
   test "the pin is one release tag" (`tests/misc.test.mjs`) names the
   pinned tag too, so the same PR updates it.
   A Claude Code session does this on its session branch; it does not push
   until you say "push".

4. **`verify-pin` passes on the PR.** It runs on the push of the PR's
   branch (a branch of this repository; the repository is public, and
   workflows triggered by a pull request hold no secrets) and shows on the
   PR. It checks out the new tag with the read-only deploy key, runs the product's own `pnpm verify` (lint,
   typecheck, unit tests, rules tests on the emulators, build), builds it as
   a demo with dummy `demo-` configuration and checks `out/build-info.json`
   (mode `demo`, the new version, the tag's commit). `repo-tests`
   (`pr-checks.yml`, on the PR itself) runs this repository's own tests,
   including its public-repository workflow rules. If either fails, do not
   merge.

5. **You merge.** Branch protection requires both checks and a PR.

6. **`deploy-demo` runs** automatically (a push to `main` that changes
   `product-version`): check-target → configuration check → build →
   build-info check → product guard → deploy (`firestore:rules`,
   `firestore:indexes`, `hosting` only) → smoke test → reset → verify.
   Watch it under Actions → deploy-demo.

7. **Run `docs/acceptance.md`** against the live demo, and record the result
   in the PR.

## Before D4 (no automation yet)

Steps 1–3 and 5 are the same; instead of 4 and 6, on your machine:

```bat
git pull
node scripts\local-build.mjs
node scripts\local-deploy.mjs
node scripts\local-reset.mjs
node scripts\local-reset.mjs --apply
```

`local-build` shows the new `build-info.json`; `local-deploy` builds again,
runs every guard, prints the exact deploy command and waits for you to type
the project id; then reset (dry run, then `--apply`). Then step 7.

## Rolling back

Open a PR that sets `product-version` back to the last good tag and merge
it; `deploy-demo` deploys it and resets the data. For an immediate fix while
that runs, use Hosting's release history (docs/runbook.md, "Roll back a bad
release").

## If the product needs a change for the demo

Never edit product files here and never push to Fleet-Suite-Production.
Write the request (what, why, which contract item) for the
Fleet-Suite-Production session; the demo moves to the tag that contains it.
