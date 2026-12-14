#!/usr/bin/env node
/*
 * Seeds the demo project with the product's synthetic dataset.
 * A dry run unless --apply is given.
 *
 *     node scripts/local-seed.mjs --init-demo [--apply] [--env <file>] [--emulator]
 *     node scripts/local-seed.mjs --reset     [--apply] [--env <file>] [--emulator]
 *
 *   --init-demo  the very first seed of a new, empty project;
 *   --reset      every later seed (the same as local-reset.mjs);
 *   --apply      write, after the dry run and your typed project id;
 *   --emulator   the local emulators with a "demo-" id (testing only;
 *                start them with local-emulators.mjs).
 *
 * See scripts/lib/seed.mjs for every step and check.
 * Exit codes: 0 done; 1 refused, cancelled or failed; 2 wrong arguments.
 */

import process from "node:process";

import { parseArguments, runMain, UsageError } from "./lib/run.mjs";
import { seedFlow } from "./lib/seed.mjs";

const USAGE = "Usage: node scripts/local-seed.mjs (--init-demo | --reset) [--apply] [--env <file>] [--emulator]";

runMain(async () => {
  const args = parseArguments(process.argv.slice(2), { flags: ["--init-demo", "--reset", "--apply", "--emulator"], values: ["--env"] });
  const modes = ["--init-demo", "--reset"].filter((flag) => args.flags.has(flag));
  if (modes.length !== 1) throw new UsageError("give exactly one of --init-demo or --reset");
  return seedFlow(args, modes[0]);
}, USAGE);
