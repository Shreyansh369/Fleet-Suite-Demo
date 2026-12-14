/*
 * The product checkout: Fleet-Suite-Production at the pinned tag.
 *
 * The local scripts clone it over HTTPS with the owner's own Git
 * credentials (Git Credential Manager on Windows) into
 * .tmp/product-<tag>, use it, and delete it on exit. They never modify
 * a tracked file in it: assertProductUnmodified checks that before the
 * folder is deleted, so a tool that rewrote a product file is noticed.
 *
 * Reading only: nothing here can push. The clone has no credentials of
 * its own, and this repository's pre-push guard refuses any URL naming
 * Fleet-Suite-Production in any case.
 */

import { existsSync, readFileSync, rmSync } from "node:fs";
import path from "node:path";
import process from "node:process";

import { PIN_FILE, TMP_DIR } from "./paths.mjs";
import { run } from "./run.mjs";

export const PRODUCT_URL = "https://github.com/Shreyansh369/Fleet-Suite-Production.git";

/* A released tag: v<major>.<minor>.<patch>, optionally -<prerelease>. */
export const TAG_PATTERN = /^v\d+\.\d+\.\d+(-[0-9A-Za-z.-]+)?$/;

export function parsePin(text) {
  const lines = String(text ?? "")
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line !== "");

  if (lines.length !== 1 || !TAG_PATTERN.test(lines[0])) {
    throw new Error("product-version must hold exactly one line: a release tag such as v0.1.0.");
  }

  return lines[0];
}

export function readPin(file = PIN_FILE) {
  return parsePin(readFileSync(file, "utf8"));
}

/*
 * .tmp/product-<tag>, or .tmp/product-<tag>-<suffix> for a checkout
 * that must live beside another one (the emulators run from their own).
 */
export function productDirFor(tag, suffix = "") {
  return path.join(TMP_DIR, `product-${tag}${suffix ? `-${suffix}` : ""}`);
}

/* Deletes a product folder; only ever one inside .tmp/. */
export function removeProduct(dir) {
  const resolved = path.resolve(dir);
  if (path.dirname(resolved) !== path.resolve(TMP_DIR) || !path.basename(resolved).startsWith("product-")) {
    throw new Error(`Refusing to delete ${resolved}: not a product folder inside .tmp/.`);
  }
  /* Windows can hold files in node_modules briefly after a process exits. */
  rmSync(resolved, { recursive: true, force: true, maxRetries: 10, retryDelay: 300 });
}

/**
 * Clones the pinned tag into a fresh .tmp/product-<tag> and returns
 * { dir, tag, commit, version }. An existing folder (left by a crash or
 * by fetch-product) is deleted first, so every run starts clean.
 */
export function cloneProduct(tag = readPin(), { suffix = "" } = {}) {
  if (!TAG_PATTERN.test(tag)) {
    throw new Error(`Not a release tag: ${JSON.stringify(tag)}`);
  }

  const dir = productDirFor(tag, suffix);
  if (existsSync(dir)) {
    console.log(`Removing the old ${path.relative(process.cwd(), dir) || dir} first.`);
    removeProduct(dir);
  }

  console.log(`\n== Cloning Fleet-Suite-Production ${tag} (read-only) into ${dir}`);
  run("git", ["-c", "advice.detachedHead=false", "clone", "--quiet", "--depth", "1", "--branch", tag, PRODUCT_URL, dir]);

  /* The clone is what it claims to be: the product, at the tag. */
  const origin = run("git", ["-C", dir, "remote", "get-url", "origin"], { capture: true });
  if (origin !== PRODUCT_URL) {
    throw new Error(`The clone's origin is ${origin}, not ${PRODUCT_URL}.`);
  }
  const commit = run("git", ["-C", dir, "rev-parse", "HEAD"], { capture: true });
  const tagCommit = run("git", ["-C", dir, "rev-list", "-n", "1", tag], { capture: true });
  if (commit !== tagCommit) {
    throw new Error(`The clone's HEAD (${commit}) is not the tag ${tag} (${tagCommit}).`);
  }

  const version = productVersion(dir);
  console.log(`   ${tag} = commit ${commit}, package version ${version}`);
  return { dir, tag, commit, version };
}

/* The product's package.json version ("0.1.0" for v0.1.0). */
export function productVersion(dir) {
  return String(JSON.parse(readFileSync(path.join(dir, "package.json"), "utf8")).version ?? "");
}

/**
 * Throws if any tracked file of the product checkout was changed.
 * Untracked output (node_modules, .next, out) is expected.
 */
export function assertProductUnmodified(dir) {
  const changed = run("git", ["-C", dir, "status", "--porcelain", "--untracked-files=no"], { capture: true });
  if (changed !== "") {
    throw new Error(`Tracked files in the product checkout were modified; this repository must never change product files:\n${changed}`);
  }
}

/**
 * Clones the product, runs `fn(product)`, then deletes the folder,
 * whether `fn` succeeded or not, and also on Ctrl+C.
 */
export async function withProduct(fn, { tag = readPin(), suffix = "" } = {}) {
  let product = null;

  const onInterrupt = () => {
    console.error("\nInterrupted; deleting the product checkout.");
    if (product) {
      try {
        removeProduct(product.dir);
      } catch (error) {
        console.error(String(error));
      }
    }
    process.exit(130);
  };
  process.once("SIGINT", onInterrupt);

  try {
    product = cloneProduct(tag, { suffix });
    const result = await fn(product);
    assertProductUnmodified(product.dir);
    return result;
  } finally {
    process.removeListener("SIGINT", onInterrupt);
    if (product) {
      console.log(`\n== Deleting ${product.dir}`);
      removeProduct(product.dir);
    }
  }
}

/** `pnpm install --frozen-lockfile` in the product, printing pnpm's version. */
export function installProduct(product, env) {
  console.log("\n== pnpm install --frozen-lockfile");
  /* pnpm switches itself to the product's packageManager version. */
  const pnpmVersion = run("pnpm", ["--version"], { cwd: product.dir, env, capture: true });
  console.log(`   pnpm ${pnpmVersion}`);
  run("pnpm", ["install", "--frozen-lockfile"], { cwd: product.dir, env });
}
