/**
 * Guards the `plist` 5 override and patches/@electron%2Fosx-sign@*.patch. `plist` 5 is an ES module
 * without a default export; `@electron/osx-sign` 1.3.3 reads provisioning profiles through one. No
 * macOS and no network: a small script stands in for the macOS `security` command. When this fails
 * after `@electron/osx-sign` moves, review or drop the patch (changeset 2026-12-23-desktop-toolchain-advisories).
 */
import { afterAll, beforeAll, describe, expect, test } from 'bun:test';
import { chmodSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { delimiter, dirname, join } from 'node:path';

const root = join(import.meta.dir, '..');
const packageDir = (from: NodeJS.Require, name: string) =>
  dirname(realpathSync(from.resolve(`${name}/package.json`)));
const requireFrom = (dir: string) => createRequire(join(dir, 'package.json'));
// Isolated linker: walk the dependency chain from the desktop workspace.
const builderDir = packageDir(requireFrom(join(root, 'apps/desktop')), '@lynx-js/lynxtron-builder');
const libDir = packageDir(requireFrom(builderDir), 'app-builder-lib');
const signDir = packageDir(requireFrom(libDir), '@electron/osx-sign');
const universalDir = packageDir(requireFrom(libDir), '@electron/universal');

const work = mkdtempSync(join(tmpdir(), 'plist5-patch-'));
const pathBefore = process.env.PATH;

beforeAll(() => {
  const profile = `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict><key>Name</key><string>Sample profile</string><key>Platform</key><array><string>OSX</string></array><key>ProvisionsAllDevices</key><true/><key>Entitlements</key><dict/></dict></plist>`;
  writeFileSync(join(work, 'security'), `#!/bin/sh\ncat <<'PROFILE'\n${profile}\nPROFILE\n`);
  chmodSync(join(work, 'security'), 0o755);
  process.env.PATH = `${work}${delimiter}${pathBefore}`;
});
afterAll(() => {
  process.env.PATH = pathBefore;
  rmSync(work, { recursive: true, force: true });
});

test('the packaging tools resolve plist 5', () => {
  for (const dir of [libDir, signDir, universalDir]) {
    const file = join(packageDir(requireFrom(dir), 'plist'), 'package.json');
    expect(JSON.parse(readFileSync(file, 'utf8')).version).toStartWith('5.');
  }
});

describe('@electron/osx-sign with the patched plist import', () => {
  test.each(['cjs', 'esm'])('reads a provisioning profile (%s build)', async (build) => {
    const file = join(signDir, 'dist', build, 'util-provisioning-profiles.js');
    const { getProvisioningProfile } = await import(file);
    const profile = await getProvisioningProfile('/invented/sample.provisionprofile');
    expect(profile.name).toBe('Sample profile');
    expect(profile.platforms).toEqual(['darwin']);
    expect(profile.type).toBe('distribution');
  });
});

test('app-builder-lib writes an Info.plist and reads it back', async () => {
  const { parsePlistFile, savePlistFile } = requireFrom(libDir)('./out/util/plist.js');
  const file = join(work, 'Info.plist');
  const info = { CFBundleName: 'A & B < é', Count: 3, List: ['x', { Deep: true }] };
  await savePlistFile(file, info);
  expect(await parsePlistFile(file)).toEqual(info);
});
