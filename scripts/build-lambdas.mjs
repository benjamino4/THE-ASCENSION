import { build } from 'esbuild';
import { execFile } from 'node:child_process';
import fs from 'node:fs/promises';
import path from 'node:path';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);
const rootDir = process.cwd();

async function buildCoreBundle() {
  const outfile = path.join(rootDir, 'lambda', 'shared', 'coreBundle.mjs');
  await build({
    entryPoints: [path.join(rootDir, 'server', 'lambdaCore.ts')],
    outfile,
    bundle: true,
    platform: 'node',
    target: 'node20',
    format: 'esm',
    sourcemap: false,
    minify: false,
    external: ['@aws-sdk/*'],
    banner: {
      js: '// Auto-generated ESM bundle from src/*.ts + server/*.ts via scripts/build-lambdas.mjs',
    },
  });
  console.log(`Built ${path.relative(rootDir, outfile)}`);
}

async function packageZipArchive() {
  const zipPath = path.join(rootDir, 'ascended-lambdas.zip');
  await fs.rm(zipPath, { force: true });

  const script = `
import os, zipfile
root = ${JSON.stringify(path.join(rootDir, 'lambda'))}
out = ${JSON.stringify(zipPath)}
with zipfile.ZipFile(out, 'w', zipfile.ZIP_DEFLATED) as zf:
    for dirpath, dirnames, filenames in os.walk(root):
        dirnames[:] = [d for d in dirnames if d != 'node_modules']
        for f in sorted(filenames):
            full = os.path.join(dirpath, f)
            rel = os.path.relpath(full, ${JSON.stringify(rootDir)})
            zf.write(full, rel)
print('WROTE', out)
`;
  await execFileAsync('python3', ['-c', script]);
}

async function main() {
  await buildCoreBundle();
  await packageZipArchive();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
