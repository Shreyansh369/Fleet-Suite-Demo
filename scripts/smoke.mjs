#!/usr/bin/env node
/*
 * Smoke test of the live demo after a deploy:
 *   - /        answers 200
 *   - /login   answers 200
 *   - /build-info.json  names the demo project, mode "demo", instance
 *     "demo", the pinned version and (when given) the product commit.
 *
 *     node scripts/smoke.mjs --project <id> --version <x.y.z> [--git-sha <sha>] [--origin https://<host>]
 *
 * The origin defaults to https://<project>.web.app. Hosting can take a
 * few seconds to serve a new release everywhere, so each URL is tried
 * up to 6 times, 10 seconds apart. Read-only: GET requests only.
 *
 * Exit codes: 0 every check passed; 1 a check failed; 2 wrong arguments.
 */

import process from "node:process";
import { setTimeout as sleep } from "node:timers/promises";

import { parseArguments, runMain, UsageError } from "./lib/run.mjs";
import { normaliseProjectId } from "./lib/target.mjs";

/** Lists every way a served build-info.json differs from what was deployed. Pure. */
export function checkServedBuildInfo(info, { projectId, version, gitSha }) {
  if (typeof info !== "object" || info === null) {
    return ["build-info.json is not a JSON object"];
  }
  const problems = [];
  if (normaliseProjectId(info.projectId) !== normaliseProjectId(projectId)) {
    problems.push("build-info.json names a different project");
  }
  if (info.mode !== "demo") problems.push(`build-info.json mode is ${JSON.stringify(info.mode)}, expected "demo"`);
  if (info.instance !== "demo") problems.push(`build-info.json instance is ${JSON.stringify(info.instance)}, expected "demo"`);
  if (info.version !== version) problems.push(`build-info.json version is ${JSON.stringify(info.version)}, expected "${version}"`);
  if (gitSha && info.gitSha !== gitSha) problems.push(`build-info.json gitSha is ${JSON.stringify(info.gitSha)}, expected the product commit ${gitSha}`);
  return problems;
}

async function fetchWithRetry(url, check, { attempts = 6, delayMs = 10_000, fetchImpl = fetch } = {}) {
  let lastProblem = "";
  for (let attempt = 1; attempt <= attempts; attempt += 1) {
    try {
      const response = await fetchImpl(`${url}${url.includes("?") ? "&" : "?"}smoke=${Date.now()}`, {
        cache: "no-store",
        redirect: "follow",
      });
      lastProblem = await check(response);
      if (lastProblem === "") return;
    } catch (error) {
      lastProblem = error instanceof Error ? error.message : String(error);
    }
    if (attempt < attempts) {
      console.log(`   ${url}: ${lastProblem}; retrying in ${delayMs / 1000} s (${attempt}/${attempts})`);
      await sleep(delayMs);
    }
  }
  throw new Error(`${url}: ${lastProblem}`);
}

/** Runs the smoke test; throws on the first URL that never passes. */
export async function smokeTest({ projectId, version, gitSha, origin, fetchImpl = fetch, delayMs }) {
  const base = (origin ?? `https://${normaliseProjectId(projectId)}.web.app`).replace(/\/+$/, "");
  console.log(`\n== Smoke test of ${base}`);

  for (const page of ["/", "/login"]) {
    await fetchWithRetry(`${base}${page}`, async (response) => (response.status === 200 ? "" : `HTTP ${response.status}`), { fetchImpl, delayMs });
    console.log(`   ${page}: 200`);
  }

  await fetchWithRetry(
    `${base}/build-info.json`,
    async (response) => {
      if (response.status !== 200) return `HTTP ${response.status}`;
      const problems = checkServedBuildInfo(await response.json(), { projectId, version, gitSha });
      return problems.join("; ");
    },
    { fetchImpl, delayMs },
  );
  console.log(`   /build-info.json: project matches, mode demo, version ${version}${gitSha ? `, commit ${gitSha.slice(0, 12)}` : ""}`);
}

/* CLI (skipped when imported). */
if (process.argv[1] && /(^|[\\/])smoke\.mjs$/.test(process.argv[1])) {
  const USAGE = "Usage: node scripts/smoke.mjs --project <id> --version <x.y.z> [--git-sha <sha>] [--origin https://<host>]";
  runMain(async () => {
    const args = parseArguments(process.argv.slice(2), { values: ["--project", "--version", "--git-sha", "--origin"] });
    const projectId = args.values["--project"] ?? process.env.FIREBASE_PROJECT_ID;
    const version = args.values["--version"];
    if (!projectId || !version) throw new UsageError("--project (or FIREBASE_PROJECT_ID) and --version are required");
    const origin = args.values["--origin"];
    if (origin !== undefined && !/^https:\/\/[a-z0-9.-]+(:\d+)?\/?$/i.test(origin)) throw new UsageError("--origin must be an https origin");
    await smokeTest({ projectId, version, gitSha: args.values["--git-sha"], origin });
    console.log("\nsmoke: passed.");
    return 0;
  }, USAGE);
}
