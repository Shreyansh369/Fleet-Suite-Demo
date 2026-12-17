/*
 * Demo configuration: reading config/demo.env.local, checking it, and
 * building the exact environment the product's build and seed see.
 *
 * The same checks run in CI on the GitHub `demo` environment's values
 * (scripts/check-demo-env.mjs), so a mistake is caught before a build
 * or a seed in both places.
 *
 * The product reads only environment variables; nothing is ever
 * written into the product checkout. The child environment starts
 * from this process's environment with every variable that could
 * change the target or the build removed, then adds the demo values,
 * so a stray NEXT_PUBLIC_* or FIREBASE_TOKEN in the owner's shell
 * cannot leak into a demo build or redirect a command.
 */

import { readFileSync } from "node:fs";

/* =========================================================
   The variables
   ========================================================= */

/* The emails the product's demo dataset seeds (docs/demo-integration.md at v0.1.0). */
export const DEMO_ADMIN_EMAIL = "demo-admin@fleet-suite-demo.example.com";
export const DEMO_OPS_EMAIL = "demo-ops@fleet-suite-demo.example.com";

/* Needed for a build (all NEXT_PUBLIC_*, baked into the public bundle). */
export const BUILD_REQUIRED = [
  "NEXT_PUBLIC_FIREBASE_API_KEY",
  "NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN",
  "NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID",
  "NEXT_PUBLIC_FIREBASE_APP_ID",
  "NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME",
  "NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET",
  "NEXT_PUBLIC_DEMO_ADMIN_EMAIL",
  "NEXT_PUBLIC_DEMO_OPS_EMAIL",
  "NEXT_PUBLIC_DEMO_PASSWORD_HINT",
];

export const BUILD_OPTIONAL = ["NEXT_PUBLIC_RECAPTCHA_ENTERPRISE_SITE_KEY", "NEXT_PUBLIC_PRODUCT_NAME"];

/* Every key config/demo.env.local may hold. Anything else is a typo. */
export const ALLOWED_KEYS = ["FIREBASE_PROJECT_ID", ...BUILD_REQUIRED, ...BUILD_OPTIONAL, "DEMO_ASSET_ORIGIN"];

/*
 * Removed from the inherited environment before any product command:
 * anything that sets the build, the target project or other
 * credentials. GOOGLE_APPLICATION_CREDENTIALS stays (scripts/lib/adc.mjs
 * checks it is not a key file), and so does FORBIDDEN_FIREBASE_PROJECT_IDS
 * (it only adds to the product guard's deny list).
 */
export function isScrubbed(name) {
  const upper = name.toUpperCase();
  if (upper === "FORBIDDEN_FIREBASE_PROJECT_IDS") return false;
  return (
    upper.startsWith("NEXT_PUBLIC_") ||
    upper.startsWith("FLEET_SUITE_") ||
    upper.startsWith("DEMO_") ||
    upper.startsWith("FIREBASE_") ||
    upper.startsWith("FIRESTORE_") ||
    ["GCLOUD_PROJECT", "GOOGLE_CLOUD_PROJECT", "CLOUDSDK_CORE_PROJECT", "GITHUB_SHA"].includes(upper)
  );
}

/* Values copied from config/demo.env.example that were never replaced. */
const PLACEHOLDER = /placeholder|your-|change-me|^0+$|^1:0+:web:0+$/i;

/* =========================================================
   Parsing
   ========================================================= */

/**
 * Parses KEY=VALUE lines. "#" starts a comment line; values may be
 * wrapped in single or double quotes; there is no interpolation.
 * Duplicate keys and malformed lines are errors.
 */
export function parseEnvText(text) {
  const values = {};
  const problems = [];

  String(text ?? "")
    .split(/\r?\n/)
    .forEach((rawLine, index) => {
      const line = rawLine.trim();
      if (line === "" || line.startsWith("#")) return;

      const match = /^([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)$/.exec(line);
      if (!match) {
        problems.push(`line ${index + 1} is not KEY=VALUE`);
        return;
      }

      const [, key, rawValue] = match;
      let value = rawValue;
      const quoted = /^(['"])(.*)\1$/.exec(value);
      if (quoted) value = quoted[2];

      if (Object.hasOwn(values, key)) {
        problems.push(`${key} is set twice (line ${index + 1})`);
      }
      values[key] = value.trim();
    });

  if (problems.length > 0) {
    throw new Error(`The env file is malformed:\n  - ${problems.join("\n  - ")}`);
  }
  return values;
}

export function readEnvFile(file) {
  let text;
  try {
    text = readFileSync(file, "utf8");
  } catch {
    throw new Error(`Cannot read ${file}. Copy config/demo.env.example to config/demo.env.local and fill it in (docs/setup.md).`);
  }
  return parseEnvText(text);
}

/* =========================================================
   Checks
   ========================================================= */

/**
 * Lists every problem with the demo values for `purpose`:
 *   "build"  everything a demo build needs;
 *   "seed"   the project id, the shared password (for a real write)
 *            and the asset origin;
 *   "target" the project id only (dry runs, verify).
 *
 * `passwords` (CI only) are DEMO_ADMIN_PASSWORD / DEMO_OPS_PASSWORD
 * from secrets: both must equal the public password hint, or the
 * one-click sign-in signs in with a password that does not work.
 */
export function checkDemoValues(values, { purpose, emulator = false, needPassword = false, passwords } = {}) {
  const problems = [];
  const get = (key) => String(values[key] ?? "").trim();

  const unknown = Object.keys(values).filter((key) => !ALLOWED_KEYS.includes(key));
  if (unknown.length > 0) {
    problems.push(`unknown variable(s): ${unknown.join(", ")} (allowed: see config/demo.env.example)`);
  }

  if (get("FIREBASE_PROJECT_ID") === "") {
    problems.push("FIREBASE_PROJECT_ID is empty");
  }

  const required = purpose === "build" ? BUILD_REQUIRED : [];
  for (const key of required) {
    if (get(key) === "") problems.push(`${key} is empty`);
  }

  /* Placeholders are fine against the emulators, never for the real project. */
  if (!emulator) {
    for (const key of [...required, "FIREBASE_PROJECT_ID"]) {
      if (get(key) !== "" && PLACEHOLDER.test(get(key))) {
        problems.push(`${key} still holds the example placeholder`);
      }
    }
  }

  if (purpose === "build") {
    if (get("NEXT_PUBLIC_DEMO_ADMIN_EMAIL") !== "" && get("NEXT_PUBLIC_DEMO_ADMIN_EMAIL") !== DEMO_ADMIN_EMAIL) {
      problems.push(`NEXT_PUBLIC_DEMO_ADMIN_EMAIL must be ${DEMO_ADMIN_EMAIL} (fixed by the product's demo dataset)`);
    }
    if (get("NEXT_PUBLIC_DEMO_OPS_EMAIL") !== "" && get("NEXT_PUBLIC_DEMO_OPS_EMAIL") !== DEMO_OPS_EMAIL) {
      problems.push(`NEXT_PUBLIC_DEMO_OPS_EMAIL must be ${DEMO_OPS_EMAIL} (fixed by the product's demo dataset)`);
    }
  }

  if (purpose === "build" || needPassword) {
    const hint = get("NEXT_PUBLIC_DEMO_PASSWORD_HINT");
    if (hint.length < 10) {
      problems.push("NEXT_PUBLIC_DEMO_PASSWORD_HINT (the shared demo password) must be at least 10 characters");
    }
    if (passwords) {
      for (const [name, value] of Object.entries(passwords)) {
        if (String(value ?? "") !== hint) {
          problems.push(`${name} must equal NEXT_PUBLIC_DEMO_PASSWORD_HINT (the password is public by design; see docs/runbook.md)`);
        }
      }
    }
  }

  const origin = get("DEMO_ASSET_ORIGIN");
  if (origin !== "" && !/^https:\/\/[a-z0-9.-]+(:\d+)?$/i.test(origin)) {
    problems.push("DEMO_ASSET_ORIGIN must be an https origin with no path, e.g. https://<project>.web.app");
  }

  return problems;
}

export function assertDemoValues(values, options) {
  const problems = checkDemoValues(values, options);
  if (problems.length > 0) {
    throw new Error(`The demo configuration is not usable:\n  - ${problems.join("\n  - ")}`);
  }
}

/* =========================================================
   The child environment
   ========================================================= */

/**
 * The environment for product commands.
 *
 *   base       normally process.env
 *   values     the demo values (from the env file)
 *   projectId  the checked target id
 *   emulator   { firestore, auth } hosts for emulator runs, or null
 *   withPassword  set DEMO_ADMIN_PASSWORD / DEMO_OPS_PASSWORD (a real seed)
 */
export function productEnv(base, values, { projectId, emulator = null, withPassword = false }) {
  const env = {};
  for (const [name, value] of Object.entries(base)) {
    if (!isScrubbed(name)) env[name] = value;
  }

  for (const key of [...BUILD_REQUIRED, ...BUILD_OPTIONAL]) {
    const value = String(values[key] ?? "").trim();
    if (value !== "") env[key] = value;
  }

  env.NEXT_PUBLIC_INSTANCE_MODE = "demo";
  env.FLEET_SUITE_INSTANCE = "demo";
  env.NEXT_PUBLIC_FIREBASE_PROJECT_ID = projectId;
  env.NEXT_PUBLIC_USE_FIREBASE_EMULATORS = emulator ? "true" : "false";

  if (emulator) {
    env.FIRESTORE_EMULATOR_HOST = emulator.firestore;
    env.FIREBASE_AUTH_EMULATOR_HOST = emulator.auth;
  }

  if (withPassword) {
    const hint = String(values.NEXT_PUBLIC_DEMO_PASSWORD_HINT ?? "").trim();
    env.DEMO_ADMIN_PASSWORD = hint;
    env.DEMO_OPS_PASSWORD = hint;
  }

  return env;
}

/** The --asset-origin argument for the seed, or [] for the default. */
export function assetOriginArguments(values) {
  const origin = String(values.DEMO_ASSET_ORIGIN ?? "").trim();
  return origin === "" ? [] : ["--asset-origin", origin];
}
