import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { ErrorDeCarga, EsqueletoDeLista } from '@/compartido/ui/moleculas/estados-de-carga';
import { EncabezadoConVolver } from '@/funcionalidades/cuentas/componentes/encabezado-de-cuenta';
import { DetalleDelMovimiento } from '@/funcionalidades/historial/componentes/detalle-del-movimiento';
import { detalleDelMovimiento } from '@/funcionalidades/historial/servicios/detalle-del-movimiento';
import { leerMovimiento } from '@/funcionalidades/historial/servicios/leer-historial';
import { RUTAS } from '@/funcionalidades/navegacion/servicios/rutas';
import { clienteDeLaApi } from '@/servicios/api/cliente';
import { leerSesion } from '@/servicios/supabase/sesion';

function Marco({ children }: { readonly children: React.ReactNode }) {
  return (
    <main className="flex min-h-dvh flex-col gap-5 px-5 pt-5 pb-28">
      <EncabezadoConVolver titulo="Movimiento" volverA={RUTAS.historial} etiqueta="Volver al historial" />
      {children}
    </main>
  );
}

async function Contenido({ id }: { readonly id: string }) {
  const sesion = await leerSesion();
  const lectura = sesion === null ? null : await leerMovimiento(clienteDeLaApi(sesion.token), id);
  if (lectura?.tipo === 'no_existe') {
    notFound();
  }
  if (lectura?.tipo !== 'listo') {
    return (
      <Marco>
        <ErrorDeCarga titulo="No pudimos cargar este movimiento" />
      </Marco>
    );
  }
  return <DetalleDelMovimiento detalle={detalleDelMovimiento(lectura.datos.transaccion, lectura.datos.periodoAbiertoId)} />;
}

export default async function PaginaDeUnMovimiento({ params }: { readonly params: Promise<{ readonly id: string }> }) {
  const { id } = await params;
  return (
    <Suspense
      fallback={
        <Marco>
          <EsqueletoDeLista filas={3} />
        </Marco>
      }
    >
      <Contenido id={decodeURIComponent(id)} />
    </Suspense>
  );
}
