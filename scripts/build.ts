import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const projectRoot = fileURLToPath(new URL('..', import.meta.url));
const distDir = resolve(projectRoot, 'dist');

function run(command: string, args: readonly string[]): Promise<void> {
  return new Promise((resolvePromise, reject) => {
    const child = spawn(command, args, {
      cwd: projectRoot,
      stdio: 'inherit'
    });

    child.on('error', reject);
    child.on('exit', (code) => {
      if (code === 0) {
        resolvePromise();
        return;
      }

      reject(new Error(`${command} ${args.join(' ')} failed with exit code ${code ?? 'unknown'}`));
    });
  });
}

async function patchRollupNativePackage(): Promise<void> {
  const packageJsonCandidates = [
    resolve(projectRoot, 'node_modules/@rollup/rollup-android-arm64/package.json'),
    resolve(
      projectRoot,
      'node_modules/.pnpm/@rollup+rollup-android-arm64@4.60.4/node_modules/@rollup/rollup-android-arm64/package.json'
    )
  ];

  const packageJsonPath = packageJsonCandidates.find((candidate) => existsSync(candidate));

  if (!packageJsonPath) {
    return;
  }

  try {
    const packageJson = JSON.parse(await readFile(packageJsonPath, 'utf8')) as {
      main?: string;
      files?: string[];
    };

    const packageDir = resolve(packageJsonPath, '..');

    await writeFile(
      resolve(packageDir, 'index.js'),
      "module.exports = require('@rollup/wasm-node/dist/native.js');\n"
    );

    packageJson.main = './index.js';
    packageJson.files = ['index.js'];

    await writeFile(packageJsonPath, `${JSON.stringify(packageJson, null, 2)}\n`);
  } catch {
    return;
  }
}

async function build(): Promise<void> {
  await rm(distDir, { recursive: true, force: true });
  await mkdir(distDir, { recursive: true });

  await patchRollupNativePackage();
  await run('node_modules/.bin/vite', ['build']);
  await run('node_modules/.bin/tsc', ['-p', 'tsconfig.build.json']);
}

await build();
