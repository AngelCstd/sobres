import { Suspense } from 'react';
import { TarjetasParaPagar } from '@/funcionalidades/hojas-rapidas/componentes/tarjetas-para-pagar';
import { cuentasDeLosPagos } from '@/funcionalidades/hojas-rapidas/servicios/cuentas-de-los-pagos';
import { leerDatosRapidos } from '@/funcionalidades/hojas-rapidas/servicios/leer-datos-rapidos';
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
  const enviar = sesion === null ? null : clienteDeLaApi(sesion.token);
  const [lectura, datos] = enviar === null ? [null, null] : await Promise.all([leerSobres(enviar), leerDatosRapidos(enviar)]);
  if (lectura?.tipo !== 'listo') {
    return (
      <Marco>
        <ErrorDeSobres sinPeriodo={lectura?.tipo === 'sin_periodo'} />
      </Marco>
    );
  }
  const pantalla = pantallaDeSobres(lectura.datos.sobres, lectura.datos.tarjetas);
  return (
    <ListaDeSobres
      pantalla={pantalla}
      tarjetas={datos === null ? undefined : <TarjetasParaPagar filas={pantalla.tarjetas} cuentas={cuentasDeLosPagos(lectura.datos.sobres, lectura.datos.tarjetas)} datos={datos} />}
    />
  );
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
