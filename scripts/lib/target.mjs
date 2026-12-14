/*
 * Fleet Suite Demo — the "exactly this project" check.
 *
 * This repository may deploy to and seed exactly one Firebase project:
 * the demo project whose sha256 is committed in
 * config/demo-project.sha256. Every script that reaches a real project
 * calls assertDemoTarget first; the product's own guard (deny list,
 * --confirm) runs after it, inside the product's scripts.
 *
 * Emulator mode exists so the scripts can be tested without any
 * Google login. In that mode the hash check is replaced by two others:
 * the id must start with "demo-" (the Firebase emulators' offline
 * prefix, which Google never serves) and the emulator hosts must be
 * set, so the Admin SDK talks to the local emulators. A "demo-" id is
 * never accepted outside emulator mode, and emulator hosts are never
 * accepted outside it either (a seed that silently went to the
 * emulator would look like a seed of the real demo).
 *
 * The check functions are pure (tests/target.test.mjs).
 */

import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import path from "node:path";

import { REPO_ROOT } from "./paths.mjs";

export const HASH_FILE = path.join(REPO_ROOT, "config", "demo-project.sha256");

/* Firebase project ids: 6–30 of a-z, 0-9 and "-", starting with a letter. */
export const PROJECT_ID_PATTERN = /^[a-z][a-z0-9-]{4,28}[a-z0-9]$/;

/* Variables that point the Admin SDK at the local emulators. */
export const EMULATOR_VARIABLES = ["FIRESTORE_EMULATOR_HOST", "FIREBASE_AUTH_EMULATOR_HOST"];

/** Trimmed, lower-case: the form that is hashed (as the product does). */
export function normaliseProjectId(projectId) {
  return String(projectId ?? "").trim().toLowerCase();
}

export function hashProjectId(projectId) {
  return createHash("sha256").update(normaliseProjectId(projectId)).digest("hex");
}

/*
 * Parses config/demo-project.sha256: exactly one 64-character hex
 * digest; blank lines and "#" comments are ignored. Anything else is an
 * error, so a damaged file can never match every project.
 */
export function parseHashFile(text) {
  const lines = String(text ?? "")
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line !== "" && !line.startsWith("#"));

  if (lines.length !== 1 || !/^[0-9a-f]{64}$/i.test(lines[0])) {
    throw new Error("config/demo-project.sha256 must hold exactly one sha256 hex digest.");
  }

  return lines[0].toLowerCase();
}

export function readExpectedHash(file = HASH_FILE) {
  let text;
  try {
    text = readFileSync(file, "utf8");
  } catch {
    throw new Error(`Cannot read ${file}; the target check refuses to run without it.`);
  }
  return parseHashFile(text);
}

/**
 * Lists every reason `projectId` is not an acceptable target.
 * Empty means acceptable.
 *
 *   expectedHash  the digest from config/demo-project.sha256
 *   emulator      true only for local emulator runs
 *   env           the environment the product scripts will see
 */
export function checkDemoTarget(projectId, { expectedHash, emulator = false, env = {} }) {
  const problems = [];
  const id = normaliseProjectId(projectId);

  if (id === "") {
    return ["no project id was given (FIREBASE_PROJECT_ID)"];
  }

  if (!PROJECT_ID_PATTERN.test(id)) {
    problems.push("the project id is not a valid Firebase project id");
  }

  const emulatorHostsSet = EMULATOR_VARIABLES.filter((name) => String(env[name] ?? "").trim() !== "");

  if (emulator) {
    if (!id.startsWith("demo-")) {
      problems.push('emulator mode needs a project id that starts with "demo-"');
    }
    for (const name of EMULATOR_VARIABLES) {
      if (!emulatorHostsSet.includes(name)) {
        problems.push(`emulator mode needs ${name} to be set`);
      }
    }
  } else {
    if (hashProjectId(id) !== expectedHash) {
      problems.push("sha256(project id) does not match config/demo-project.sha256: this is not the demo project");
    }
    if (id.startsWith("demo-")) {
      problems.push('a "demo-" id is an emulator id; use emulator mode for it');
    }
    if (emulatorHostsSet.length > 0) {
      problems.push(`${emulatorHostsSet.join(" and ")} must not be set for a run against the real demo project`);
    }
  }

  return problems;
}

/**
 * Throws unless the target is acceptable; returns the normalised id.
 */
export function assertDemoTarget(projectId, options) {
  const problems = checkDemoTarget(projectId, options);
  if (problems.length > 0) {
    throw new Error(`Refusing this target:\n  - ${problems.join("\n  - ")}`);
  }
  return normaliseProjectId(projectId);
}
