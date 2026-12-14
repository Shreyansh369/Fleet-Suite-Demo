/*
 * The steps the local-* scripts share: choosing and checking the
 * target, building the product, and running the product's guard.
 *
 * Options every local script takes:
 *   --env <file>   the demo configuration (default config/demo.env.local)
 *   --emulator     (seed, reset, build only) target the local emulators
 *                  with a "demo-" project id instead of the real project
 */

import { readFileSync } from "node:fs";
import path from "node:path";
import process from "node:process";

import { assertDemoValues, productEnv, readEnvFile } from "./env.mjs";
import { DEFAULT_ENV_FILE } from "./paths.mjs";
import { describeCommand, run } from "./run.mjs";
import { assertDemoTarget, readExpectedHash } from "./target.mjs";

/* The product's emulator ports (its firebase.json at v0.1.0). */
export const DEFAULT_EMULATOR_HOSTS = { firestore: "127.0.0.1:8080", auth: "127.0.0.1:9099" };

/**
 * Reads the env file, checks the values for `purpose`, and checks the
 * target. Returns { values, projectId, emulator, expectedHash, envFile }.
 */
export function loadTarget(args, { purpose, needPassword = false }) {
  const envFile = path.resolve(args.values["--env"] ?? DEFAULT_ENV_FILE);
  const emulator = args.flags.has("--emulator")
    ? {
        firestore: process.env.FIRESTORE_EMULATOR_HOST?.trim() || DEFAULT_EMULATOR_HOSTS.firestore,
        auth: process.env.FIREBASE_AUTH_EMULATOR_HOST?.trim() || DEFAULT_EMULATOR_HOSTS.auth,
      }
    : null;

  const values = readEnvFile(envFile);
  assertDemoValues(values, { purpose, emulator: emulator !== null, needPassword });

  const expectedHash = readExpectedHash();
  const projectId = assertDemoTarget(values.FIREBASE_PROJECT_ID, {
    expectedHash,
    emulator: emulator !== null,
    /* Real runs: the owner's shell must not point at the emulators. */
    env: emulator ? { FIRESTORE_EMULATOR_HOST: emulator.firestore, FIREBASE_AUTH_EMULATOR_HOST: emulator.auth } : process.env,
  });

  console.log(`== Target: ${emulator ? `EMULATORS (Firestore ${emulator.firestore}, Auth ${emulator.auth})` : "the real demo project"}`);
  console.log(`   project id:  ${projectId}${emulator ? "" : " (sha256 matches config/demo-project.sha256)"}`);
  console.log(`   config file: ${envFile}`);

  return { values, projectId, emulator, expectedHash, envFile };
}

/** Prints a command, then runs it in the product folder. */
export function runInProduct(product, env, command, args) {
  console.log(`\n> ${describeCommand(command, args)}`);
  return run(command, args, { cwd: product.dir, env });
}

/**
 * `pnpm build` with the demo environment, then prints and returns
 * out/build-info.json.
 */
export function buildDemo(product, target) {
  const env = productEnv(process.env, target.values, { projectId: target.projectId, emulator: target.emulator });

  console.log("\n== Build (NEXT_PUBLIC_INSTANCE_MODE=demo, FLEET_SUITE_INSTANCE=demo)");
  runInProduct(product, env, "pnpm", ["build"]);

  const info = JSON.parse(readFileSync(path.join(product.dir, "out", "build-info.json"), "utf8"));
  console.log("\n== out/build-info.json");
  console.log(JSON.stringify(info, null, 2));
  return { env, info };
}

/**
 * The product's own guard on the finished build: deny list, --confirm,
 * and out/build-info.json naming this project in demo mode.
 */
export function guardBuild(product, env, projectId) {
  console.log("\n== Product guard (pnpm build:check)");
  runInProduct(product, env, "pnpm", ["build:check", "--", "--project", projectId, "--confirm", projectId, "--mode", "demo"]);
}

/** Re-reads the hash file and checks the target again, right before a write. */
export function recheckTarget(target) {
  assertDemoTarget(target.projectId, {
    expectedHash: readExpectedHash(),
    emulator: target.emulator !== null,
    env: target.emulator
      ? { FIRESTORE_EMULATOR_HOST: target.emulator.firestore, FIREBASE_AUTH_EMULATOR_HOST: target.emulator.auth }
      : process.env,
  });
}
