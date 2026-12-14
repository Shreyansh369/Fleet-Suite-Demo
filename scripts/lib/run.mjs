/*
 * Running other programs, the same way on Windows and Linux.
 *
 * On Windows, pnpm, gcloud and firebase are .cmd files, which Node can
 * only start through a shell. A shell would re-read the arguments, so
 * every argument is checked against a conservative pattern first:
 * letters, digits and _ @ + = : , . / \ - only (no %: cmd.exe would
 * expand it), so nothing passed to them can contain a space, a quote
 * or a shell metacharacter. The check runs on every platform, so a
 * Linux test catches what would break on Windows. Programs that are
 * real executables (git, node) never go through a shell and may take
 * any argument, such as a folder path with spaces. Secrets (passwords)
 * are never arguments: they travel in the environment.
 *
 * Every helper fails fast: a non-zero exit throws.
 */

import { spawnSync } from "node:child_process";
import process from "node:process";
import readline from "node:readline/promises";

const IS_WINDOWS = process.platform === "win32";

/* Programs that are .cmd shims on Windows (need a shell there). */
const CMD_SHIMS = new Set(["pnpm", "gcloud", "npx", "npm", "corepack", "firebase"]);

export const SAFE_ARGUMENT = /^[A-Za-z0-9_@+=:,./\\-]+$/;

export function checkArguments(args) {
  const unsafe = args.filter((arg) => !SAFE_ARGUMENT.test(String(arg)));
  if (unsafe.length > 0) {
    throw new Error(`Refusing to run a command with unsafe argument(s): ${unsafe.map((a) => JSON.stringify(a)).join(", ")}`);
  }
}

/** The command line as it would be typed, for showing to the owner. */
export function describeCommand(command, args) {
  return [command, ...args].join(" ");
}

/**
 * Runs a program. With `capture`, returns its stdout (stderr still shows);
 * otherwise its output streams straight to the console.
 * Throws on a non-zero exit, unless `allowFailure` (then returns
 * { status, stdout, stderr }).
 */
export function run(command, args = [], { cwd, env = process.env, capture = false, allowFailure = false, input } = {}) {
  if (CMD_SHIMS.has(command)) {
    checkArguments([command, ...args]);
  }

  /*
   * Through a shell (Windows .cmd shims only), the command line is
   * joined here; the arguments were checked above, so the shell has
   * nothing to re-interpret. (Passing args with shell: true is
   * deprecated in newer Node versions.)
   */
  const viaShell = IS_WINDOWS && CMD_SHIMS.has(command);
  const result = spawnSync(viaShell ? describeCommand(command, args) : command, viaShell ? [] : args, {
    cwd,
    env,
    input,
    encoding: "utf8",
    shell: viaShell,
    stdio: capture || input !== undefined ? ["pipe", "pipe", capture ? "pipe" : "inherit"] : "inherit",
    windowsHide: true,
  });

  if (result.error) {
    if (allowFailure) return { status: 127, stdout: "", stderr: String(result.error.message) };
    throw new Error(`Could not start ${command}: ${result.error.message}`);
  }

  if (allowFailure) {
    return { status: result.status ?? 1, stdout: result.stdout ?? "", stderr: result.stderr ?? "" };
  }

  if (result.status !== 0) {
    const detail = capture && result.stderr ? `\n${result.stderr.trim()}` : "";
    throw new Error(`${describeCommand(command, args)} failed with exit code ${result.status ?? "(signal)"}.${detail}`);
  }

  return capture ? (result.stdout ?? "").trim() : "";
}

/** Asks one question on the terminal and returns the trimmed answer. */
export async function ask(question) {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  try {
    return (await rl.question(question)).trim();
  } finally {
    rl.close();
  }
}

/* =========================================================
   Arguments
   ========================================================= */

/**
 * Parses this repository's script arguments: `--flag` and
 * `--name value`. Unknown options are an error (exit code 2), so a
 * typo such as `--aply` never runs the default (a dry run would be
 * harmless, but a typo in --env could pick the wrong file).
 */
export function parseArguments(argv, { flags = [], values = [] }) {
  const result = { flags: new Set(), values: {} };

  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (flags.includes(arg)) {
      result.flags.add(arg);
    } else if (values.includes(arg)) {
      const value = argv[index + 1];
      if (value === undefined || value.startsWith("--")) {
        throw new UsageError(`${arg} needs a value`);
      }
      result.values[arg] = value;
      index += 1;
    } else {
      throw new UsageError(`unknown argument ${JSON.stringify(arg)}`);
    }
  }

  return result;
}

export class UsageError extends Error {
  constructor(message) {
    super(message);
    this.name = "UsageError";
  }
}

/**
 * Runs an async main and exits: 0 on success, 2 on a UsageError,
 * 1 on anything else (with the message, not a stack, for expected
 * refusals).
 */
export function runMain(main, usage) {
  main()
    .then((code) => process.exit(code ?? 0))
    .catch((error) => {
      if (error instanceof UsageError) {
        console.error(`${error.message}\n${usage}`);
        process.exit(2);
      }
      console.error(`\nFAILED: ${error instanceof Error ? error.message : error}`);
      process.exit(1);
    });
}
