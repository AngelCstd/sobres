import { Suspense } from 'react';
import { EncabezadoDeSobres } from '@/funcionalidades/sobres/componentes/encabezado-de-sobres';
import { ErrorDeSobres, EsqueletoDeSobres } from '@/funcionalidades/sobres/componentes/estados-de-sobres';
import { ListaDeSobres } from '@/funcionalidades/sobres/componentes/lista-de-sobres';
import { leerSobres } from '@/funcionalidades/sobres/servicios/leer-sobres';
import { pantallaDeSobres } from '@/funcionalidades/sobres/servicios/pantalla-de-sobres';
import { clienteDeLaApi } from '@/servicios/api/cliente';
import { leerSesion } from '@/servicios/supabase/sesion';

function Marco({ children }: { readonly children: React.ReactNode }) {
  return (
    <main className="flex min-h-dvh flex-col gap-5 px-5 pt-5 pb-28">
      <EncabezadoDeSobres />
      {children}
    </main>
  );
}

async function Contenido() {
  const sesion = await leerSesion();
  const lectura = sesion === null ? null : await leerSobres(clienteDeLaApi(sesion.token));
  if (lectura?.tipo !== 'listo') {
    return (
      <Marco>
        <ErrorDeSobres sinPeriodo={lectura?.tipo === 'sin_periodo'} />
      </Marco>
    );
  }
  return <ListaDeSobres pantalla={pantallaDeSobres(lectura.datos.sobres, lectura.datos.tarjetas)} />;
}

export default function PaginaDeSobres() {
  return (
    <Suspense
      fallback={
        <Marco>
          <EsqueletoDeSobres />
        </Marco>
      }
    >
      <Contenido />
    </Suspense>
  );
}
