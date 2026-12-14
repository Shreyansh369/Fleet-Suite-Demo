#!/usr/bin/env node
/*
 * Builds the pinned product tag with the demo configuration and prints
 * out/build-info.json. Changes nothing anywhere: no deploy, no seed.
 *
 *     node scripts/local-build.mjs [--env <file>] [--emulator]
 *
 * Steps: clone the pinned tag (.tmp/product-<tag>) → pnpm install
 * --frozen-lockfile → check the demo configuration and the target →
 * pnpm build (NEXT_PUBLIC_INSTANCE_MODE=demo) → print build-info →
 * the product's guard (pnpm build:check) → delete the clone.
 *
 * --emulator builds for a "demo-" project id that talks to the local
 * emulators (a rehearsal build; it can never be deployed by
 * local-deploy, which refuses "demo-" ids).
 *
 * Exit codes: 0 built and guarded; 1 refused or failed; 2 wrong arguments.
 */

import process from "node:process";

import { installProduct, withProduct } from "./lib/product.mjs";
import { parseArguments, runMain } from "./lib/run.mjs";
import { buildDemo, guardBuild, loadTarget } from "./lib/session.mjs";

runMain(async () => {
  const args = parseArguments(process.argv.slice(2), { flags: ["--emulator"], values: ["--env"] });
  const target = loadTarget(args, { purpose: "build" });

  await withProduct(async (product) => {
    installProduct(product, process.env);
    const { env } = buildDemo(product, target);
    guardBuild(product, env, target.projectId);
  });

  console.log("\nlocal-build: done. Nothing was deployed.");
  return 0;
}, "Usage: node scripts/local-build.mjs [--env <file>] [--emulator]");
