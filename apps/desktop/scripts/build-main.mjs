#!/usr/bin/env node
import { execSync } from 'child_process';
import { copyFileSync, mkdirSync, existsSync } from 'fs';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const desktopDir = resolve(__dirname, '..');
const srcDir = resolve(desktopDir, 'src/main');
const outDir = resolve(desktopDir, 'dist/main');

if (!existsSync(outDir)) {
  mkdirSync(outDir, { recursive: true });
}

// The bundle follows workspace imports into packages/*/dist — if those
// outputs are stale, the running app silently executes yesterday's code
// while the source tree says otherwise. Compile the workspace packages
// first so the bundle can only speak the present tense.
const repoRoot = resolve(desktopDir, '..', '..');
const tscBin = resolve(repoRoot, 'node_modules', 'typescript', 'bin', 'tsc');
for (const pkg of [
  'protocol',
  'core',
  'terminal-runtime',
  'adapters',
  'orchestrator',
  'git-engine',
]) {
  const tsconfig = resolve(repoRoot, 'packages', pkg, 'tsconfig.json');
  if (!existsSync(tsconfig)) continue;
  try {
    execSync([process.execPath, JSON.stringify(tscBin), '-p', JSON.stringify(tsconfig)].join(' '), {
      cwd: repoRoot,
      stdio: 'pipe',
    });
  } catch (err) {
    console.error('[build-main] workspace compile failed for ' + pkg + ':');
    console.error(String(err.stdout ?? err));
    process.exit(1);
  }
}

const files = ['index.ts'];

for (const file of files) {
  const src = resolve(srcDir, file);
  const dest = resolve(outDir, file.replace('.ts', '.cjs'));

  if (!existsSync(src)) {
    console.log(`[build-main] Skipping ${file}`);
    continue;
  }

  try {
    const cmd = [
      'npx',
      'esbuild',
      src,
      '--outfile=' + dest,
      '--platform=node',
      '--bundle',
      '--format=cjs',
      '--external:electron',
      '--external:better-sqlite3',
      '--external:node-pty',
      '--external:playwright-core',
    ];
    execSync(cmd.join(' '), { cwd: desktopDir, stdio: 'inherit' });
    console.log('[build-main] Built ' + file);
  } catch (err) {
    console.error('[build-main] Failed:', err.message);
  }
}

// non-js assets the runtime resolves relative to the bundle must travel
// with it — esbuild copies nothing. the migration runner looks for
// dist/main/migrations/*.sql next to index.cjs.
import { cpSync, readdirSync } from 'fs';
const migSrc = resolve(desktopDir, '../../packages/core/src/migrations');
const migDest = resolve(outDir, 'migrations');
if (existsSync(migSrc)) {
  cpSync(migSrc, migDest, { recursive: true });
  console.log('[build-main] Copied ' + readdirSync(migSrc).length + ' migration files');
}

const preloadSrc = resolve(srcDir, 'preload.js');
const preloadDest = resolve(outDir, 'preload.cjs');
if (existsSync(preloadSrc)) {
  copyFileSync(preloadSrc, preloadDest);
  console.log('[build-main] Copied preload.js');
}

console.log('[build-main] Done');
