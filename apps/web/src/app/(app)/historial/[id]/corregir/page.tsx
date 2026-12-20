import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { IndicadorDeCarga } from '@/compartido/ui/atomos/indicador-de-carga';
import { Correccion } from '@/funcionalidades/historial/componentes/correccion';
import { inicialDeLaCorreccion } from '@/funcionalidades/historial/servicios/correccion';
import { detalleDelMovimiento } from '@/funcionalidades/historial/servicios/detalle-del-movimiento';
import { leerMovimiento } from '@/funcionalidades/historial/servicios/leer-historial';
import { ErrorDelRegistro } from '@/funcionalidades/registro/componentes/error-del-registro';
import { MarcoDeCaptura } from '@/funcionalidades/registro/componentes/marco-de-captura';
import { PeriodoTerminado } from '@/funcionalidades/registro/componentes/periodo-terminado';
import { leerCatalogo } from '@/funcionalidades/registro/servicios/catalogo-de-registro';
import { clienteDeLaApi } from '@/servicios/api/cliente';
import { leerSesion } from '@/servicios/supabase/sesion';

const TITULO = 'Editar movimiento';

async function Contenido({ id }: { readonly id: string }) {
  const sesion = await leerSesion();
  if (sesion === null) {
    return (
      <MarcoDeCaptura titulo={TITULO}>
        <ErrorDelRegistro />
      </MarcoDeCaptura>
    );
  }
  const enviar = clienteDeLaApi(sesion.token);
  const [movimiento, catalogo] = await Promise.all([leerMovimiento(enviar, id), leerCatalogo(enviar)]);
  if (movimiento.tipo === 'no_existe') {
    notFound();
  }
  if (movimiento.tipo !== 'listo' || catalogo.tipo !== 'listo') {
    return (
      <MarcoDeCaptura titulo={TITULO}>
        <ErrorDelRegistro sinPeriodo={catalogo.tipo === 'sin_periodo'} />
      </MarcoDeCaptura>
    );
  }
  if (catalogo.catalogo.periodo.estado === 'terminado') {
    return (
      <MarcoDeCaptura titulo={TITULO}>
        <PeriodoTerminado nombre={catalogo.catalogo.periodo.nombre} />
      </MarcoDeCaptura>
    );
  }
  const inicial = inicialDeLaCorreccion(movimiento.datos.transaccion);
  if (inicial === null || !detalleDelMovimiento(movimiento.datos.transaccion, movimiento.datos.periodoAbiertoId).sePuedeCorregir) {
    notFound();
  }
  return <Correccion transaccionId={id} inicial={inicial} catalogo={catalogo.catalogo} />;
}

export default async function PaginaDeCorregir({ params }: { readonly params: Promise<{ readonly id: string }> }) {
  const { id } = await params;
  return (
    <Suspense
      fallback={
        <MarcoDeCaptura titulo={TITULO}>
          <div className="flex justify-center py-10">
            <IndicadorDeCarga etiqueta="Cargando el movimiento" />
          </div>
        </MarcoDeCaptura>
      }
    >
      <Contenido id={decodeURIComponent(id)} />
    </Suspense>
  );
}
