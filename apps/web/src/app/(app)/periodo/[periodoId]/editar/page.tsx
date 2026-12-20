import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { IndicadorDeCarga } from '@/compartido/ui/atomos/indicador-de-carga';
import { ErrorDeCarga } from '@/compartido/ui/moleculas/estados-de-carga';
import { editarMiPeriodo } from '@/funcionalidades/periodos/acciones/editar-periodo';
import { EditarPeriodo } from '@/funcionalidades/periodos/componentes/editar-periodo';
import { leerResumenDelPeriodo } from '@/funcionalidades/periodos/servicios/leer-periodos';
import { MarcoDeCaptura } from '@/funcionalidades/registro/componentes/marco-de-captura';
import { clienteDeLaApi } from '@/servicios/api/cliente';
import { leerSesion } from '@/servicios/supabase/sesion';

const TITULO = 'Editar periodo';

async function Contenido({ periodoId }: { readonly periodoId: string }) {
  const sesion = await leerSesion();
  const lectura = sesion === null ? null : await leerResumenDelPeriodo(clienteDeLaApi(sesion.token), periodoId);
  if (lectura?.tipo === 'no_existe') {
    notFound();
  }
  if (lectura?.tipo !== 'listo') {
    return <ErrorDeCarga titulo="No pudimos cargar tu periodo" />;
  }
  const periodo = lectura.datos.resumen.periodo;
  return <EditarPeriodo periodo={periodo} volverA={periodo.estado === 'cerrado' ? `/periodo/${encodeURIComponent(periodo.id)}` : '/periodo'} editar={editarMiPeriodo} />;
}

export default async function PaginaDeEditarPeriodo({ params }: { readonly params: Promise<{ readonly periodoId: string }> }) {
  const { periodoId } = await params;
  return (
    <MarcoDeCaptura titulo={TITULO}>
      <Suspense
        fallback={
          <div className="flex justify-center py-10">
            <IndicadorDeCarga etiqueta="Cargando el periodo" />
          </div>
        }
      >
        <Contenido periodoId={decodeURIComponent(periodoId)} />
      </Suspense>
    </MarcoDeCaptura>
  );
}
