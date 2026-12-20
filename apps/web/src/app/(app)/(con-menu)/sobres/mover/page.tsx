import { Suspense } from 'react';
import { EncabezadoDeSobres } from '@/funcionalidades/sobres/componentes/encabezado-de-sobres';
import { ErrorDeSobres, EsqueletoDeSobres } from '@/funcionalidades/sobres/componentes/estados-de-sobres';
import { MoverDesdeLaLista } from '@/funcionalidades/sobres/componentes/mover-desde-la-lista';
import { leerSobres } from '@/funcionalidades/sobres/servicios/leer-sobres';
import { opcionesParaMover } from '@/funcionalidades/sobres/servicios/opciones-de-sobres';
import { pantallaDeSobres } from '@/funcionalidades/sobres/servicios/pantalla-de-sobres';
import { clienteDeLaApi } from '@/servicios/api/cliente';
import { leerSesion } from '@/servicios/supabase/sesion';

async function Contenido() {
  const sesion = await leerSesion();
  const lectura = sesion === null ? null : await leerSobres(clienteDeLaApi(sesion.token));
  if (lectura?.tipo !== 'listo') {
    return (
      <main className="flex min-h-dvh flex-col gap-5 px-5 pt-5 pb-28">
        <EncabezadoDeSobres />
        <ErrorDeSobres sinPeriodo={lectura?.tipo === 'sin_periodo'} />
      </main>
    );
  }
  return <MoverDesdeLaLista pantalla={pantallaDeSobres(lectura.datos.sobres, lectura.datos.tarjetas)} opciones={opcionesParaMover(lectura.datos.sobres)} />;
}

export default function PaginaDeMover() {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-dvh flex-col gap-5 px-5 pt-5 pb-28">
          <EncabezadoDeSobres />
          <EsqueletoDeSobres />
        </main>
      }
    >
      <Contenido />
    </Suspense>
  );
}
