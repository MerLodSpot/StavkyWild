#!/usr/bin/env node
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import chokidar from 'chokidar';
import { buildAll } from './lib/content-pipeline.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const options = {
  contentDir: path.join(root, 'content'),
  outDir: path.join(root, 'src/app/core/content/generated'),
  registryPath: path.join(root, 'src/app/core/content/photos.registry.json'),
  publicDir: path.join(root, 'public'),
  siteConfigPath: path.join(root, 'src/app/core/config/site.json'),
};

async function run() {
  const start = Date.now();
  const result = await buildAll(options);
  const ms = Date.now() - start;

  if (!result.ok) {
    console.error(`\n[content] build failed with ${result.errorCount} error(s):\n`);
    for (const message of result.errors) {
      console.error(`  ✗ ${message}`);
    }
    console.error('');
    return;
  }

  console.log(`[content] rebuilt ${result.pageCount} page(s) in ${ms}ms`);
}

await run();

chokidar.watch([options.contentDir, options.registryPath], { ignoreInitial: true }).on('all', () => {
  run();
});

console.log('[content] watching for changes…');
