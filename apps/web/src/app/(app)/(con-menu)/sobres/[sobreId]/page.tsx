import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { DetalleDeSobre } from '@/funcionalidades/sobres/componentes/detalle-de-sobre';
import { ErrorDeSobres, EsqueletoDeSobres } from '@/funcionalidades/sobres/componentes/estados-de-sobres';
import { detalleDelSobre } from '@/funcionalidades/sobres/servicios/detalle-del-sobre';
import { leerSobre } from '@/funcionalidades/sobres/servicios/leer-sobres';
import { opcionesParaMover } from '@/funcionalidades/sobres/servicios/opciones-de-sobres';
import { clienteDeLaApi } from '@/servicios/api/cliente';
import { leerSesion } from '@/servicios/supabase/sesion';

function Marco({ children }: { readonly children: React.ReactNode }) {
  return <main className="flex min-h-dvh flex-col gap-5 px-5 pt-5 pb-28">{children}</main>;
}

async function Contenido({ sobreId }: { readonly sobreId: string }) {
  const sesion = await leerSesion();
  const lectura = sesion === null ? null : await leerSobre(clienteDeLaApi(sesion.token), sobreId);
  if (lectura?.tipo === 'no_existe') {
    notFound();
  }
  if (lectura?.tipo !== 'listo') {
    return (
      <Marco>
        <ErrorDeSobres titulo="No pudimos cargar este sobre" sinPeriodo={lectura?.tipo === 'sin_periodo'} />
      </Marco>
    );
  }
  const { datos } = lectura;
  const sinSobre = datos.sobres.find((fila) => fila.sobre.tipo === 'por_repartir')?.estado.saldo;
  return (
    <DetalleDeSobre
      detalle={detalleDelSobre(datos.sobre, datos.movimientos, datos.periodo.hoy)}
      opciones={opcionesParaMover(datos.sobres)}
      sinSobre={sinSobre ?? datos.sobre.estado.saldo}
    />
  );
}

export default async function PaginaDeUnSobre({ params }: { readonly params: Promise<{ readonly sobreId: string }> }) {
  const { sobreId } = await params;
  return (
    <Suspense
      fallback={
        <Marco>
          <EsqueletoDeSobres />
        </Marco>
      }
    >
      <Contenido sobreId={decodeURIComponent(sobreId)} />
    </Suspense>
  );
}
