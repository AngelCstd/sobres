import { Suspense } from 'react';
import { ErrorDeCarga, EsqueletoDeLista } from '@/compartido/ui/moleculas/estados-de-carga';
import { CuentasArchivadas } from '@/funcionalidades/cuentas/componentes/cuentas-archivadas';
import { EncabezadoConVolver } from '@/funcionalidades/cuentas/componentes/encabezado-de-cuenta';
import { leerCuentasArchivadas } from '@/funcionalidades/cuentas/servicios/leer-cuentas';
import { RUTAS } from '@/funcionalidades/navegacion/servicios/rutas';
import { clienteDeLaApi } from '@/servicios/api/cliente';
import { leerSesion } from '@/servicios/supabase/sesion';

async function Contenido() {
  const sesion = await leerSesion();
  const lectura = sesion === null ? null : await leerCuentasArchivadas(clienteDeLaApi(sesion.token));
  if (lectura?.tipo !== 'listo') {
    return <ErrorDeCarga titulo="No pudimos cargar tus cuentas archivadas" />;
  }
  return <CuentasArchivadas cuentas={lectura.datos} />;
}

export default function PaginaDeCuentasArchivadas() {
  return (
    <main className="flex min-h-dvh flex-col gap-5 px-5 pt-5 pb-28">
      <EncabezadoConVolver titulo="Archivadas" volverA={RUTAS.cuentas} etiqueta="Volver a tus cuentas" />
      <p className="m-0 px-1 text-[15px] leading-relaxed text-tenue">No aparecen en tus listas, pero su historial sigue guardado. Reactívalas cuando las vuelvas a usar.</p>
      <Suspense fallback={<EsqueletoDeLista filas={3} />}>
        <Contenido />
      </Suspense>
    </main>
  );
}
