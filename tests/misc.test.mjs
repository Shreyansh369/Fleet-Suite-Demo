/* ADC checks, the pin, argument handling and the smoke-test checks. */

import assert from "node:assert/strict";
import path from "node:path";
import { test } from "node:test";

import { adcFilePath, checkAdcFile } from "../scripts/lib/adc.mjs";
import { parsePin, readPin } from "../scripts/lib/product.mjs";
import { checkArguments, parseArguments, UsageError } from "../scripts/lib/run.mjs";
import { hashProjectId } from "../scripts/lib/target.mjs";
import { checkServedBuildInfo, smokeTest } from "../scripts/smoke.mjs";

const demoHash = hashProjectId("fleet-suite-demo");

test("ADC: a user login with the demo quota project passes; anything else is refused", () => {
  assert.deepEqual(checkAdcFile({ type: "authorized_user", quota_project_id: "fleet-suite-demo" }, demoHash), []);
  assert.match(checkAdcFile({ type: "service_account", quota_project_id: "fleet-suite-demo" }, demoHash)[0], /never a service-account key file/);
  assert.match(checkAdcFile({ type: "external_account", quota_project_id: "fleet-suite-demo" }, demoHash)[0], /only a user login/);
  assert.match(checkAdcFile({ type: "authorized_user" }, demoHash)[0], /no quota project/);
  assert.match(checkAdcFile({ type: "authorized_user", quota_project_id: "other-project" }, demoHash)[0], /not the demo project/);
});

test("ADC: the file is found where gcloud keeps it on Windows and Linux", () => {
  assert.equal(
    adcFilePath({ APPDATA: "C:\\Users\\me\\AppData\\Roaming" }, "win32").file,
    path.join("C:\\Users\\me\\AppData\\Roaming", "gcloud", "application_default_credentials.json"),
  );
  assert.match(adcFilePath({}, "linux").file, /\.config[\\/]gcloud[\\/]application_default_credentials\.json$/);
  assert.deepEqual(adcFilePath({ GOOGLE_APPLICATION_CREDENTIALS: "/x.json" }, "linux"), { file: "/x.json", fromVariable: true });
});

test("the pin is one release tag", () => {
  assert.equal(readPin(), "v0.2.0");
  assert.equal(parsePin("v1.2.3\r\n"), "v1.2.3");
  for (const bad of ["", "main", "v1.2", "v1.2.3\nv1.2.4", "1.2.3", "v1.2.3; rm -rf /"]) {
    assert.throws(() => parsePin(bad), undefined, bad);
  }
});

test("arguments: unknown options are usage errors; shell-unsafe arguments are refused", () => {
  assert.throws(() => parseArguments(["--aply"], { flags: ["--apply"] }), UsageError);
  assert.throws(() => parseArguments(["--env"], { values: ["--env"] }), UsageError);
  const parsed = parseArguments(["--apply", "--env", "x.env"], { flags: ["--apply"], values: ["--env"] });
  assert.ok(parsed.flags.has("--apply"));
  assert.equal(parsed.values["--env"], "x.env");

  assert.doesNotThrow(() => checkArguments(["pnpm", "exec", "firebase", "deploy", "--only", "firestore:rules,firestore:indexes,hosting"]));
  for (const bad of ["a b", "a&b", "a|b", "%PATH%", "a\"b", "a;b", "$(x)", "a>b"]) {
    assert.throws(() => checkArguments([bad]), /unsafe/, bad);
  }
});

const served = { projectId: "fleet-suite-demo", instance: "demo", mode: "demo", version: "0.1.0", gitSha: "e6a2fbe", builtAt: "x" };

test("smoke test: build-info must name the project, demo mode, the version and the commit", () => {
  assert.deepEqual(checkServedBuildInfo(served, { projectId: "fleet-suite-demo", version: "0.1.0", gitSha: "e6a2fbe" }), []);
  assert.equal(checkServedBuildInfo({ ...served, mode: "production" }, { projectId: "fleet-suite-demo", version: "0.1.0" }).length, 1);
  assert.equal(checkServedBuildInfo({ ...served, projectId: "other" }, { projectId: "fleet-suite-demo", version: "0.1.0" }).length, 1);
  assert.equal(checkServedBuildInfo(served, { projectId: "fleet-suite-demo", version: "0.2.0" }).length, 1);
  assert.equal(checkServedBuildInfo(served, { projectId: "fleet-suite-demo", version: "0.1.0", gitSha: "other" }).length, 1);
});

test("smoke test: passes against a healthy site and fails on a wrong one (stub fetch)", async () => {
  const site = (info, status = 200) => async (url) => ({
    status: url.includes("/nope") ? 404 : status,
    ok: status === 200,
    json: async () => info,
  });
  await smokeTest({ projectId: "fleet-suite-demo", version: "0.1.0", fetchImpl: site(served), delayMs: 1 });
  await assert.rejects(
    smokeTest({ projectId: "fleet-suite-demo", version: "0.1.0", fetchImpl: site({ ...served, mode: "production" }), delayMs: 1 }),
    /mode is "production"/,
  );
  await assert.rejects(smokeTest({ projectId: "fleet-suite-demo", version: "0.1.0", fetchImpl: site(served, 404), delayMs: 1 }), /HTTP 404/);
});
