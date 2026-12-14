#!/usr/bin/env node
/*
 * Installs the Fleet Suite Demo pre-push guard into this checkout.
 *
 *     node scripts/install-git-guards.mjs
 *
 * Run it once per clone, before any other git command (CLAUDE.md).
 *
 * It writes, in the hooks directory (`git rev-parse --git-path hooks`,
 * so core.hooksPath is respected):
 *   fleet-suite-demo-check-push.mjs   a copy of scripts/git-guard/check-push.mjs
 *   pre-push                          a small sh wrapper that runs it with node
 *
 * Git for Windows runs hook wrappers through its bundled sh, so this
 * works from Command Prompt too; the guard itself is Node.
 *
 * Before installing, it checks that the checkout's top level is the
 * folder this script lives in, and reports any configured remote that
 * the guard would refuse. An existing pre-push hook that this script
 * did not write is never overwritten. Re-running is safe.
 *
 * Exit codes: 0 installed; 1 refused (foreign hook, wrong checkout).
 */

import { execFileSync } from "node:child_process";
import { chmodSync, copyFileSync, existsSync, mkdirSync, readFileSync, realpathSync, writeFileSync } from "node:fs";
import path from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";

import { checkRemoteUrl } from "./git-guard/check-push.mjs";

/* The line that marks a hook as ours. */
export const MARKER = "# fleet-suite-demo-git-guard";

const here = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(here, "..");
const checkerSource = path.join(here, "git-guard", "check-push.mjs");
const CHECKER_NAME = "fleet-suite-demo-check-push.mjs";

function git(args) {
  return execFileSync("git", args, { cwd: repoRoot, encoding: "utf8" }).trim();
}

function main() {
  const topLevel = git(["rev-parse", "--show-toplevel"]);

  /* realpath on both sides: Windows drive-letter case and symlinks. */
  if (realpathSync(topLevel).toLowerCase() !== realpathSync(repoRoot).toLowerCase()) {
    console.error(`Refusing: the git top level is ${topLevel}, not this repository (${repoRoot}).`);
    return 1;
  }

  const hooksDir = path.resolve(topLevel, git(["rev-parse", "--git-path", "hooks"]));
  mkdirSync(hooksDir, { recursive: true });

  const prePushPath = path.join(hooksDir, "pre-push");
  if (existsSync(prePushPath) && !readFileSync(prePushPath, "utf8").includes(MARKER)) {
    console.error(
      `A pre-push hook that this script did not write already exists at ${prePushPath}.\n` +
        "Merge it by hand or move it aside, then run this script again.",
    );
    return 1;
  }

  copyFileSync(checkerSource, path.join(hooksDir, CHECKER_NAME));

  const wrapper = `#!/bin/sh
${MARKER}
# Installed by scripts/install-git-guards.mjs (Fleet-Suite-Demo).
# Refuses any push to a remote other than Shreyansh369/Fleet-Suite-Demo,
# any remote URL naming advance-auto-rentals or Fleet-Suite-Production,
# and any force-push or remote branch deletion.
# Git calls this as: pre-push <remote-name> <remote-url>, refs on stdin.
exec node "$(dirname "$0")/${CHECKER_NAME}" "$1" "$2"
`;
  writeFileSync(prePushPath, wrapper);
  chmodSync(prePushPath, 0o755);

  console.log(`Installed pre-push guard in ${hooksDir}`);
  console.log("Allowed remote: Shreyansh369/Fleet-Suite-Demo");

  /* Report the remotes now, so a bad one is seen before the first push. */
  const urls = [...new Set(
    git(["remote", "-v"])
      .split(/\r?\n/)
      .map((line) => line.split(/\s+/)[1])
      .filter(Boolean),
  )];

  if (urls.length === 0) {
    console.log("No remote is configured yet.");
  }

  for (const url of urls) {
    const problems = checkRemoteUrl(url);
    console.log(problems.length === 0 ? `Remote OK: ${url}` : `Remote REFUSED: ${url}\n  - ${problems.join("\n  - ")}`);
  }

  return 0;
}

process.exit(main());
