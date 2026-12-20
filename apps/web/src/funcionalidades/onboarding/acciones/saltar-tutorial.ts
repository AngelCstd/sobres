'use server';

import { redirect } from 'next/navigation';
import { RUTAS } from '@/funcionalidades/navegacion/servicios/rutas';

export async function saltarTutorial(): Promise<void> {
  await Promise.resolve();
  redirect(RUTAS.nuevoPeriodo);
}
