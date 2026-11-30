import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

const base = process.argv[2];

function checkUrls(file, pattern) {
  const source = readFileSync(file, 'utf8');
  for (const [, url] of source.matchAll(pattern)) {
    if (url.startsWith('/') && !url.startsWith('//') && !url.startsWith(base)) {
      throw new Error(`${file}: ${url} is outside ${base}`);
    }
  }
}

function checkStyles(dir) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const file = join(dir, entry.name);
    if (entry.isDirectory()) checkStyles(file);
    else if (entry.name.endsWith('.css')) checkUrls(file, cssUrl);
  }
}

const cssUrl = /\burl\(\s*["']?([^"'()\s]+)["']?\s*\)/gi;
const htmlUrl = /\s(?:src|href)\s*=\s*["']?([^"'\s>]+)/gi;

try {
  if (!base?.startsWith('/') || !base.endsWith('/')) {
    throw new Error('usage: node scripts/check-dist.mjs /base/');
  }
  checkUrls('dist/index.html', htmlUrl);
  checkUrls('dist/index.html', cssUrl);
  checkStyles('dist');
  if (!statSync('dist/maps/E1M1.json').isFile()) throw new Error('missing map E1M1.json');
  if (!readdirSync('dist/assets/sounds', { withFileTypes: true })
    .some(entry => entry.isFile() && entry.name.endsWith('.wav'))) {
    throw new Error('missing WAV files in dist/assets/sounds');
  }
  console.log('dist ok');
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
