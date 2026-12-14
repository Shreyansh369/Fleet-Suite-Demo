#!/usr/bin/env node
/*
 * Resets the demo: deletes every document (except settings/instance)
 * and every visitor's Auth account, rewrites the synthetic dataset and
 * verifies it. A dry run unless --apply is given.
 *
 *     node scripts/local-reset.mjs [--apply] [--env <file>] [--emulator]
 *
 * The same as `local-seed.mjs --reset`; see scripts/lib/seed.mjs.
 * Run it with --apply before each batch of cold emails until the
 * scheduled reset-demo workflow is live (phase D4).
 *
 * Exit codes: 0 done; 1 refused, cancelled or failed; 2 wrong arguments.
 */

import process from "node:process";

import { parseArguments, runMain } from "./lib/run.mjs";
import { seedFlow } from "./lib/seed.mjs";

runMain(async () => {
  const args = parseArguments(process.argv.slice(2), { flags: ["--apply", "--emulator"], values: ["--env"] });
  return seedFlow(args, "--reset");
}, "Usage: node scripts/local-reset.mjs [--apply] [--env <file>] [--emulator]");
