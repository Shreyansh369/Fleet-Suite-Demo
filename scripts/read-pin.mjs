#!/usr/bin/env node
/*
 * Prints the pinned product tag from product-version, after checking it
 * is exactly one release tag (v<major>.<minor>.<patch>). The workflows
 * use it; it reads one file and contacts nothing.
 *
 *     node scripts/read-pin.mjs            → v0.1.0
 *     node scripts/read-pin.mjs --version  → 0.1.0  (the product's package.json version)
 */

import process from "node:process";

import { readPin } from "./lib/product.mjs";
import { parseArguments, runMain } from "./lib/run.mjs";

runMain(async () => {
  const args = parseArguments(process.argv.slice(2), { flags: ["--version"] });
  const tag = readPin();
  console.log(args.flags.has("--version") ? tag.replace(/^v/, "") : tag);
  return 0;
}, "Usage: node scripts/read-pin.mjs [--version]");
