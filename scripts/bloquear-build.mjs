import { readFileSync } from 'node:fs';
import process from 'node:process';

const entrada = JSON.parse(readFileSync(0, 'utf8'));
const comando = String(entrada?.tool_input?.command ?? '');

const PATRON_BUILD = /\b(?:pnpm|npm|yarn|bun|npx|next|vercel|turbo)\b[^;&|]*\sbuild\b|\btsc\s+(?:-b|--build)\b/;

if (PATRON_BUILD.test(comando)) {
  process.stderr.write(
    'Bloqueado: los agentes nunca corren build. Solo Angel lo corre cuando hay que verificar algo. Usa pnpm verificar (lint, tipos y pruebas) o pnpm dev.\n',
  );
  process.exit(2);
}
