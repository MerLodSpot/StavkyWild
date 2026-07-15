#!/usr/bin/env node
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildAll } from './lib/content-pipeline.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const options = {
  contentDir: path.join(root, 'content'),
  outDir: path.join(root, 'src/app/core/content/generated'),
  registryPath: path.join(root, 'src/app/core/content/photos.registry.json'),
  publicDir: path.join(root, 'public'),
  siteConfigPath: path.join(root, 'src/app/core/config/site.json'),
};

const result = await buildAll(options);

if (!result.ok) {
  console.error(`\nContent build failed with ${result.errorCount} error(s):\n`);
  for (const message of result.errors) {
    console.error(`  ✗ ${message}`);
  }
  console.error('');
  process.exit(1);
}

// buildAll() wipes and recreates outDir, so this has to happen after it
// succeeds. package.json's version is the one number that's always kept
// current (npm enforces it), which is why the footer reads it from here
// instead of yet another hand-maintained field.
const pkg = JSON.parse(await readFile(path.join(root, 'package.json'), 'utf8'));
await writeFile(path.join(options.outDir, 'version.ts'), `export const APP_VERSION = ${JSON.stringify(pkg.version)};\n`, 'utf8');

console.log(`Content build OK: ${result.pageCount} page(s) across ${result.localeCount} locale(s).`);
