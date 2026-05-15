import { mkdir, cp, rm } from 'node:fs/promises';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';

const root = fileURLToPath(new URL('..', import.meta.url));
const dist = resolve(root, 'dist');

await rm(dist, { recursive: true, force: true });
await mkdir(dist, { recursive: true });

/** @returns {Promise<void>} */
function buildTailwind() {
  return new Promise((resolvePromise, reject) => {
  const cli = spawn('npm', ['exec', '--', 'tailwindcss', '-i', 'styles.css', '-o', 'dist/styles.css', '--minify'], {
    cwd: root,
    stdio: 'inherit'
  });

  cli.on('error', reject);
  cli.on('exit', (code) => {
    if (code === 0) {
      resolvePromise();
    } else {
      reject(new Error(`Tailwind build failed with exit code ${code}`));
    }
  });
  });
}

await buildTailwind();

await cp(resolve(root, 'index.html'), resolve(dist, 'index.html'));
await cp(resolve(root, 'main.js'), resolve(dist, 'main.js'));
await cp(resolve(root, 'src'), resolve(dist, 'src'), { recursive: true });
