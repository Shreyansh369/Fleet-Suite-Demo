/*
 * Application Default Credentials (ADC) for local seeds and resets.
 *
 * The product's seed uses the Firebase Admin SDK, which signs in with
 * ADC. On the owner's machine ADC comes from
 *
 *     gcloud auth application-default login
 *     gcloud auth application-default set-quota-project <demo project id>
 *
 * Before any seed, reset or verify against the real project, the local
 * scripts print the ADC account and quota project and refuse unless:
 *   - the credentials are a user login ("authorized_user"), not a
 *     service-account key file or any other kind (no key files: CLAUDE.md);
 *   - the quota project is the demo project (same sha256 check as the
 *     target), so Auth admin calls are billed to, and allowed by, the
 *     demo project only;
 *   - an access token can be obtained (the login has not expired).
 *
 * The account email comes from Google's tokeninfo endpoint for a fresh
 * access token. It is printed for the owner to see, never stored. The
 * token itself and the ADC file's path are never printed.
 */

import { readFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import process from "node:process";

import { run } from "./run.mjs";
import { hashProjectId } from "./target.mjs";

/** Where gcloud keeps the ADC file on this machine. */
export function adcFilePath(env = process.env, platform = process.platform) {
  if (String(env.GOOGLE_APPLICATION_CREDENTIALS ?? "").trim() !== "") {
    return { file: env.GOOGLE_APPLICATION_CREDENTIALS.trim(), fromVariable: true };
  }

  let configDir;
  if (String(env.CLOUDSDK_CONFIG ?? "").trim() !== "") {
    configDir = env.CLOUDSDK_CONFIG.trim();
  } else if (platform === "win32") {
    configDir = path.join(env.APPDATA ?? path.join(os.homedir(), "AppData", "Roaming"), "gcloud");
  } else {
    configDir = path.join(os.homedir(), ".config", "gcloud");
  }

  return { file: path.join(configDir, "application_default_credentials.json"), fromVariable: false };
}

/**
 * Lists every problem with the parsed ADC file for `expectedHash`
 * (the demo project's sha256). Pure; tests/adc.test.mjs.
 */
export function checkAdcFile(credentials, expectedHash) {
  if (typeof credentials !== "object" || credentials === null) {
    return ["the ADC file is not a JSON object"];
  }

  const problems = [];

  if (credentials.type !== "authorized_user") {
    problems.push(
      `the ADC credentials are of type ${JSON.stringify(credentials.type)}; only a user login (gcloud auth application-default login) is allowed, never a service-account key file`,
    );
  }

  const quota = String(credentials.quota_project_id ?? "").trim();
  if (quota === "") {
    problems.push("no quota project is set: run gcloud auth application-default set-quota-project <demo project id>");
  } else if (hashProjectId(quota) !== expectedHash) {
    problems.push(`the quota project (${quota}) is not the demo project: run gcloud auth application-default set-quota-project <demo project id>`);
  }

  return problems;
}

/* The account behind an access token, from Google's tokeninfo endpoint. */
async function tokenEmail(token, fetchImpl) {
  const response = await fetchImpl(`https://oauth2.googleapis.com/tokeninfo?access_token=${encodeURIComponent(token)}`);
  if (!response.ok) {
    throw new Error(`tokeninfo answered ${response.status}`);
  }
  const info = await response.json();
  return typeof info.email === "string" && info.email !== "" ? info.email : "(not in the token: the login has no email scope)";
}

/**
 * Prints the ADC account and quota project, and throws unless they
 * pass the checks above. Returns { account, quotaProject }.
 */
export async function assertAdc(expectedHash, { env = process.env, fetchImpl = fetch } = {}) {
  const { file, fromVariable } = adcFilePath(env);

  /*
   * The file's path is never printed (CLAUDE.md: no script echoes
   * environment values, tokens or credential paths); only where it
   * comes from.
   */
  console.log("\n== Application Default Credentials (used by the seed)");
  console.log(`   source:        ${fromVariable ? "GOOGLE_APPLICATION_CREDENTIALS" : "the gcloud configuration folder"}`);

  let credentials;
  try {
    credentials = JSON.parse(readFileSync(file, "utf8"));
  } catch {
    throw new Error(
      `No readable ADC file in ${fromVariable ? "GOOGLE_APPLICATION_CREDENTIALS" : "the gcloud configuration folder"}. Run: gcloud auth application-default login (docs/setup.md).`,
    );
  }

  const quotaProject = String(credentials.quota_project_id ?? "").trim() || "(none)";
  /* Only the kind of login is shown, never anything else from the file. */
  const kind = String(credentials.type ?? "(none)");
  console.log(`   type:          ${kind}`);
  console.log(`   quota project: ${quotaProject}`);

  /* A key file is refused before it is used for anything. */
  const problems = checkAdcFile(credentials, expectedHash);
  if (problems.length > 0) {
    throw new Error(`Refusing these credentials:\n  - ${problems.join("\n  - ")}`);
  }

  let account;
  try {
    const token = run("gcloud", ["auth", "application-default", "print-access-token"], { capture: true, env });
    account = await tokenEmail(token, fetchImpl);
  } catch (error) {
    throw new Error(
      `Could not get an access token from ADC (${error instanceof Error ? error.message.split("\n")[0] : error}). ` +
        "Run: gcloud auth application-default login",
    );
  }

  console.log(`   account:       ${account}`);
  return { account, quotaProject };
}
