# Presupuestos

App de presupuestos con sobres y partida doble. El plan completo vive en el documento "Plan de la nueva app de presupuestos".

## Comandos

- `pnpm dev`: levanta todo en desarrollo (API en http://localhost:3001, revisa `GET /salud`).
- `pnpm verificar`: lint, tipos y pruebas. Debe quedar en verde antes de entregar algo.
- `pnpm pruebas:db`: pruebas de las reglas de la base y del contrato de repositorios. Usan `DIRECT_URL` de `apps/api/.env`.
- Variables de entorno: en desarrollo solo existen las de pruebas. No hay variables ni URLs "de pruebas" aparte: el código lee siempre los mismos nombres (`DATABASE_URL`, `DIRECT_URL`, `SUPABASE_URL`) y producción las inyecta fuera de nuestro alcance. Nunca pidas ni leas valores de producción.

## Arquitectura

- `packages/dominio`: funciones puras. No importa Express, Prisma ni la base (lo bloquea el lint).
- `apps/api/src/rutas`: validan con Zod y llaman a un servicio. No tocan repositorios.
- `apps/api/src/servicios`: un caso de uso por archivo. Reciben los repositorios por parámetro y solo conocen sus interfaces.
- `apps/api/src/repositorios`: patrón Repository, uno por agregado (cuentas, sobres, periodos, operaciones).
  - `index.ts` y `repositorio-*.ts`: solo interfaces. Es lo único que ven servicios y rutas.
  - `prisma/`: la única implementación que toca la base. Prisma, `pg` y `generated/` solo se importan aquí (y en `src/db/` para pruebas de reglas SQL); el lint lo bloquea en el resto.
  - `memoria/`: implementación en memoria para pruebas HTTP rápidas.
  - `contrato/`: pruebas que toda implementación debe pasar. Para cambiar de base se escribe otra carpeta junto a `prisma/` y se corre el mismo contrato.
- `apps/api/src/arranque.ts`: arma la app con Prisma y JWKS de Supabase. Es el único archivo fuera de `repositorios/prisma` que puede importar Prisma. `servidor.ts` (dev) y `vercel.ts` (Vercel) lo usan. En Vercel, `apps/api/scripts/empaquetar-para-vercel.mjs` junta la API y `packages/dominio` en un solo archivo con esbuild (Build Output API), porque Vercel no compila el `.ts` de los paquetes del workspace.
- La base solo la escribe la API. El rol `authenticated` de Supabase es de solo lectura (RLS por usuario); las reglas de dinero y presupuesto viven también en triggers.
- `apps/web`: Next.js con App Router, solo para teléfono (en pantallas `md` o más grandes muestra un aviso). Estilo minimalista con los tokens de `src/app/globals.css`; el color se reserva para las categorías.
  - `src/compartido/ui/{atomos,moleculas,plantillas}`: diseño atómico. Un átomo no usa moléculas ni plantillas; una molécula no usa plantillas; ninguno importa de `funcionalidades` (lo bloquea el lint). Los organismos (formularios, listas) viven en la funcionalidad que los usa.
  - `src/compartido/formularios`: leer un `FormData` con un esquema Zod y devolver errores por campo.
  - `src/funcionalidades/<dominio>/{componentes,hooks,servicios,esquemas,acciones}`: los componentes solo pintan; la lógica vive en `servicios` como funciones puras (reducers incluidos) que reciben sus dependencias; `hooks` conectan esos reducers con React; `acciones` son los Server Actions que conectan Supabase y la API.
  - Del dominio se importa por subruta (`@presupuestos/dominio/dinero`): Turbopack no resuelve los `./archivo.js` del índice (lo bloquea el lint).
  - Onboarding (`funcionalidades/onboarding`): tutorial de práctica con `useReducer`; nada se guarda en la base hasta que la persona decide pasarlo a su cuenta al final.
  - Supabase, cookies y `fetch` a la API solo viven en `src/servicios/` (`supabase/` y `api/`). Solo `app/`, `acciones/` y `proxy.ts` importan de `@/servicios`; lo transversal de UI (como la sesión) llega por contexto y hook (`useSesion()`), sin prop drilling (lo bloquea el lint).
  - Nada de elementos crudos interactivos (`button`, `a`, `input`, `select`, `textarea`, `form`, `label`, `dialog`, `details`, `summary`, `next/link`) fuera de `compartido/ui/atomos`: se usa el átomo con su variante, y si falta una variante se agrega al átomo (lo bloquea el lint).
- Migraciones: SQL escrito a mano en `apps/api/prisma/migrations`, aplicado con `prisma migrate deploy`. Nunca `migrate dev` ni `db push`.

## Reglas estrictas

- **Nunca correr build.** Ni `pnpm build`, ni `next build`, ni `vercel build`, ni `tsc --build`. El build solo lo corre Angel cuando hay que verificar algo. Un hook en `.claude/settings.json` lo bloquea.
- **Cero comentarios en el código.** Lo bloquea el lint (`propias/sin-comentarios`).
- **Dinero siempre en `Centavos` (bigint).** Lo bloquea el lint en `packages/dominio` y `apps/api`. En JSON los montos viajan como texto en centavos (`"12550"`), de entrada y de salida.
- **Errores con código.** Nada de `throw new Error` en dominio ni servicios: se lanza un `ErrorDominio` y su código se mapea a HTTP en `errores-http.ts` (el tipo obliga a mapear cada uno).
- **Decisiones de diseño que no estén en el plan se platican con el orquestador antes de tomarlas.**
- **Un ejemplo chico a la vez.** Al terminar, se detiene y espera la revisión de Angel.
- **Las pruebas no se editan para que pasen.** Cada prueba dice en su nombre, en una línea, qué valida.
