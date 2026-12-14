#!/usr/bin/env node
/*
 * Checks a finished build's build-info.json before it is deployed: the
 * project, mode "demo", instance "demo", the pinned version and the
 * product commit. (The product's `pnpm build:check` checks project and
 * mode too; this adds the version and commit, so a build of the wrong
 * tag cannot be deployed.)
 *
 *     node scripts/check-build-info.mjs --file <out/build-info.json> --project <id> --version <x.y.z> [--git-sha <sha>]
 *
 * Exit codes: 0 matches; 1 differs or unreadable; 2 wrong arguments.
 */

import { readFileSync } from "node:fs";
import process from "node:process";

import { parseArguments, runMain, UsageError } from "./lib/run.mjs";
import { checkServedBuildInfo } from "./smoke.mjs";

runMain(async () => {
  const args = parseArguments(process.argv.slice(2), { values: ["--file", "--project", "--version", "--git-sha"] });
  const file = args.values["--file"];
  const projectId = args.values["--project"] ?? process.env.FIREBASE_PROJECT_ID;
  const version = args.values["--version"];
  if (!file || !projectId || !version) throw new UsageError("--file, --project (or FIREBASE_PROJECT_ID) and --version are required");

  const info = JSON.parse(readFileSync(file, "utf8"));
  const problems = checkServedBuildInfo(info, { projectId, version, gitSha: args.values["--git-sha"] });
  if (problems.length > 0) throw new Error(`build-info.json does not match:\n  - ${problems.join("\n  - ")}`);

  console.log(`check-build-info: build-info.json is a demo build of version ${version} for the target project.`);
  return 0;
}, "Usage: node scripts/check-build-info.mjs --file <path> --project <id> --version <x.y.z> [--git-sha <sha>]");
