import { Suspense } from 'react';
import { ErrorDeCarga, EsqueletoDeLista } from '@/compartido/ui/moleculas/estados-de-carga';
import { MarcoDePeriodosAnteriores, PeriodosAnterioresVista } from '@/funcionalidades/periodos/componentes/periodos-anteriores';
import { leerPeriodosAnteriores } from '@/funcionalidades/periodos/servicios/leer-periodos';
import { periodosAnteriores } from '@/funcionalidades/periodos/servicios/periodos-anteriores';
import { clienteDeLaApi } from '@/servicios/api/cliente';
import { leerSesion } from '@/servicios/supabase/sesion';

async function Contenido() {
  const sesion = await leerSesion();
  const lectura = sesion === null ? null : await leerPeriodosAnteriores(clienteDeLaApi(sesion.token));
  if (lectura?.tipo !== 'listo') {
    return (
      <MarcoDePeriodosAnteriores>
        <ErrorDeCarga titulo="No pudimos cargar tus periodos" />
      </MarcoDePeriodosAnteriores>
    );
  }
  return <PeriodosAnterioresVista periodos={periodosAnteriores(lectura.datos.periodos, lectura.datos.ahorro)} />;
}

export default function PaginaDePeriodosAnteriores() {
  return (
    <Suspense
      fallback={
        <MarcoDePeriodosAnteriores>
          <EsqueletoDeLista filas={4} />
        </MarcoDePeriodosAnteriores>
      }
    >
      <Contenido />
    </Suspense>
  );
}
