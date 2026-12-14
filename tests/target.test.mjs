/*
 * check-target and the "exactly this project" rule (scripts/lib/target.mjs).
 * The CLI tests are the acceptance proof that only the demo id passes.
 */

import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

import { checkDemoTarget, hashProjectId, parseHashFile, readExpectedHash } from "../scripts/lib/target.mjs";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const expectedHash = hashProjectId("fleet-suite-demo");

function checkTargetCli(args, env = {}) {
  const clean = { ...process.env };
  for (const name of ["FIREBASE_PROJECT_ID", "FIRESTORE_EMULATOR_HOST", "FIREBASE_AUTH_EMULATOR_HOST"]) delete clean[name];
  return spawnSync(process.execPath, [path.join(repoRoot, "scripts", "check-target.mjs"), ...args], { encoding: "utf8", env: { ...clean, ...env } });
}

test("the committed hash file is the demo project's", () => {
  assert.equal(readExpectedHash(), expectedHash);
});

test("the demo id passes, with any case or surrounding spaces", () => {
  assert.deepEqual(checkDemoTarget("fleet-suite-demo", { expectedHash }), []);
  assert.deepEqual(checkDemoTarget("  Fleet-Suite-Demo ", { expectedHash }), []);
});

test("every other id is refused", () => {
  for (const id of ["fleet-suite-demo2", "fleet-suite-prod", "demo-fleet-suite-demo", "", "x", "Fleet Suite Demo"]) {
    assert.notDeepEqual(checkDemoTarget(id, { expectedHash }), [], id);
  }
});

test("a real run refuses a shell that points at the emulators", () => {
  const problems = checkDemoTarget("fleet-suite-demo", { expectedHash, env: { FIRESTORE_EMULATOR_HOST: "127.0.0.1:8080" } });
  assert.equal(problems.length, 1);
  assert.match(problems[0], /must not be set/);
});

test("emulator mode needs a demo- id and both emulator hosts, and never accepts the real id", () => {
  const hosts = { FIRESTORE_EMULATOR_HOST: "127.0.0.1:8080", FIREBASE_AUTH_EMULATOR_HOST: "127.0.0.1:9099" };
  assert.deepEqual(checkDemoTarget("demo-fleet-suite-local", { expectedHash, emulator: true, env: hosts }), []);
  assert.notDeepEqual(checkDemoTarget("fleet-suite-demo", { expectedHash, emulator: true, env: hosts }), []);
  assert.notDeepEqual(checkDemoTarget("demo-fleet-suite-local", { expectedHash, emulator: true, env: {} }), []);
});

test("a damaged hash file never matches", () => {
  assert.throws(() => parseHashFile(""));
  assert.throws(() => parseHashFile(`${expectedHash}\n${expectedHash}`));
  assert.throws(() => parseHashFile("not-a-hash"));
  assert.equal(parseHashFile(`# comment\r\n${expectedHash.toUpperCase()}\r\n`), expectedHash);
});

test("check-target CLI: exit 0 for the demo id, 1 for a dummy id, 2 for bad arguments", () => {
  assert.equal(checkTargetCli([], { FIREBASE_PROJECT_ID: "fleet-suite-demo" }).status, 0);
  assert.equal(checkTargetCli(["--project", "fleet-suite-demo"]).status, 0);

  const dummy = checkTargetCli(["--project", "demo-not-the-demo-project"]);
  assert.equal(dummy.status, 1);
  assert.match(dummy.stderr, /does not match config\/demo-project\.sha256/);

  assert.equal(checkTargetCli([], { FIREBASE_PROJECT_ID: "some-other-project" }).status, 1);
  assert.equal(checkTargetCli([]).status, 1); // no id at all
  assert.equal(checkTargetCli(["--projekt", "fleet-suite-demo"]).status, 2);
});
