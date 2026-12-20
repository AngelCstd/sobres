import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { ErrorDeCarga, EsqueletoDeLista } from '@/compartido/ui/moleculas/estados-de-carga';
import { EncabezadoConVolver } from '@/funcionalidades/cuentas/componentes/encabezado-de-cuenta';
import { DetalleDeSobresVista } from '@/funcionalidades/historial/componentes/detalle-del-movimiento';
import { detalleDeSobres } from '@/funcionalidades/historial/servicios/detalle-del-movimiento';
import { leerGrupoDeSobres } from '@/funcionalidades/historial/servicios/leer-historial';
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

async function Contenido({ grupoId }: { readonly grupoId: string }) {
  const sesion = await leerSesion();
  const lectura = sesion === null ? null : await leerGrupoDeSobres(clienteDeLaApi(sesion.token), grupoId);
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
  return <DetalleDeSobresVista detalle={detalleDeSobres(lectura.datos.grupo, lectura.datos.periodoAbiertoId)} />;
}

export default async function PaginaDeUnMovimientoEntreSobres({ params }: { readonly params: Promise<{ readonly grupoId: string }> }) {
  const { grupoId } = await params;
  return (
    <Suspense
      fallback={
        <Marco>
          <EsqueletoDeLista filas={3} />
        </Marco>
      }
    >
      <Contenido grupoId={decodeURIComponent(grupoId)} />
    </Suspense>
  );
}
