import { Suspense } from 'react';
import { IndicadorDeCarga } from '@/compartido/ui/atomos/indicador-de-carga';
import { ErrorDeSobres } from '@/funcionalidades/sobres/componentes/estados-de-sobres';
import { Repartir } from '@/funcionalidades/sobres/componentes/repartir';
import { leerSobres } from '@/funcionalidades/sobres/servicios/leer-sobres';
import { MarcoDeCaptura } from '@/funcionalidades/registro/componentes/marco-de-captura';
import { clienteDeLaApi } from '@/servicios/api/cliente';
import { leerSesion } from '@/servicios/supabase/sesion';

async function Contenido() {
  const sesion = await leerSesion();
  const lectura = sesion === null ? null : await leerSobres(clienteDeLaApi(sesion.token));
  if (lectura?.tipo !== 'listo') {
    return (
      <MarcoDeCaptura titulo="Repartir">
        <ErrorDeSobres sinPeriodo={lectura?.tipo === 'sin_periodo'} />
      </MarcoDeCaptura>
    );
  }
  return <Repartir sobres={lectura.datos.sobres} />;
}

export default function PaginaDeRepartir() {
  return (
    <Suspense
      fallback={
        <MarcoDeCaptura titulo="Repartir">
          <div className="flex justify-center py-10">
            <IndicadorDeCarga etiqueta="Cargando tus sobres" />
          </div>
        </MarcoDeCaptura>
      }
    >
      <Contenido />
    </Suspense>
  );
}
