#!/usr/bin/env node
/*
 * Prints the Application Default Credentials account and quota project
 * that a seed would use, and refuses unless they are a user login with
 * the demo project as quota project (scripts/lib/adc.mjs).
 *
 *     node scripts/check-adc.mjs
 *
 * local-seed.mjs and local-reset.mjs run the same check before every
 * real run; this is the stand-alone version for docs/setup.md.
 *
 * Exit codes: 0 usable; 1 refused or not logged in; 2 wrong arguments.
 */

import process from "node:process";

import { assertAdc } from "./lib/adc.mjs";
import { parseArguments, runMain } from "./lib/run.mjs";
import { readExpectedHash } from "./lib/target.mjs";

runMain(async () => {
  parseArguments(process.argv.slice(2), {});
  await assertAdc(readExpectedHash());
  console.log("\ncheck-adc: these credentials may seed the demo project.");
  return 0;
}, "Usage: node scripts/check-adc.mjs");
