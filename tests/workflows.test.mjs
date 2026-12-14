/*
 * Public-repository rules for the workflows and scripts (CLAUDE.md,
 * "Public repository"). Fleet-Suite-Demo is public: anyone can open a
 * pull request, and a pull_request workflow runs the PR's code.
 *
 *   1. No workflow or action uses pull_request_target.
 *   2. A workflow triggered by pull_request references no secret, no
 *      `environment:` and no `id-token`, and its permissions are
 *      `contents: read` only.
 *   3. Secrets appear only as the whole value of an `env:` or `with:`
 *      entry (`NAME: ${{ secrets.NAME }}`), never inside a `run:` script,
 *      so GitHub masks them and no command line carries them.
 *   4. No workflow prints its environment: no `set -x`, `printenv`, bare
 *      `env`, or `echo` of a variable other than writing to $GITHUB_OUTPUT.
 *   5. No script prints an environment value, a token, a password or a
 *      credential file path.
 *
 * The YAML checks are text-based (no dependencies): comments are removed
 * first, so these rules can be explained in the files themselves.
 */

import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

function filesUnder(dir, pattern) {
  const out = [];
  for (const name of readdirSync(dir)) {
    const full = path.join(dir, name);
    if (statSync(full).isDirectory()) out.push(...filesUnder(full, pattern));
    else if (pattern.test(name)) out.push(full);
  }
  return out;
}

/* YAML without comments: whole-line comments dropped, trailing " # …" cut. */
function stripComments(text) {
  return text
    .split(/\r?\n/)
    .filter((line) => !line.trim().startsWith("#"))
    .map((line) => line.replace(/\s+#.*$/, ""))
    .join("\n");
}

/* The event names under the top-level `on:` key. */
export function triggers(yaml) {
  const lines = stripComments(yaml).split("\n");
  const index = lines.findIndex((line) => /^["']?on["']?:/.test(line));
  if (index === -1) return [];

  const inline = lines[index].replace(/^["']?on["']?:\s*/, "").trim();
  if (inline !== "") {
    return inline.replace(/^\[|\]$/g, "").split(",").map((event) => event.trim()).filter(Boolean);
  }

  const block = [];
  for (const line of lines.slice(index + 1)) {
    if (line.trim() === "") continue;
    if (!/^\s/.test(line)) break;
    block.push(line);
  }
  const indent = Math.min(...block.map((line) => line.match(/^\s*/)[0].length));
  return block
    .filter((line) => line.match(/^\s*/)[0].length === indent)
    .map((line) => line.trim().replace(/^-\s*/, "").replace(/:.*$/, ""));
}

const workflowFiles = filesUnder(path.join(repoRoot, ".github", "workflows"), /\.ya?ml$/);
const actionFiles = filesUnder(path.join(repoRoot, ".github", "actions"), /\.ya?ml$/);

test("the trigger parser reads block and inline forms", () => {
  assert.deepEqual(triggers("on:\n  push:\n    branches: [x]\n  workflow_dispatch:\njobs: {}"), ["push", "workflow_dispatch"]);
  assert.deepEqual(triggers("on: [push, pull_request]\njobs: {}"), ["push", "pull_request"]);
  assert.deepEqual(triggers("# pull_request_target\non:\n  pull_request:\n"), ["pull_request"]);
});

test("there are workflows to check", () => {
  assert.ok(workflowFiles.length >= 4, workflowFiles.join(", "));
});

test("1. no workflow or action uses pull_request_target", () => {
  for (const file of [...workflowFiles, ...actionFiles]) {
    assert.doesNotMatch(stripComments(readFileSync(file, "utf8")), /pull_request_target/, file);
  }
});

test("2. pull_request workflows hold no secrets, environment or id-token, and read-only permissions", () => {
  let checked = 0;
  for (const file of workflowFiles) {
    const yaml = stripComments(readFileSync(file, "utf8"));
    if (!triggers(yaml).some((event) => event.startsWith("pull_request"))) continue;
    checked += 1;
    assert.doesNotMatch(yaml, /secrets\./, `${file} references a secret`);
    assert.doesNotMatch(yaml, /^\s*environment\s*:/m, `${file} uses an environment`);
    assert.doesNotMatch(yaml, /id-token/, `${file} asks for id-token`);
    assert.doesNotMatch(yaml, /\.github\/actions\/product-setup/, `${file} uses the deploy-key action`);
    assert.match(yaml, /^permissions:\s*\n\s+contents:\s*read\s*\n(?!\s+\S)/m, `${file} must have permissions: contents: read only`);
  }
  assert.ok(checked >= 1, "no pull_request workflow was found to check");
});

test("3. secrets are only whole env/with values, never inside run scripts", () => {
  for (const file of [...workflowFiles, ...actionFiles]) {
    stripComments(readFileSync(file, "utf8"))
      .split("\n")
      .forEach((line, index) => {
        if (!line.includes("secrets.")) return;
        assert.match(line, /^\s+[A-Za-z_][A-Za-z0-9_-]*:\s*\$\{\{\s*secrets\.[A-Z0-9_]+\s*\}\}\s*$/, `${file}:${index + 1}: ${line.trim()}`);
      });
  }
});

test("4. no workflow prints its environment", () => {
  for (const file of [...workflowFiles, ...actionFiles]) {
    stripComments(readFileSync(file, "utf8"))
      .split("\n")
      .forEach((line, index) => {
        const where = `${file}:${index + 1}: ${line.trim()}`;
        assert.doesNotMatch(line, /\bset\s+-[a-z]*x|\bprintenv\b|^\s*(run:\s*)?env\s*$|ACTIONS_STEP_DEBUG/, where);
        if (/\becho\b/.test(line)) {
          /* Only $(command) substitutions and $GITHUB_OUTPUT may appear. */
          const rest = line.replace(/\$\([^)]*\)/g, "").replace(/"?\$GITHUB_OUTPUT"?/g, "");
          assert.doesNotMatch(rest, /\$/, where);
        }
      });
  }
});

test("5. no script prints an environment value, a token, a password or a credential path", () => {
  const scripts = filesUnder(path.join(repoRoot, "scripts"), /\.mjs$/);
  const forbidden = [/process\.env/, /\$\{\s*token\b/i, /\$\{\s*file\b/, /\$\{\s*credentials\b/, /PASSWORD\s*\}/, /\$\{\s*hint\b/, /\$\{\s*(env|values)\s*[.[]/];
  for (const file of scripts) {
    const lines = readFileSync(file, "utf8").split(/\r?\n/);
    lines.forEach((line, index) => {
      if (!/console\.(log|error|warn|info)\(/.test(line)) return;
      /* A console call can span a few lines; check up to its closing ");". */
      let call = line;
      for (let next = index + 1; !/\);\s*$/.test(call) && next < Math.min(lines.length, index + 6); next += 1) call += lines[next];
      for (const pattern of forbidden) {
        assert.doesNotMatch(call, pattern, `${path.relative(repoRoot, file)}:${index + 1}: ${line.trim()}`);
      }
    });
  }
});
