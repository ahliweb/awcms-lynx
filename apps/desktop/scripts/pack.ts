// `bun run pack` entry: plans signed/unsigned (pack-plan.ts), then runs lynxtron-builder.
import { spawnSync } from 'node:child_process';
import { planPack } from './pack-plan.ts';

const plan = planPack(process.env, process.platform);
for (const warning of plan.warnings) console.warn(`pack: ${warning}`);
if (plan.errors.length > 0) {
  for (const error of plan.errors) console.error(`pack: ${error}`);
  process.exit(1);
}

const result = spawnSync('lynxtron-builder', ['--publish', 'never', ...plan.args], {
  stdio: 'inherit',
  shell: process.platform === 'win32',
});
if (result.error) {
  console.error(`pack: could not run lynxtron-builder: ${result.error.message}`);
  process.exit(1);
}
process.exit(result.status ?? 1);
