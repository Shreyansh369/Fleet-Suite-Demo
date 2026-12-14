/*
 * Tests for the pre-push guard (scripts/git-guard/check-push.mjs).
 * Run with `node --test` (or `npm test`); no dependencies.
 *
 * The last test installs the hook into a throwaway repository and
 * pushes to a local bare repository, so the real hook path (sh
 * wrapper → node) is exercised, not only the pure functions.
 */

import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { cpSync, mkdtempSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

import { checkRefUpdates, checkRemoteUrl, parseRefUpdates } from "../scripts/git-guard/check-push.mjs";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

test("accepts every allowed form of the Fleet-Suite-Demo URL", () => {
  for (const url of [
    "https://github.com/Shreyansh369/Fleet-Suite-Demo",
    "https://github.com/Shreyansh369/Fleet-Suite-Demo.git",
    "https://github.com/shreyansh369/fleet-suite-demo/",
    "git@github.com:Shreyansh369/Fleet-Suite-Demo.git",
    "ssh://git@github.com/Shreyansh369/Fleet-Suite-Demo.git",
    "http://local_proxy@127.0.0.1:43123/git/Shreyansh369/Fleet-Suite-Demo",
    "http://localhost:8080/Shreyansh369/Fleet-Suite-Demo.git",
  ]) {
    assert.deepEqual(checkRemoteUrl(url), [], url);
  }
});

test("refuses the product, the client app and anything else", () => {
  for (const url of [
    "https://github.com/Shreyansh369/Fleet-Suite-Production",
    "git@github.com:Shreyansh369/Fleet-Suite-Production.git",
    "https://github.com/Shreyansh369/advance-auto-rentals.git",
    "http://127.0.0.1:9/git/Shreyansh369/advance-auto-rentals",
    "https://github.com/someone-else/Fleet-Suite-Demo",
    "https://github.com/Shreyansh369/Fleet-Suite-Demo-fork",
    "https://evil.example.com/Shreyansh369/Fleet-Suite-Demo",
    "http://github.com/Shreyansh369/Fleet-Suite-Demo",
    "C:\\work\\Fleet-Suite-Demo",
    "/home/user/Fleet-Suite-Demo",
    "../Fleet-Suite-Demo",
    "",
  ]) {
    assert.notDeepEqual(checkRemoteUrl(url), [], url);
  }
});

test("a URL naming a forbidden repository is refused even if it ends in Fleet-Suite-Demo", () => {
  const problems = checkRemoteUrl("http://127.0.0.1:9/advance-auto-rentals/Shreyansh369/Fleet-Suite-Demo");
  assert.ok(problems.some((p) => p.includes("advance-auto-rentals")));
});

test("refuses force-pushes and remote deletions, allows fast-forwards and new refs", () => {
  const zero = "0".repeat(40);
  const a = "a".repeat(40);
  const b = "b".repeat(40);
  const isAncestor = (older, newer) => older === a && newer === b;

  const updates = parseRefUpdates(
    [
      `refs/heads/x ${b} refs/heads/x ${a}`, // fast-forward a → b
      `refs/heads/y ${b} refs/heads/y ${zero}`, // new ref
      `refs/heads/z ${a} refs/heads/z ${b}`, // b → a: not a fast-forward
      `(delete) ${zero} refs/heads/w ${a}`, // deletion
    ].join("\n"),
  );

  const problems = checkRefUpdates(updates, isAncestor);
  assert.equal(problems.length, 2);
  assert.match(problems[0], /refs\/heads\/z would not be a fast-forward/);
  assert.match(problems[1], /deleting refs\/heads\/w/);
});

test("the installed hook refuses other remotes, URL rewrites, force-pushes and deletions", { skip: spawnSync("git", ["--version"]).status !== 0 }, () => {
  const scratch = mkdtempSync(path.join(os.tmpdir(), "fsd-guard-"));
  const git = (cwd, ...args) =>
    spawnSync("git", args, {
      cwd,
      encoding: "utf8",
      env: { ...process.env, GIT_AUTHOR_NAME: "t", GIT_AUTHOR_EMAIL: "t@example.test", GIT_COMMITTER_NAME: "t", GIT_COMMITTER_EMAIL: "t@example.test" },
    });

  try {
    /* A copy of this repository's scripts in a fresh git repository. */
    const work = path.join(scratch, "work");
    mkdirSync(work);
    cpSync(path.join(repoRoot, "scripts"), path.join(work, "scripts"), { recursive: true });
    git(work, "init", "-q", "-b", "main");
    writeFileSync(path.join(work, "a.txt"), "1\n");
    git(work, "add", ".");
    git(work, "commit", "-q", "-m", "one");

    const install = execFileSync("node", ["scripts/install-git-guards.mjs"], { cwd: work, encoding: "utf8" });
    assert.match(install, /Installed pre-push guard/);

    /* A local bare repository is not Fleet-Suite-Demo: refused. */
    const bare = path.join(scratch, "bare.git");
    git(scratch, "init", "-q", "--bare", bare);
    let push = git(work, "push", bare, "main");
    assert.notEqual(push.status, 0);
    assert.match(push.stderr, /push refused/);

    /*
     * A URL rewrite cannot smuggle a push past the guard: the hook sees
     * the rewritten URL (the bare repository) and refuses it.
     */
    git(work, "config", `url.${bare}.insteadOf`, "https://github.com/Shreyansh369/Fleet-Suite-Demo");
    git(work, "remote", "add", "origin", "https://github.com/Shreyansh369/Fleet-Suite-Demo");
    push = git(work, "push", "origin", "main");
    assert.notEqual(push.status, 0);
    assert.match(push.stderr, /push refused/);
    git(work, "config", "--unset", `url.${bare}.insteadOf`);

    /*
     * The real remote cannot be reached from a test, so the installed
     * guard is run the way the wrapper runs it: name and URL as
     * arguments, ref updates on stdin, real commits from this repository.
     * It is started with node directly, not through the sh wrapper:
     * Command Prompt has no `sh` on PATH (Git for Windows keeps its own),
     * and the wrapper itself is already exercised by the real pushes
     * above, which git runs through its own shell on every platform.
     */
    const guard = path.join(work, ".git", "hooks", "fleet-suite-demo-check-push.mjs");
    const runHook = (stdin) =>
      spawnSync(process.execPath, [guard, "origin", "https://github.com/Shreyansh369/Fleet-Suite-Demo"], { cwd: work, input: stdin, encoding: "utf8" });
    const zero = "0".repeat(40);
    const first = git(work, "rev-parse", "HEAD").stdout.trim();
    writeFileSync(path.join(work, "b.txt"), "2\n");
    git(work, "add", ".");
    git(work, "commit", "-q", "-m", "two");
    const second = git(work, "rev-parse", "HEAD").stdout.trim();

    let result = runHook(`refs/heads/main ${first} refs/heads/main ${zero}\n`);
    assert.equal(result.status, 0, result.stderr); // first push of a new branch
    result = runHook(`refs/heads/main ${second} refs/heads/main ${first}\n`);
    assert.equal(result.status, 0, result.stderr); // fast-forward
    result = runHook(`refs/heads/main ${first} refs/heads/main ${second}\n`);
    assert.notEqual(result.status, 0); // force-push back to an older commit
    assert.match(result.stderr, /not be a fast-forward/);
    result = runHook(`refs/heads/main ${second} refs/heads/main ${"c".repeat(40)}\n`);
    assert.notEqual(result.status, 0); // the remote has a commit this checkout never saw
    result = runHook(`(delete) ${zero} refs/heads/main ${second}\n`);
    assert.notEqual(result.status, 0); // remote branch deletion
    assert.match(result.stderr, /deleting refs\/heads\/main/);

    /* A second remote naming the product makes every push refused. */
    git(work, "remote", "add", "product", "https://github.com/Shreyansh369/Fleet-Suite-Production");
    result = runHook(`refs/heads/main ${second} refs/heads/main ${first}\n`);
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /a configured remote/);
  } finally {
    rmSync(scratch, { recursive: true, force: true });
  }
});
