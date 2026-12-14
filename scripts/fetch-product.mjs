#!/usr/bin/env node
/*
 * Clones Fleet-Suite-Production at the pinned tag (product-version)
 * into .tmp/product-<tag>, read-only, over HTTPS with your own Git
 * credentials:
 *
 *     git clone --depth 1 --branch <tag> https://github.com/Shreyansh369/Fleet-Suite-Production.git .tmp/product-<tag>
 *
 *     node scripts/fetch-product.mjs            clone and keep it, to read
 *     node scripts/fetch-product.mjs --clean    delete it again
 *
 * The local-* scripts clone it themselves and delete it on exit; this
 * stand-alone version is for reading the pinned tag (for example its
 * docs/demo-integration.md) or checking your Git access. Never edit
 * files in it and never push from it.
 *
 * Exit codes: 0 done; 1 failed; 2 wrong arguments.
 */

import { existsSync } from "node:fs";
import process from "node:process";

import { cloneProduct, productDirFor, readPin, removeProduct } from "./lib/product.mjs";
import { parseArguments, runMain } from "./lib/run.mjs";

runMain(async () => {
  const args = parseArguments(process.argv.slice(2), { flags: ["--clean"] });
  const tag = readPin();

  if (args.flags.has("--clean")) {
    const dir = productDirFor(tag);
    if (existsSync(dir)) {
      removeProduct(dir);
      console.log(`Deleted ${dir}.`);
    } else {
      console.log(`Nothing to delete: ${dir} does not exist.`);
    }
    return 0;
  }

  const product = cloneProduct(tag);
  console.log(`\nThe product is at ${product.dir} (read it; do not edit it).`);
  console.log("Delete it with: node scripts/fetch-product.mjs --clean");
  return 0;
}, "Usage: node scripts/fetch-product.mjs [--clean]");
