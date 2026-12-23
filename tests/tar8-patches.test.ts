/**
 * Guards the `patchedDependencies` patches for `pacote` and `node-gyp` (patches/), which adapt both to
 * the `tar` 8 API. No outside network: the archives are made with the system `tar`, and a local HTTP
 * server answers node-gyp. When this fails after one of them moves to a new version, review or drop
 * its patch (changeset 2026-12-23-desktop-toolchain-advisories).
 */
import { afterAll, beforeAll, describe, expect, test } from 'bun:test';
import { createHash } from 'node:crypto';
import {
  chmodSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  realpathSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';

const root = join(import.meta.dir, '..');
// Isolated linker: walk the dependency chain from the desktop workspace (lynxtron > pacote > @npmcli/run-script > node-gyp).
const pkgDirOf = (from: NodeJS.Require, name: string) =>
  dirname(realpathSync(from.resolve(`${name}/package.json`)));
const fromDesktop = createRequire(join(root, 'apps/desktop/package.json'));
const lynxtronDir = pkgDirOf(fromDesktop, '@lynx-js/lynxtron');
const fromLynxtron = createRequire(join(lynxtronDir, 'package.json'));
const pacoteDir = pkgDirOf(fromLynxtron, 'pacote');
const pacote = fromLynxtron('pacote');
const fromPacote = createRequire(join(pacoteDir, 'package.json'));
const runScriptDir = pkgDirOf(fromPacote, '@npmcli/run-script');
const gypDir = pkgDirOf(createRequire(join(runScriptDir, 'package.json')), 'node-gyp');

const work = mkdtempSync(join(tmpdir(), 'tar8-patch-'));
afterAll(() => rmSync(work, { recursive: true, force: true }));

function sh(cmd: string[], cwd: string) {
  const r = Bun.spawnSync(cmd, { cwd });
  if (r.exitCode !== 0) throw new Error(`${cmd.join(' ')}: ${r.stderr.toString()}`);
}

const pkgJsonOf = (dir: string, name: string) =>
  realpathSync(createRequire(join(dir, 'package.json')).resolve(`${name}/package.json`));

describe('tar 8 is the only tar in the tree', () => {
  test('pacote and node-gyp resolve tar 8', () => {
    for (const dir of [pacoteDir, gypDir]) {
      const tarPkg = JSON.parse(readFileSync(pkgJsonOf(dir, 'tar'), 'utf8'));
      expect(tarPkg.version.startsWith('8.')).toBe(true);
    }
  });
});

describe('pacote.extract with the patched tar 8 adaptation (local tarball, no network)', () => {
  const tgz = join(work, 'pkg.tgz');
  beforeAll(() => {
    const src = join(work, 'src');
    const p = join(src, 'package');
    mkdirSync(join(p, 'lib/deep/er'), { recursive: true });
    mkdirSync(join(p, 'bin'), { recursive: true });
    writeFileSync(
      join(p, 'package.json'),
      JSON.stringify({ name: 'x', version: '1.0.0', bin: { x: 'bin/cli.js' } }),
    );
    writeFileSync(join(p, 'lib/a.txt'), 'alpha\n');
    writeFileSync(join(p, 'lib/deep/er/b.txt'), 'bravo\n');
    writeFileSync(join(p, 'bin/cli.js'), '#!/usr/bin/env bun\n');
    writeFileSync(join(p, 'run.sh'), '#!/bin/sh\n');
    writeFileSync(join(p, '.gitignore'), 'node_modules\n');
    chmodSync(join(p, 'lib/a.txt'), 0o644);
    chmodSync(join(p, 'bin/cli.js'), 0o644);
    chmodSync(join(p, 'run.sh'), 0o755);
    sh(['tar', 'czf', tgz, '-C', src, 'package'], work);
  });

  test('extracts nested directories with the right content, modes and filter rules', async () => {
    const dest = join(work, 'out');
    const res = await pacote.extract(tgz, dest);
    expect(typeof res.from).toBe('string');
    expect(readFileSync(join(dest, 'lib/a.txt'), 'utf8')).toBe('alpha\n');
    expect(readFileSync(join(dest, 'lib/deep/er/b.txt'), 'utf8')).toBe('bravo\n');
    expect(statSync(join(dest, 'lib/deep/er')).isDirectory()).toBe(true);
    // file modes: pacote keeps at least rw for the owner, keeps the exec bit, makes package bins executable
    // pacote raises the mode with its default fmode 0o666 and the process umask (entry.mode is rewritten in the filter)
    const umask = process.umask();
    expect(statSync(join(dest, 'lib/a.txt')).mode & 0o777).toBe(((0o644 | 0o666) & ~umask) | 0o600);
    expect(statSync(join(dest, 'bin/cli.js')).mode & 0o777).toBe(
      (((0o644 | 0o666) & ~umask) | 0o111 | 0o600) & 0o777,
    );
    expect(statSync(join(dest, 'run.sh')).mode & 0o111).not.toBe(0);
    expect(statSync(join(dest, 'bin/cli.js')).mode & 0o111).not.toBe(0);
    // entry.path rewrite in the filter: .gitignore is stored as .npmignore
    expect(existsSync(join(dest, '.npmignore'))).toBe(true);
    expect(existsSync(join(dest, '.gitignore'))).toBe(false);
  });

  test('a corrupt tarball rejects instead of hanging', async () => {
    const bad = join(work, 'bad.tgz');
    writeFileSync(bad, Buffer.from('this is not a tarball at all'.repeat(100)));
    await expect(pacote.extract(bad, join(work, 'out-bad'))).rejects.toBeDefined();
  });
});

describe('node-gyp install: streamed headers tarball (the path that failed with tar 8)', () => {
  let server: ReturnType<typeof Bun.serve>;
  const headers = join(work, 'headers.tgz');
  let sum = '';
  beforeAll(() => {
    const src = join(work, 'node-src');
    const top = join(src, 'node-v22.0.0');
    mkdirSync(join(top, 'include/node/deep'), { recursive: true });
    writeFileSync(join(top, 'include/node/node.h'), '// node.h\n');
    writeFileSync(join(top, 'include/node/deep/x.h'), '// x.h\n');
    writeFileSync(join(top, 'common.gypi'), '{}\n');
    writeFileSync(join(top, 'ignored.txt'), 'not a header\n');
    sh(['tar', 'czf', headers, '-C', src, 'node-v22.0.0'], work);
    sum = createHash('sha256').update(readFileSync(headers)).digest('hex');
    server = Bun.serve({
      port: 0,
      fetch(req) {
        const u = new URL(req.url);
        if (u.pathname.endsWith('node-v22.0.0-headers.tar.gz'))
          return new Response(Bun.file(headers));
        if (u.pathname.endsWith('SHASUMS256.txt'))
          return new Response(`${process.env.BAD_SUM ?? sum}  node-v22.0.0-headers.tar.gz\n`);
        return new Response('nope', { status: 404 });
      },
    });
  });
  afterAll(() => server.stop(true));

  function gyp(devDir: string) {
    return {
      opts: { disturl: `http://127.0.0.1:${server.port}`, ensure: false },
      devDir,
      version: '0.0.0',
      package: { installVersion: 11 },
      todo: [] as unknown[],
      commands: { remove: async () => {}, install: async () => {} },
    };
  }

  test('downloads, verifies the checksum and extracts only .h and .gypi, nested', async () => {
    const install = createRequire(join(gypDir, 'package.json'))('./lib/install.js');
    const devDir = join(work, 'devdir');
    mkdirSync(devDir, { recursive: true });
    await install(gyp(devDir), ['v22.0.0']);
    const v = join(devDir, '22.0.0');
    expect(readFileSync(join(v, 'include/node/node.h'), 'utf8')).toBe('// node.h\n');
    expect(readFileSync(join(v, 'include/node/deep/x.h'), 'utf8')).toBe('// x.h\n');
    expect(existsSync(join(v, 'common.gypi'))).toBe(true);
    expect(existsSync(join(v, 'ignored.txt'))).toBe(false);
    expect(readFileSync(join(v, 'installVersion'), 'utf8').trim()).toBe('11');
  });

  test('a checksum mismatch still fails the install', async () => {
    process.env.BAD_SUM = '0'.repeat(64);
    try {
      const install = createRequire(join(gypDir, 'package.json'))('./lib/install.js');
      const devDir = join(work, 'devdir-bad');
      mkdirSync(devDir, { recursive: true });
      await expect(install(gyp(devDir), ['v22.0.0'])).rejects.toThrow(/not match/);
    } finally {
      delete process.env.BAD_SUM;
    }
  });
});
