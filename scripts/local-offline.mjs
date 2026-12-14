#!/usr/bin/env node
/*
 * Takes the demo offline: Firebase Hosting stops serving the site
 * (visitors see "Site Not Found"). Data, rules and accounts stay as
 * they are. To bring it back, run local-deploy.mjs again.
 *
 *     node scripts/local-offline.mjs [--env <file>] [--dry-run]
 *
 * Steps: check-target (sha256) → clone the pinned tag (for its
 * firebase-tools) → print the command → wait for the typed project id →
 *     pnpm exec firebase hosting:disable --project <id> --force
 * → delete the clone. --dry-run stops before the typed confirmation.
 *
 * Exit codes: 0 done; 1 refused, cancelled or failed; 2 wrong arguments.
 */

import process from "node:process";

import { productEnv } from "./lib/env.mjs";
import { installProduct, withProduct } from "./lib/product.mjs";
import { ask, describeCommand, parseArguments, runMain } from "./lib/run.mjs";
import { loadTarget, recheckTarget, runInProduct } from "./lib/session.mjs";

runMain(async () => {
  const args = parseArguments(process.argv.slice(2), { flags: ["--dry-run"], values: ["--env"] });
  const target = loadTarget(args, { purpose: "target" });
  const { projectId } = target;
  const disableArgs = ["exec", "firebase", "hosting:disable", "--project", projectId, "--force"];

  await withProduct(async (product) => {
    installProduct(product, process.env);
    const env = productEnv(process.env, target.values, { projectId });

    console.log("\n== The command that takes the demo offline:");
    console.log(`   ${describeCommand("pnpm", disableArgs)}`);
    if (args.flags.has("--dry-run")) {
      console.log("\n--dry-run: stopping here. Nothing was changed.");
      return;
    }

    const typed = await ask(`\nType the project id (${projectId}) to take the demo offline, or anything else to cancel: `);
    if (typed !== projectId) throw new Error("Cancelled: the typed id does not match. Nothing was changed.");

    recheckTarget(target);
    runInProduct(product, env, "pnpm", disableArgs);
  }, { suffix: "offline" });

  console.log(args.flags.has("--dry-run") ? "\nlocal-offline: dry run complete." : "\nlocal-offline: the demo is offline. Bring it back with local-deploy.mjs.");
  return 0;
}, "Usage: node scripts/local-offline.mjs [--env <file>] [--dry-run]");
