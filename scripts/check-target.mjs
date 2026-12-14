#!/usr/bin/env node
/*
 * Is this the demo project? Compares sha256(project id) with
 * config/demo-project.sha256 and refuses anything else.
 *
 *     node scripts/check-target.mjs                       (reads FIREBASE_PROJECT_ID)
 *     node scripts/check-target.mjs --project <id>
 *     node scripts/check-target.mjs --env config/demo.env.local
 *
 * Every deploy, seed, reset and verify (local scripts and workflows)
 * runs this first. It also refuses "demo-" emulator ids and a shell
 * with emulator hosts set (scripts/lib/target.mjs explains why).
 * It reads files only; it contacts nothing.
 *
 * Exit codes: 0 the demo project; 1 refused; 2 wrong arguments.
 */

import process from "node:process";

import { readEnvFile } from "./lib/env.mjs";
import { parseArguments, runMain } from "./lib/run.mjs";
import { assertDemoTarget, readExpectedHash } from "./lib/target.mjs";

const USAGE = "Usage: node scripts/check-target.mjs [--project <id> | --env <file>]   (default: $FIREBASE_PROJECT_ID)";

runMain(async () => {
  const args = parseArguments(process.argv.slice(2), { values: ["--project", "--env"] });

  let projectId = process.env.FIREBASE_PROJECT_ID;
  let source = "FIREBASE_PROJECT_ID";
  if (args.values["--project"] !== undefined) {
    projectId = args.values["--project"];
    source = "--project";
  } else if (args.values["--env"] !== undefined) {
    projectId = readEnvFile(args.values["--env"]).FIREBASE_PROJECT_ID;
    source = args.values["--env"];
  }

  assertDemoTarget(projectId, { expectedHash: readExpectedHash(), env: process.env });
  console.log(`check-target: the project id from ${source} is the demo project (sha256 matches config/demo-project.sha256).`);
  return 0;
}, USAGE);
