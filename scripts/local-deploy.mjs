#!/usr/bin/env node
/*
 * Builds the pinned tag and deploys it to the real demo project, after
 * every check and your typed confirmation.
 *
 *     node scripts/local-deploy.mjs [--env <file>] [--dry-run]
 *
 * Steps:
 *   1. check the demo configuration; check-target (sha256 of the id);
 *   2. clone the pinned tag, pnpm install, pnpm build (demo mode),
 *      print out/build-info.json;
 *   3. check-target again, then the product's guard (pnpm build:check:
 *      deny list, --confirm, build-info names this project in demo mode);
 *   4. print the exact deploy command;
 *      --dry-run stops here;
 *   5. show the Firebase CLI account (pnpm exec firebase login if none);
 *   6. wait for you to type the project id; anything else cancels;
 *   7. pnpm exec firebase deploy --project <id>
 *        --only firestore:rules,firestore:indexes,hosting --non-interactive
 *   8. smoke test: / and /login answer 200, /build-info.json names the
 *      project, mode demo and the pinned version and commit;
 *   9. delete the clone.
 *
 * Never deploys storage or functions. Never uses `firebase use` or
 * .firebaserc: --project is always explicit.
 *
 * Exit codes: 0 deployed (or dry run complete); 1 refused, cancelled
 * or failed; 2 wrong arguments.
 */

import process from "node:process";

import { installProduct, withProduct } from "./lib/product.mjs";
import { ask, describeCommand, parseArguments, run, runMain } from "./lib/run.mjs";
import { buildDemo, guardBuild, loadTarget, recheckTarget, runInProduct } from "./lib/session.mjs";
import { smokeTest } from "./smoke.mjs";

/* The only deploy targets this repository ever uses (CLAUDE.md). */
const DEPLOY_ONLY = "firestore:rules,firestore:indexes,hosting";

runMain(async () => {
  const args = parseArguments(process.argv.slice(2), { flags: ["--dry-run"], values: ["--env"] });
  /* No --emulator here: there is nothing to deploy to on the emulators. */
  const target = loadTarget(args, { purpose: "build" });
  const projectId = target.projectId;

  await withProduct(async (product) => {
    installProduct(product, process.env);
    const { env } = buildDemo(product, target);

    recheckTarget(target);
    guardBuild(product, env, projectId);

    const deployArgs = ["exec", "firebase", "deploy", "--project", projectId, "--only", DEPLOY_ONLY, "--non-interactive"];
    console.log("\n== The deploy command (run in the product checkout):");
    console.log(`   ${describeCommand("pnpm", deployArgs)}`);

    if (args.flags.has("--dry-run")) {
      console.log("\n--dry-run: stopping before the deploy. Nothing was deployed.");
      return;
    }

    /* Which Google account the Firebase CLI will deploy as. */
    console.log("\n== Firebase CLI account");
    const listed = run("pnpm", ["exec", "firebase", "login:list", "--json"], { cwd: product.dir, env, capture: true, allowFailure: true });
    let accounts = [];
    try {
      const parsed = JSON.parse(listed.stdout.slice(listed.stdout.indexOf("{")));
      accounts = (parsed.result ?? []).map((entry) => entry?.user?.email).filter(Boolean);
    } catch {
      accounts = [];
    }
    if (accounts.length === 0) {
      console.log("   Not logged in. Starting `firebase login` (a browser window opens).");
      runInProduct(product, env, "pnpm", ["exec", "firebase", "login"]);
    } else {
      console.log(`   logged in as: ${accounts.join(", ")}`);
    }

    const typed = await ask(`\nType the project id (${projectId}) to deploy to it, or anything else to cancel: `);
    if (typed !== projectId) {
      throw new Error("Cancelled: the typed id does not match. Nothing was deployed.");
    }

    recheckTarget(target);
    console.log("\n== Deploy");
    runInProduct(product, env, "pnpm", deployArgs);

    await smokeTest({ projectId, version: product.version, gitSha: product.commit });
  });

  console.log(args.flags.has("--dry-run") ? "\nlocal-deploy: dry run complete." : "\nlocal-deploy: deployed and smoke-tested.");
  return 0;
}, "Usage: node scripts/local-deploy.mjs [--env <file>] [--dry-run]");
