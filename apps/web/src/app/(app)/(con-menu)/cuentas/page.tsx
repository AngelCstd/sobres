import { Suspense } from 'react';
import { ErrorDeCarga, EsqueletoDeLista } from '@/compartido/ui/moleculas/estados-de-carga';
import { ListaDeCuentas, MarcoDeCuentas } from '@/funcionalidades/cuentas/componentes/lista-de-cuentas';
import { leerCuentas } from '@/funcionalidades/cuentas/servicios/leer-cuentas';
import { pantallaDeCuentas } from '@/funcionalidades/cuentas/servicios/pantalla-de-cuentas';
import { clienteDeLaApi } from '@/servicios/api/cliente';
import { leerSesion } from '@/servicios/supabase/sesion';

async function Contenido() {
  const sesion = await leerSesion();
  const lectura = sesion === null ? null : await leerCuentas(clienteDeLaApi(sesion.token));
  if (lectura?.tipo !== 'listo') {
    return <ErrorDeCarga titulo="No pudimos cargar tus cuentas" />;
  }
  return <ListaDeCuentas pantalla={pantallaDeCuentas(lectura.datos)} />;
}

export default function PaginaDeCuentas() {
  return (
    <MarcoDeCuentas>
      <Suspense fallback={<EsqueletoDeLista />}>
        <Contenido />
      </Suspense>
    </MarcoDeCuentas>
  );
}
