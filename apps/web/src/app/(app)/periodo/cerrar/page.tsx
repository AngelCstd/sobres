import { Suspense } from 'react';
import { IndicadorDeCarga } from '@/compartido/ui/atomos/indicador-de-carga';
import { ErrorDeCarga } from '@/compartido/ui/moleculas/estados-de-carga';
import { cerrarMiPeriodo } from '@/funcionalidades/periodos/acciones/cerrar-periodo';
import { Cierre } from '@/funcionalidades/periodos/componentes/cierre';
import { pasosDelCierre } from '@/funcionalidades/periodos/servicios/cierre';
import { leerDatosDelCierre } from '@/funcionalidades/periodos/servicios/leer-periodos';
import { MarcoDeCaptura } from '@/funcionalidades/registro/componentes/marco-de-captura';
import { clienteDeLaApi } from '@/servicios/api/cliente';
import { leerSesion } from '@/servicios/supabase/sesion';

const TITULO = 'Cerrar periodo';

async function Contenido() {
  const sesion = await leerSesion();
  const lectura = sesion === null ? null : await leerDatosDelCierre(clienteDeLaApi(sesion.token));
  if (lectura?.tipo !== 'listo') {
    return (
      <MarcoDeCaptura titulo={TITULO}>
        <ErrorDeCarga titulo={lectura?.tipo === 'sin_periodo' ? 'No tienes un periodo por cerrar' : 'No pudimos preparar el cierre'} />
      </MarcoDeCaptura>
    );
  }
  return <Cierre pasos={pasosDelCierre(lectura.datos)} vista={lectura.datos.vista} cerrar={cerrarMiPeriodo} />;
}

export default function PaginaDeCerrarPeriodo() {
  return (
    <Suspense
      fallback={
        <MarcoDeCaptura titulo={TITULO}>
          <div className="flex justify-center py-10">
            <IndicadorDeCarga etiqueta="Preparando el cierre" />
          </div>
        </MarcoDeCaptura>
      }
    >
      <Contenido />
    </Suspense>
  );
}
