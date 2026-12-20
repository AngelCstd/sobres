import js from '@eslint/js';
import nextPlugin from '@next/eslint-plugin-next';
import reactHooks from 'eslint-plugin-react-hooks';
import tseslint from 'typescript-eslint';

const sinComentarios = {
  meta: {
    type: 'problem',
    messages: {
      prohibido:
        'No se permiten comentarios. Expresa la intención con nombres de funciones, variables y pruebas. Si es una decisión de diseño, platícala con el orquestador.',
    },
    schema: [],
  },
  create(context) {
    return {
      Program() {
        for (const comentario of context.sourceCode.getAllComments()) {
          context.report({ loc: comentario.loc, messageId: 'prohibido' });
        }
      },
    };
  },
};

const reglasPropias = { rules: { 'sin-comentarios': sinComentarios } };

const soloServiciosHablanConSupabase = {
  group: ['@supabase/*', 'next/headers'],
  message: 'Supabase y las cookies solo se usan dentro de src/servicios/. Fuera de ahí importa lo que necesites de @/servicios/supabase/*.',
};

const sinServiciosEnLaVista = {
  group: ['@/servicios/*', '@/servicios/**'],
  message:
    'Los componentes, hooks y servicios de funcionalidades no llaman a Supabase ni a la API. Eso lo hacen app/, acciones/ y proxy.ts con @/servicios; lo transversal (como la sesión) llega por contexto con su hook, por ejemplo useSesion().',
};

const sinLinkCrudo = {
  group: ['next/link'],
  message: 'Usa <Enlace> de compartido/ui/atomos/enlace: ahí viven las variantes de los enlaces (texto, principal, secundario, externo).',
};

const elementosCrudos = [
  ['button', '<Boton> (principal, secundario, punteado, fantasma, peligro; grande, mediano, chico), <BotonRedondo> o <AreaTocable>'],
  ['a', '<Enlace>'],
  ['input', '<Entrada>, <CampoOculto> o una molécula como <CampoDeTexto>'],
  ['textarea', '<EntradaDeVariasLineas> o la molécula <AreaDeTexto>'],
  ['select', 'un átomo de selección (créalo en compartido/ui/atomos con sus variantes)'],
  ['form', '<Formulario>'],
  ['label', '<Etiqueta>'],
  ['dialog', 'la molécula <HojaInferior> o un átomo de diálogo'],
  ['details', 'un átomo en compartido/ui/atomos'],
  ['summary', 'un átomo en compartido/ui/atomos'],
].map(([elemento, atomo]) => ({
  selector: `JSXOpeningElement[name.name='${elemento}']`,
  message: `No uses <${elemento}> crudo fuera de compartido/ui/atomos: usa ${atomo}. Si le falta una variante, agrégala al átomo.`,
}));

const capasAtomicas = [
  { capa: 'atomos', prohibidas: ['moleculas', 'plantillas'] },
  { capa: 'moleculas', prohibidas: ['plantillas'] },
  { capa: 'plantillas', prohibidas: [] },
];

const dominioCompletoEnLaVista = {
  selector: "ImportDeclaration[source.value='@presupuestos/dominio']",
  message: "En apps/web importa por subruta, por ejemplo '@presupuestos/dominio/dinero': Turbopack no resuelve los './archivo.js' del índice del dominio.",
};

const prohibidoConDinero = [
  {
    selector: "CallExpression[callee.name='Number']",
    message: 'No conviertas a number: los montos son bigint de centavos. Usa leerMonto() o BigInt().',
  },
  {
    selector: "CallExpression[callee.name=/^parse(Float|Int)$/], CallExpression[callee.property.name=/^parse(Float|Int)$/]",
    message: 'No uses parseFloat/parseInt con montos. Usa leerMonto() para texto del usuario.',
  },
  {
    selector: "MemberExpression[property.name='toFixed']",
    message: 'No uses toFixed: redondea con flotantes. Usa formatearMonto() para mostrar dinero.',
  },
];

const errorSinCodigo = {
  selector: "ThrowStatement > NewExpression[callee.name='Error']",
  message: 'No lances Error genérico: crea una subclase de ErrorDominio en packages/dominio/src/errores.ts con su codigo y su mensaje para el usuario.',
};

export default tseslint.config(
  { ignores: ['**/node_modules/**', '**/dist/**', '**/src/generated/**', '**/.next/**', '**/next-env.d.ts'] },
  { linterOptions: { noInlineConfig: true, reportUnusedDisableDirectives: 'off' } },
  js.configs.recommended,
  ...tseslint.configs.strictTypeChecked,
  {
    languageOptions: {
      parserOptions: {
        projectService: { allowDefaultProject: ['vitest.config.ts', 'vitest.db.config.ts'] },
        tsconfigRootDir: import.meta.dirname,
      },
    },
  },
  {
    plugins: { propias: reglasPropias },
    rules: {
      'propias/sin-comentarios': 'error',
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_', varsIgnorePattern: '^_' }],
    },
  },
  {
    files: ['packages/dominio/**/*.ts', 'apps/api/**/*.ts', 'apps/web/**/*.{ts,tsx}'],
    rules: { 'no-restricted-syntax': ['error', ...prohibidoConDinero] },
  },
  {
    files: ['apps/web/**/*.{ts,tsx}'],
    rules: { 'no-restricted-syntax': ['error', ...prohibidoConDinero, dominioCompletoEnLaVista] },
  },
  {
    files: ['apps/web/src/**/*.tsx'],
    ignores: ['apps/web/src/compartido/ui/atomos/**'],
    rules: { 'no-restricted-syntax': ['error', ...prohibidoConDinero, dominioCompletoEnLaVista, ...elementosCrudos] },
  },
  {
    files: ['apps/web/src/**/*.{ts,tsx}'],
    ignores: ['apps/web/src/servicios/**'],
    rules: {
      'no-restricted-globals': [
        'error',
        { name: 'fetch', message: 'Las llamadas HTTP viven en src/servicios/api/. Usa clienteDeLaApi() desde app/, acciones/ o proxy.ts.' },
      ],
    },
  },
  {
    files: ['apps/web/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-properties': [
        'error',
        {
          object: 'crypto',
          property: 'randomUUID',
          message: "Usa idAleatorio de '@/compartido/ids': crypto.randomUUID no existe cuando la app se abre por http (por ejemplo, desde el teléfono en la red local).",
        },
      ],
    },
  },
  {
    files: ['apps/web/**/*.{ts,tsx}'],
    plugins: { 'react-hooks': reactHooks, '@next/next': nextPlugin },
    settings: { next: { rootDir: 'apps/web/' } },
    rules: {
      ...reactHooks.configs.recommended.rules,
      ...nextPlugin.configs.recommended.rules,
      ...nextPlugin.configs['core-web-vitals'].rules,
    },
  },
  {
    files: ['apps/web/src/**/*.{ts,tsx}'],
    ignores: ['apps/web/src/servicios/**', 'apps/web/src/**/acciones/**', 'apps/web/src/proxy.ts', 'apps/web/src/app/**', 'apps/web/src/compartido/ui/**'],
    rules: {
      'no-restricted-imports': ['error', { patterns: [soloServiciosHablanConSupabase, sinServiciosEnLaVista, sinLinkCrudo] }],
    },
  },
  {
    files: ['apps/web/src/**/acciones/**/*.{ts,tsx}', 'apps/web/src/proxy.ts', 'apps/web/src/app/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': ['error', { patterns: [soloServiciosHablanConSupabase, sinLinkCrudo] }],
    },
  },
  {
    files: ['apps/web/src/servicios/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': ['error', { patterns: [sinLinkCrudo] }],
    },
  },
  ...capasAtomicas.map(({ capa, prohibidas }) => ({
    files: [`apps/web/src/compartido/ui/${capa}/**/*.{ts,tsx}`],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            soloServiciosHablanConSupabase,
            sinServiciosEnLaVista,
            ...(capa === 'atomos' ? [] : [sinLinkCrudo]),
            {
              group: [...prohibidas.map((otra) => `@/compartido/ui/${otra}/*`), ...prohibidas.map((otra) => `../${otra}/*`), '@/funcionalidades/*'],
              message: `Diseño atómico: un componente de ${capa} solo usa piezas de su nivel o de niveles más chicos (átomos → moléculas → plantillas). Si necesitas algo de un nivel mayor, el componente pertenece a ese nivel.`,
            },
          ],
        },
      ],
    },
  })),
  {
    files: ['packages/dominio/src/**/*.ts', 'apps/api/src/servicios/**/*.ts'],
    ignores: ['**/*.test.ts'],
    rules: { 'no-restricted-syntax': ['error', ...prohibidoConDinero, errorSinCodigo] },
  },
  {
    files: ['packages/dominio/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['express', 'zod', 'pg', '@prisma/*', '@supabase/*'],
              message: 'El dominio es código puro: no importa frameworks ni la base. Recibe datos y devuelve datos.',
            },
          ],
        },
      ],
    },
  },
  {
    files: ['apps/api/src/**/*.ts'],
    ignores: ['apps/api/src/repositorios/prisma/**', 'apps/api/src/db/**', 'apps/api/src/arranque.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['pg', '@prisma/*', '**/generated/**', '**/repositorios/prisma/**'],
              message: 'La base de datos solo se toca dentro de repositorios/prisma/. Fuera de ahí usa las interfaces de repositorios/index.ts.',
            },
          ],
        },
      ],
    },
  },
  {
    files: ['apps/api/src/servicios/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['express', 'zod', 'pg', '@prisma/*', '**/generated/**', '**/repositorios/prisma/**', '**/repositorios/memoria/**', '**/rutas/**'],
              message: 'Un servicio recibe los repositorios por parámetro y solo importa sus interfaces de repositorios/index.ts. No importa Express, Prisma, implementaciones ni rutas.',
            },
          ],
        },
      ],
    },
  },
  {
    files: ['apps/api/src/rutas/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['pg', '@prisma/*', '**/generated/**', '**/repositorios/prisma/**', '**/repositorios/memoria/**'],
              message: 'Las rutas solo validan y llaman a un servicio. El acceso a datos vive en repositorios/ y llega por crearApp({ repos }).',
            },
          ],
        },
      ],
    },
  },
  {
    files: ['**/*.mjs'],
    ...tseslint.configs.disableTypeChecked,
  },
);
