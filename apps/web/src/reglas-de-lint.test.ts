import path from 'node:path';
import { ESLint } from 'eslint';
import tseslint from 'typescript-eslint';
import { describe, expect, it } from 'vitest';

const raiz = `${path.resolve(import.meta.dirname, '../../..')}/`;
const eslint = new ESLint({ cwd: raiz, overrideConfig: [tseslint.configs.disableTypeChecked] });

async function reglasQueFallan(ruta: string, codigo: string): Promise<string[]> {
  const [resultado] = await eslint.lintText(codigo, { filePath: `${raiz}apps/web/src/${ruta}` });
  return (resultado?.messages ?? []).map((mensaje) => mensaje.ruleId ?? 'sin-regla');
}

const componente = (jsx: string) => `export function Prueba() {\n  return ${jsx};\n}\n`;

describe('reglas de lint del front', () => {
  it.each(['button', 'a', 'input', 'select', 'textarea', 'form', 'label', 'dialog', 'details', 'summary'])(
    'un <%s> crudo en una funcionalidad no pasa el lint',
    async (elemento) => {
      expect(await reglasQueFallan('funcionalidades/prueba/componentes/prueba.tsx', componente(`<${elemento} />`))).toContain(
        'no-restricted-syntax',
      );
    },
  );

  it('un <button> crudo dentro de compartido/ui/atomos sí se permite', async () => {
    expect(await reglasQueFallan('compartido/ui/atomos/prueba.tsx', componente('<button type="button" />'))).not.toContain(
      'no-restricted-syntax',
    );
  });

  it('importar next/link fuera de los átomos no pasa el lint', async () => {
    const codigo = "import Link from 'next/link';\n" + componente('<Link href="/">Inicio</Link>');
    expect(await reglasQueFallan('funcionalidades/prueba/componentes/prueba.tsx', codigo)).toContain('no-restricted-imports');
  });

  it('importar @supabase fuera de src/servicios no pasa el lint, ni siquiera en app/', async () => {
    const codigo = "import { createServerClient } from '@supabase/ssr';\nexport const cliente = createServerClient;\n";
    expect(await reglasQueFallan('app/prueba.ts', codigo)).toContain('no-restricted-imports');
  });

  it('un componente de funcionalidad no puede importar de @/servicios', async () => {
    const codigo = "import { leerSesion } from '@/servicios/supabase/sesion';\nexport const leer = leerSesion;\n";
    expect(await reglasQueFallan('funcionalidades/prueba/componentes/prueba.ts', codigo)).toContain('no-restricted-imports');
  });

  it('usar fetch fuera de src/servicios no pasa el lint', async () => {
    const codigo = "export const pedir = () => fetch('/salud');\n";
    expect(await reglasQueFallan('funcionalidades/prueba/servicios/prueba.ts', codigo)).toContain('no-restricted-globals');
  });

  it('un comentario no pasa el lint aunque traiga eslint-disable', async () => {
    const codigo = '// eslint-disable-next-line\nexport const valor = 1;\n';
    expect(await reglasQueFallan('funcionalidades/prueba/servicios/prueba.ts', codigo)).toContain('propias/sin-comentarios');
  });
});
