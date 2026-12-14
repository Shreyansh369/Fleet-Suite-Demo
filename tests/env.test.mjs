/* The demo configuration checks and the child environment (scripts/lib/env.mjs). */

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

import { ALLOWED_KEYS, checkDemoValues, parseEnvText, productEnv } from "../scripts/lib/env.mjs";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

const good = {
  FIREBASE_PROJECT_ID: "fleet-suite-demo",
  NEXT_PUBLIC_FIREBASE_API_KEY: "AIzaSyTestTestTestTestTestTestTest",
  NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN: "fleet-suite-demo.firebaseapp.com",
  NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID: "123456789012",
  NEXT_PUBLIC_FIREBASE_APP_ID: "1:123456789012:web:abcdef",
  NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME: "demo-cloud",
  NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET: "fleet-suite-demo-unsigned",
  NEXT_PUBLIC_RECAPTCHA_ENTERPRISE_SITE_KEY: "",
  NEXT_PUBLIC_PRODUCT_NAME: "Fleet Suite",
  NEXT_PUBLIC_DEMO_ADMIN_EMAIL: "demo-admin@fleet-suite-demo.example.com",
  NEXT_PUBLIC_DEMO_OPS_EMAIL: "demo-ops@fleet-suite-demo.example.com",
  NEXT_PUBLIC_DEMO_PASSWORD_HINT: "a-public-demo-pass",
  DEMO_ASSET_ORIGIN: "",
};

test("the example file lists exactly the allowed keys and parses", () => {
  const example = parseEnvText(readFileSync(path.join(repoRoot, "config", "demo.env.example"), "utf8"));
  assert.deepEqual(Object.keys(example).sort(), [...ALLOWED_KEYS].sort());
});

test("the example file's placeholders are refused for a real build", () => {
  const example = parseEnvText(readFileSync(path.join(repoRoot, "config", "demo.env.example"), "utf8"));
  const problems = checkDemoValues(example, { purpose: "build" });
  assert.ok(problems.some((p) => p.startsWith("FIREBASE_PROJECT_ID still holds")));
  assert.ok(problems.some((p) => p.startsWith("NEXT_PUBLIC_DEMO_PASSWORD_HINT still holds")));
});

test("a complete configuration passes for build and seed", () => {
  assert.deepEqual(checkDemoValues(good, { purpose: "build" }), []);
  assert.deepEqual(checkDemoValues(good, { purpose: "seed", needPassword: true }), []);
});

test("typos, wrong emails, short passwords and bad origins are refused", () => {
  const cases = [
    [{ ...good, NEXT_PUBLIC_FIREBASE_APIKEY: "x" }, /unknown variable/],
    [{ ...good, NEXT_PUBLIC_DEMO_ADMIN_EMAIL: "someone@example.com" }, /must be demo-admin@/],
    [{ ...good, NEXT_PUBLIC_DEMO_PASSWORD_HINT: "short" }, /at least 10/],
    [{ ...good, DEMO_ASSET_ORIGIN: "https://demo.example.com/path" }, /https origin/],
    [{ ...good, NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME: "" }, /CLOUDINARY_CLOUD_NAME is empty/],
  ];
  for (const [values, pattern] of cases) {
    const problems = checkDemoValues(values, { purpose: "build" });
    assert.ok(problems.some((p) => pattern.test(p)), `${pattern}: ${problems.join(" | ")}`);
  }
});

test("seed passwords must equal the public hint (CI)", () => {
  const ok = checkDemoValues(good, { purpose: "seed", needPassword: true, passwords: { DEMO_ADMIN_PASSWORD: "a-public-demo-pass", DEMO_OPS_PASSWORD: "a-public-demo-pass" } });
  assert.deepEqual(ok, []);
  const bad = checkDemoValues(good, { purpose: "seed", needPassword: true, passwords: { DEMO_ADMIN_PASSWORD: "a-public-demo-pass", DEMO_OPS_PASSWORD: "different-password" } });
  assert.equal(bad.length, 1);
  assert.match(bad[0], /DEMO_OPS_PASSWORD must equal/);
});

test("the parser handles quotes, comments and CRLF, and refuses duplicates and junk", () => {
  assert.deepEqual(parseEnvText('# c\r\nA="x y"\r\nB=\'z\'\r\nC=\r\n'), { A: "x y", B: "z", C: "" });
  assert.throws(() => parseEnvText("A=1\nA=2"), /set twice/);
  assert.throws(() => parseEnvText("just text"), /not KEY=VALUE/);
});

test("the child environment drops stray targets and credentials and fixes the mode", () => {
  const base = {
    PATH: "/bin",
    NEXT_PUBLIC_INSTANCE_MODE: "production",
    NEXT_PUBLIC_SOMETHING_ELSE: "leak",
    FIREBASE_TOKEN: "token",
    GCLOUD_PROJECT: "client-project",
    GITHUB_SHA: "abc",
    FIRESTORE_EMULATOR_HOST: "127.0.0.1:8080",
    FORBIDDEN_FIREBASE_PROJECT_IDS: "client-project",
    GOOGLE_APPLICATION_CREDENTIALS: "/adc.json",
  };
  const env = productEnv(base, good, { projectId: "fleet-suite-demo" });
  assert.equal(env.PATH, "/bin");
  assert.equal(env.NEXT_PUBLIC_INSTANCE_MODE, "demo");
  assert.equal(env.FLEET_SUITE_INSTANCE, "demo");
  assert.equal(env.NEXT_PUBLIC_FIREBASE_PROJECT_ID, "fleet-suite-demo");
  assert.equal(env.NEXT_PUBLIC_USE_FIREBASE_EMULATORS, "false");
  assert.equal(env.FORBIDDEN_FIREBASE_PROJECT_IDS, "client-project");
  assert.equal(env.GOOGLE_APPLICATION_CREDENTIALS, "/adc.json");
  for (const gone of ["NEXT_PUBLIC_SOMETHING_ELSE", "FIREBASE_TOKEN", "GCLOUD_PROJECT", "GITHUB_SHA", "FIRESTORE_EMULATOR_HOST", "DEMO_ADMIN_PASSWORD"]) {
    assert.equal(env[gone], undefined, gone);
  }
  assert.equal(env.NEXT_PUBLIC_RECAPTCHA_ENTERPRISE_SITE_KEY, undefined); // empty stays unset

  const seeding = productEnv(base, good, { projectId: "demo-x", emulator: { firestore: "h:1", auth: "h:2" }, withPassword: true });
  assert.equal(seeding.DEMO_ADMIN_PASSWORD, "a-public-demo-pass");
  assert.equal(seeding.DEMO_OPS_PASSWORD, "a-public-demo-pass");
  assert.equal(seeding.FIRESTORE_EMULATOR_HOST, "h:1");
  assert.equal(seeding.FIREBASE_AUTH_EMULATOR_HOST, "h:2");
});
