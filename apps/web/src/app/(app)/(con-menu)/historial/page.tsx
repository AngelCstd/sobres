import { Suspense } from 'react';
import { ErrorDeCarga, EsqueletoDeLista } from '@/compartido/ui/moleculas/estados-de-carga';
import { Historial, MarcoDelHistorial } from '@/funcionalidades/historial/componentes/historial';
import { type Filtro, filtroDeLaRuta } from '@/funcionalidades/historial/servicios/pantalla-del-historial';
import { leerPaginaDelHistorial } from '@/funcionalidades/historial/servicios/leer-historial';
import { hoyComoFecha } from '@/funcionalidades/onboarding/esquemas/periodo';
import { clienteDeLaApi } from '@/servicios/api/cliente';
import { leerSesion } from '@/servicios/supabase/sesion';

async function Contenido({ filtro }: { readonly filtro: Filtro }) {
  const sesion = await leerSesion();
  const lectura = sesion === null ? null : await leerPaginaDelHistorial(clienteDeLaApi(sesion.token), filtro, null);
  if (lectura?.tipo !== 'listo') {
    return (
      <MarcoDelHistorial>
        <ErrorDeCarga titulo="No pudimos cargar tu historial" />
      </MarcoDelHistorial>
    );
  }
  return <Historial primera={lectura.datos} filtro={filtro} hoy={hoyComoFecha(new Date())} />;
}

export default async function PaginaDelHistorial({ searchParams }: { readonly searchParams: Promise<Readonly<Record<string, string | string[] | undefined>>> }) {
  const filtro = filtroDeLaRuta(await searchParams);
  return (
    <Suspense
      key={JSON.stringify(filtro)}
      fallback={
        <MarcoDelHistorial>
          <EsqueletoDeLista filas={6} />
        </MarcoDelHistorial>
      }
    >
      <Contenido filtro={filtro} />
    </Suspense>
  );
}
