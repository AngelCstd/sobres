import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { ErrorDeCarga, EsqueletoDeLista } from '@/compartido/ui/moleculas/estados-de-carga';
import { EditarCuenta } from '@/funcionalidades/cuentas/componentes/editar-cuenta';
import { leerCuenta } from '@/funcionalidades/cuentas/servicios/leer-cuentas';
import { MarcoDeCaptura } from '@/funcionalidades/registro/componentes/marco-de-captura';
import { clienteDeLaApi } from '@/servicios/api/cliente';
import { leerSesion } from '@/servicios/supabase/sesion';

async function Contenido({ cuentaId }: { readonly cuentaId: string }) {
  const sesion = await leerSesion();
  const lectura = sesion === null ? null : await leerCuenta(clienteDeLaApi(sesion.token), cuentaId);
  if (lectura?.tipo === 'no_existe') {
    notFound();
  }
  if (lectura?.tipo !== 'listo') {
    return <ErrorDeCarga titulo="No pudimos cargar esta cuenta" />;
  }
  return <EditarCuenta cuenta={lectura.datos} />;
}

export default async function PaginaDeEditarCuenta({ params }: { readonly params: Promise<{ readonly cuentaId: string }> }) {
  const { cuentaId } = await params;
  return (
    <MarcoDeCaptura titulo="Editar cuenta">
      <Suspense fallback={<EsqueletoDeLista filas={2} />}>
        <Contenido cuentaId={decodeURIComponent(cuentaId)} />
      </Suspense>
    </MarcoDeCaptura>
  );
}
