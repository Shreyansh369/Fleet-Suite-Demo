#!/usr/bin/env node
/*
 * Fleet Suite Demo — pre-push guard.
 *
 * Git runs this before every push (scripts/install-git-guards.mjs
 * copies it into the hooks directory and installs a pre-push wrapper):
 *
 *     pre-push <remote-name> <remote-url>
 *     stdin: one line per ref, "<local-ref> <local-sha> <remote-ref> <remote-sha>"
 *
 * A push is refused when:
 *   - the URL being pushed to is not Shreyansh369/Fleet-Suite-Demo;
 *   - any URL configured on any remote of this checkout is not
 *     Fleet-Suite-Demo (so a second remote cannot sit here unnoticed);
 *   - any URL mentions advance-auto-rentals (the client's original
 *     application) or Fleet-Suite-Production (the product repository,
 *     which this repository only ever reads);
 *   - a ref is deleted on the remote, or an update is not a
 *     fast-forward (a force-push). No force-push, ever.
 *
 * Accepted URL forms for Fleet-Suite-Demo, compared case-insensitively:
 *   https://github.com/Shreyansh369/Fleet-Suite-Demo(.git)
 *   git@github.com:Shreyansh369/Fleet-Suite-Demo(.git)
 *   ssh://git@github.com/Shreyansh369/Fleet-Suite-Demo(.git)
 *   http(s)://<loopback host>:<port>/…/Shreyansh369/Fleet-Suite-Demo
 *     (a local Git proxy, such as the one a Claude Code cloud session uses)
 *
 * This file is self-contained (no imports from the repository): the
 * installer copies it into .git/hooks, so the guard keeps working on
 * any branch, including one that predates it.
 *
 * The check functions are pure and exported for tests
 * (tests/git-guard.test.mjs); the I/O is at the bottom.
 */

import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import path from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";

/* owner/repo, lower-case: the only push target. */
export const ALLOWED_REPOSITORY = "shreyansh369/fleet-suite-demo";

/* Substrings that must never appear in any remote URL. */
export const FORBIDDEN_SUBSTRINGS = [
  "advance-auto-rentals",
  "fleet-suite-production",
];

/* A sha of all zeros: the ref does not exist on that side. */
const ZERO_SHA = /^0+$/;

/* =========================================================
   URL checks
   ========================================================= */

/*
 * Splits a remote URL into host and path. Handles real URLs
 * (https://, ssh://, http://) and scp-like SSH ("git@host:path").
 * Returns null for anything else, such as a local folder path.
 */
export function parseRemoteUrl(url) {
  const text = String(url ?? "").trim();

  if (text === "") {
    return null;
  }

  if (!text.includes("://")) {
    /* scp-like syntax: user@host:path (a Windows drive letter "C:\…" has no "@"). */
    const scp = /^[^@/\\\s]+@([^:/\\\s]+):(.+)$/.exec(text);
    return scp ? { protocol: "ssh", host: scp[1].toLowerCase(), path: scp[2] } : null;
  }

  try {
    const parsed = new URL(text);
    return {
      protocol: parsed.protocol.replace(/:$/, ""),
      host: parsed.hostname.toLowerCase().replace(/^\[|\]$/g, ""),
      path: decodeURIComponent(parsed.pathname),
    };
  } catch {
    return null;
  }
}

/* "/Owner/Repo.git/" → "owner/repo". */
function normalisePath(path) {
  return path
    .toLowerCase()
    .replace(/\\/g, "/")
    .replace(/^\/+|\/+$/g, "")
    .replace(/\.git$/, "");
}

function isLoopback(host) {
  return host === "localhost" || host === "::1" || /^127\.\d+\.\d+\.\d+$/.test(host);
}

/**
 * Lists every reason `url` is not an acceptable Fleet-Suite-Demo
 * remote. Empty means acceptable.
 */
export function checkRemoteUrl(url) {
  const problems = [];
  const lower = String(url ?? "").toLowerCase();

  for (const forbidden of FORBIDDEN_SUBSTRINGS) {
    if (lower.includes(forbidden)) {
      problems.push(`the URL mentions "${forbidden}", which this repository must never push to`);
    }
  }

  const parsed = parseRemoteUrl(url);

  if (parsed === null) {
    problems.push("the URL is not a GitHub URL (a local folder or an unreadable URL is not allowed)");
    return problems;
  }

  const repoPath = normalisePath(parsed.path);

  if (parsed.host === "github.com") {
    if (!["https", "ssh"].includes(parsed.protocol)) {
      problems.push(`github.com must be reached over https or ssh, not ${parsed.protocol}`);
    }
    if (repoPath !== ALLOWED_REPOSITORY) {
      problems.push("the URL does not point to Shreyansh369/Fleet-Suite-Demo");
    }
  } else if (isLoopback(parsed.host)) {
    /* A local Git proxy: only the path's end names the repository. */
    if (repoPath !== ALLOWED_REPOSITORY && !repoPath.endsWith(`/${ALLOWED_REPOSITORY}`)) {
      problems.push("the local proxy URL does not end in Shreyansh369/Fleet-Suite-Demo");
    }
  } else {
    problems.push(`the host ${parsed.host} is neither github.com nor a local Git proxy`);
  }

  return problems;
}

/* =========================================================
   Ref update checks
   ========================================================= */

/*
 * Parses pre-push stdin into { localRef, localSha, remoteRef, remoteSha }.
 */
export function parseRefUpdates(text) {
  return String(text ?? "")
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line !== "")
    .map((line) => {
      const [localRef, localSha, remoteRef, remoteSha] = line.split(/\s+/);
      return { localRef, localSha, remoteRef, remoteSha };
    });
}

/**
 * Lists every ref update that deletes a remote ref or is not a
 * fast-forward. `isAncestor(older, newer)` answers whether `older`
 * is an ancestor of `newer` in the local repository (false when
 * `older` is not known locally: the remote then has commits this
 * checkout has never seen, and overwriting them would lose them).
 */
export function checkRefUpdates(updates, isAncestor) {
  const problems = [];

  for (const update of updates) {
    if (ZERO_SHA.test(update.localSha ?? "")) {
      problems.push(`deleting ${update.remoteRef} on the remote is not allowed`);
      continue;
    }

    /* A new ref on the remote is always a plain push. */
    if (ZERO_SHA.test(update.remoteSha ?? "")) {
      continue;
    }

    if (!isAncestor(update.remoteSha, update.localSha)) {
      problems.push(
        `${update.remoteRef} would not be a fast-forward (a force-push, or the remote has commits this checkout lacks): fetch and merge instead`,
      );
    }
  }

  return problems;
}

/* =========================================================
   Hook entry point
   ========================================================= */

function git(args) {
  return execFileSync("git", args, { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }).trim();
}

/* Every fetch and push URL of every configured remote. */
function configuredRemoteUrls() {
  const output = git(["remote", "-v"]);
  return [...new Set(
    output
      .split(/\r?\n/)
      .map((line) => line.split(/\s+/)[1])
      .filter(Boolean),
  )];
}

function gitIsAncestor(older, newer) {
  try {
    execFileSync("git", ["merge-base", "--is-ancestor", older, newer], { stdio: "ignore" });
    return true;
  } catch {
    return false;
  }
}

function main() {
  const [remoteName = "(unnamed)", remoteUrl = ""] = process.argv.slice(2);
  const problems = [];

  for (const problem of checkRemoteUrl(remoteUrl)) {
    problems.push(`push target ${remoteName}: ${problem}`);
  }

  for (const url of configuredRemoteUrls()) {
    for (const problem of checkRemoteUrl(url)) {
      problems.push(`a configured remote: ${problem}`);
    }
  }

  const stdin = (() => {
    try {
      return readFileSync(0, "utf8");
    } catch {
      return "";
    }
  })();

  problems.push(...checkRefUpdates(parseRefUpdates(stdin), gitIsAncestor));

  if (problems.length > 0) {
    console.error("fleet-suite-demo-git-guard: push refused:");
    for (const problem of [...new Set(problems)]) {
      console.error(`  - ${problem}`);
    }
    return 1;
  }

  return 0;
}

/*
 * Run only when executed, not when imported by the tests. Compared by
 * file name: Git for Windows may hand node a path spelled differently
 * from import.meta.url.
 */
if (process.argv[1] && path.basename(process.argv[1]) === path.basename(fileURLToPath(import.meta.url))) {
  try {
    process.exit(main());
  } catch (error) {
    /* Fail closed: an unexpected error refuses the push. */
    console.error(`fleet-suite-demo-git-guard: push refused, the guard failed: ${error instanceof Error ? error.message : error}`);
    process.exit(1);
  }
}
