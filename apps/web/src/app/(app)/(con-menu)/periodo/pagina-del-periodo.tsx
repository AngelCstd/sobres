import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { ErrorDeCarga, EsqueletoDeLista } from '@/compartido/ui/moleculas/estados-de-carga';
import { DetalleDelPeriodoVista } from '@/funcionalidades/periodos/componentes/detalle-del-periodo';
import { MarcoDelPeriodo } from '@/funcionalidades/periodos/componentes/encabezado';
import { detalleDelPeriodo } from '@/funcionalidades/periodos/servicios/detalle-del-periodo';
import { leerResumenDelPeriodo } from '@/funcionalidades/periodos/servicios/leer-periodos';
import { clienteDeLaApi } from '@/servicios/api/cliente';
import { leerSesion } from '@/servicios/supabase/sesion';

async function Contenido({ periodoId, volverA }: { readonly periodoId: string | null; readonly volverA: string }) {
  const sesion = await leerSesion();
  const lectura = sesion === null ? null : await leerResumenDelPeriodo(clienteDeLaApi(sesion.token), periodoId);
  if (lectura?.tipo === 'no_existe') {
    notFound();
  }
  if (lectura?.tipo !== 'listo') {
    return (
      <MarcoDelPeriodo titulo="Detalle del periodo" volverA={volverA} etiqueta="Volver">
        <ErrorDeCarga titulo={lectura?.tipo === 'sin_periodo' ? 'No tienes un periodo abierto' : 'No pudimos cargar tu periodo'} />
      </MarcoDelPeriodo>
    );
  }
  return <DetalleDelPeriodoVista detalle={detalleDelPeriodo(lectura.datos.resumen, lectura.datos.sobres)} volverA={volverA} />;
}

export function PaginaDelPeriodo({ periodoId, volverA }: { readonly periodoId: string | null; readonly volverA: string }) {
  return (
    <Suspense
      fallback={
        <MarcoDelPeriodo titulo="Detalle del periodo" volverA={volverA} etiqueta="Volver">
          <EsqueletoDeLista filas={4} />
        </MarcoDelPeriodo>
      }
    >
      <Contenido periodoId={periodoId} volverA={volverA} />
    </Suspense>
  );
}
