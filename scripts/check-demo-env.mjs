#!/usr/bin/env node
/*
 * Checks the demo configuration before a build or seed, with the same
 * rules the local scripts apply (scripts/lib/env.mjs): every required
 * value set, no example placeholders, the fixed demo emails, a shared
 * password of at least 10 characters, and (for a seed) the seed
 * passwords equal to it.
 *
 *     node scripts/check-demo-env.mjs --purpose build|seed           (CI: reads the environment)
 *     node scripts/check-demo-env.mjs --purpose build --env <file>   (a local env file)
 *
 * In CI the values are the workflow's NEXT_PUBLIC_* variables plus
 * FIREBASE_PROJECT_ID and, for a seed, DEMO_ADMIN_PASSWORD and
 * DEMO_OPS_PASSWORD. Nothing is printed but the problems, never a value.
 *
 * Exit codes: 0 usable; 1 problems found; 2 wrong arguments.
 */

import process from "node:process";

import { ALLOWED_KEYS, assertDemoValues, readEnvFile } from "./lib/env.mjs";
import { parseArguments, runMain, UsageError } from "./lib/run.mjs";

runMain(async () => {
  const args = parseArguments(process.argv.slice(2), { values: ["--purpose", "--env"] });
  const purpose = args.values["--purpose"];
  if (purpose !== "build" && purpose !== "seed") throw new UsageError("--purpose must be build or seed");

  let values;
  let passwords;
  if (args.values["--env"] !== undefined) {
    values = readEnvFile(args.values["--env"]);
  } else {
    /* Only the known names, so unrelated CI variables are not "unknown". */
    values = Object.fromEntries(ALLOWED_KEYS.filter((key) => process.env[key] !== undefined).map((key) => [key, process.env[key]]));
    if (purpose === "seed") {
      passwords = { DEMO_ADMIN_PASSWORD: process.env.DEMO_ADMIN_PASSWORD, DEMO_OPS_PASSWORD: process.env.DEMO_OPS_PASSWORD };
    }
  }

  assertDemoValues(values, { purpose, needPassword: purpose === "seed", passwords });
  console.log(`check-demo-env: the ${purpose} configuration is usable.`);
  return 0;
}, "Usage: node scripts/check-demo-env.mjs --purpose build|seed [--env <file>]");
