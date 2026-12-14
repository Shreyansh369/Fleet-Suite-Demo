/*
 * Fixed locations, resolved from this file so the scripts work from
 * any current directory (Command Prompt included).
 */

import path from "node:path";
import { fileURLToPath } from "node:url";

/* The root of this repository (Fleet-Suite-Demo). */
export const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");

/* Where the local scripts clone the product; gitignored. */
export const TMP_DIR = path.join(REPO_ROOT, ".tmp");

/* The pinned tag. */
export const PIN_FILE = path.join(REPO_ROOT, "product-version");

/* Local configuration (gitignored) and its committed template. */
export const DEFAULT_ENV_FILE = path.join(REPO_ROOT, "config", "demo.env.local");
export const EXAMPLE_ENV_FILE = path.join(REPO_ROOT, "config", "demo.env.example");
