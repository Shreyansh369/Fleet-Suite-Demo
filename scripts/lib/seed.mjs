/*
 * The seed and reset flow shared by local-seed.mjs and local-reset.mjs.
 *
 *   1. check the configuration and the target (sha256, or emulator mode);
 *   2. real project: print the ADC account and quota project, refuse
 *      anything but a user login with the demo project as quota project;
 *   3. clone the pinned tag and pnpm install;
 *   4. dry run: pnpm demo:seed -- … --dry-run (always; the product's
 *      guard runs inside it, and it says whether a real run is allowed);
 *   5. without --apply, stop there;
 *   6. with --apply: print the exact command, wait for the typed
 *      project id, re-check the target, run the real seed (the product
 *      runs its verifier after writing), then pnpm demo:verify;
 *   7. delete the clone.
 *
 * The seed's passwords come from NEXT_PUBLIC_DEMO_PASSWORD_HINT and
 * travel in the environment, never on the command line.
 */

import process from "node:process";

import { assertAdc } from "./adc.mjs";
import { assetOriginArguments, productEnv } from "./env.mjs";
import { installProduct, withProduct } from "./product.mjs";
import { ask, describeCommand } from "./run.mjs";
import { loadTarget, recheckTarget, runInProduct } from "./session.mjs";

/** mode: "--init-demo" (first seed of an empty project) or "--reset". */
export async function seedFlow(args, mode) {
  const apply = args.flags.has("--apply");
  const target = loadTarget(args, { purpose: "seed", needPassword: apply });
  const { projectId } = target;

  if (!target.emulator) {
    await assertAdc(target.expectedHash);
  }

  await withProduct(
    async (product) => {
      installProduct(product, process.env);

      const env = productEnv(process.env, target.values, { projectId, emulator: target.emulator, withPassword: apply });
      const seedArgs = ["demo:seed", "--", "--project", projectId, "--confirm", projectId, mode, ...assetOriginArguments(target.values)];

      console.log("\n== Dry run (changes nothing)");
      runInProduct(product, env, "pnpm", [...seedArgs, "--dry-run"]);

      if (!apply) {
        console.log("\nDry run only; nothing was written. To write, run this script again with --apply.");
        console.log(`It will then run (in the product checkout): ${describeCommand("pnpm", seedArgs)}`);
        return;
      }

      console.log("\n== The command that writes:");
      console.log(`   ${describeCommand("pnpm", seedArgs)}`);
      const where = target.emulator ? "the EMULATORS" : "the REAL demo project";
      const typed = await ask(`\nThis ${mode === "--reset" ? "deletes every document and visitor account, then rewrites" : "writes"} the demo data in ${where}.\nType the project id (${projectId}) to go ahead, or anything else to cancel: `);
      if (typed !== projectId) {
        throw new Error("Cancelled: the typed id does not match. Nothing was written.");
      }

      recheckTarget(target);
      console.log("\n== Seed");
      runInProduct(product, env, "pnpm", seedArgs);

      console.log("\n== Verify");
      runInProduct(product, env, "pnpm", ["demo:verify", "--", "--project", projectId, "--confirm", projectId]);
    },
    { suffix: "seed" },
  );

  console.log(apply ? `\nDone: ${mode} applied and verified.` : "\nDone: dry run.");
  return 0;
}
