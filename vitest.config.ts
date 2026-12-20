import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import { configDefaults, defineConfig } from 'vitest/config';

const sinPruebasDeBase = [...configDefaults.exclude, '**/*.db.test.ts'];

export default defineConfig({
  test: {
    projects: [
      {
        test: {
          name: 'dominio-y-api',
          include: ['packages/**/*.test.ts', 'apps/api/**/*.test.ts'],
          exclude: sinPruebasDeBase,
        },
      },
      {
        plugins: [react()],
        resolve: { alias: { '@': fileURLToPath(new URL('./apps/web/src', import.meta.url)) } },
        test: {
          name: 'web',
          environment: 'jsdom',
          setupFiles: ['apps/web/vitest.setup.ts'],
          include: ['apps/web/**/*.test.{ts,tsx}'],
          exclude: sinPruebasDeBase,
        },
      },
    ],
  },
});
