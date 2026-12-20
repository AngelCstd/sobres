import { mkdir, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { build as empaquetar } from 'esbuild';

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const salida = path.join(raiz, '.vercel', 'output');
const funcion = path.join(salida, 'functions', 'index.func');

await rm(salida, { recursive: true, force: true });
await mkdir(funcion, { recursive: true });

await empaquetar({
  entryPoints: [path.join(raiz, 'src', 'vercel.ts')],
  outfile: path.join(funcion, 'index.mjs'),
  bundle: true,
  platform: 'node',
  format: 'esm',
  target: 'node22',
  external: ['pg-native'],
  banner: {
    js: "import { createRequire as __crearRequire } from 'node:module'; const require = __crearRequire(import.meta.url);",
  },
  logLevel: 'info',
});

await writeFile(
  path.join(funcion, '.vc-config.json'),
  JSON.stringify({ runtime: 'nodejs22.x', handler: 'index.mjs', launcherType: 'Nodejs', shouldAddHelpers: true }, null, 2),
);
await writeFile(path.join(funcion, 'package.json'), JSON.stringify({ type: 'module' }));
await writeFile(
  path.join(salida, 'config.json'),
  JSON.stringify({ version: 3, routes: [{ src: '/(.*)', dest: '/index' }] }, null, 2),
);
