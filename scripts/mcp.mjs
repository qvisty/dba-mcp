#!/usr/bin/env node
// Starts the dba MCP server over stdio, on macOS, Windows and Linux alike.
// Builds it first when dist/ is missing or older than src/, so a fresh
// checkout works without a manual install step. Build output goes to stderr:
// stdout belongs to the MCP protocol.
import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const entry = join(root, 'dist', 'index.js');

function newestMtime(path) {
  const st = statSync(path);
  if (!st.isDirectory()) return st.mtimeMs;
  return Math.max(st.mtimeMs, ...readdirSync(path).map((n) => newestMtime(join(path, n))));
}

function npm(args) {
  // shell: true finds npm.cmd on Windows.
  const r = spawnSync('npm', args, { cwd: root, stdio: ['ignore', 2, 2], shell: true });
  if (r.status !== 0) {
    process.stderr.write(`dba-mcp: npm ${args.join(' ')} failed (exit ${r.status}).\n`);
    process.exit(1);
  }
}

const stale =
  !existsSync(entry) ||
  Math.max(newestMtime(join(root, 'src')), statSync(join(root, 'package.json')).mtimeMs) > statSync(entry).mtimeMs;
if (stale) {
  process.stderr.write('dba-mcp: building (first start in this checkout)...\n');
  if (!existsSync(join(root, 'node_modules'))) npm(['ci', '--no-audit', '--no-fund', '--loglevel=error']);
  npm(['run', 'build', '--silent']);
}

// Without the macOS Keychain (Windows, Linux), keep the session key in a key file.
if (process.platform !== 'darwin' && !process.env.DBA_MCP_KEY) process.env.DBA_MCP_NO_KEYCHAIN = '1';

process.argv = [process.argv[0], entry, ...process.argv.slice(2)];
await import(pathToFileURL(entry).href);
