#!/usr/bin/env node
/*
 * Starts the Firebase Auth and Firestore emulators from the pinned
 * product tag, for rehearsing a seed or reset without touching any
 * real project. Runs until Ctrl+C, then deletes its checkout.
 *
 *     node scripts/local-emulators.mjs [--project demo-<name>]
 *
 * The project id must start with "demo-" (default demo-fleet-suite-local);
 * the Firebase CLI then never contacts Google. Needs Java 21.
 * In a second window, with FIREBASE_PROJECT_ID=demo-… in the env file
 * given by --env:
 *
 *     node scripts/local-seed.mjs --init-demo --apply --emulator --env <file>
 *
 * The emulators use the product's ports: Firestore 8080, Auth 9099,
 * UI 4000. The product's Firestore rules are loaded from the tag.
 */

import process from "node:process";

import { installProduct, withProduct } from "./lib/product.mjs";
import { parseArguments, runMain, UsageError } from "./lib/run.mjs";
import { runInProduct } from "./lib/session.mjs";

runMain(async () => {
  const args = parseArguments(process.argv.slice(2), { values: ["--project"] });
  const projectId = args.values["--project"] ?? "demo-fleet-suite-local";
  if (!/^demo-[a-z0-9-]{1,25}$/.test(projectId)) throw new UsageError('the emulator project id must start with "demo-"');

  await withProduct(
    async (product) => {
      installProduct(product, process.env);
      runInProduct(product, process.env, "pnpm", ["exec", "firebase", "emulators:start", "--project", projectId, "--only", "auth,firestore"]);
    },
    { suffix: "emulators" },
  );
  return 0;
}, "Usage: node scripts/local-emulators.mjs [--project demo-<name>]");
