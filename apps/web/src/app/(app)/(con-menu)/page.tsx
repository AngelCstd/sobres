import { redirect } from 'next/navigation';
import { Suspense } from 'react';
import { ErrorDelInicio } from '@/funcionalidades/inicio/componentes/error-del-inicio';
import { EsqueletoDelInicio } from '@/funcionalidades/inicio/componentes/esqueleto-del-inicio';
import { Inicio } from '@/funcionalidades/inicio/componentes/inicio';
import { hayCobros, leerCuentasParaCobrar } from '@/funcionalidades/inicio/servicios/cuentas-para-cobrar';
import { leerResumen } from '@/funcionalidades/inicio/servicios/leer-resumen';
import { necesitaOnboarding, RUTA_DEL_ONBOARDING } from '@/funcionalidades/onboarding/servicios/destino-del-inicio';
import { clienteDeLaApi } from '@/servicios/api/cliente';
import { leerSesion } from '@/servicios/supabase/sesion';

async function ContenidoDelInicio() {
  const sesion = await leerSesion();
  if (sesion === null) {
    return <ErrorDelInicio />;
  }
  const enviar = clienteDeLaApi(sesion.token);
  if (await necesitaOnboarding(enviar)) {
    redirect(RUTA_DEL_ONBOARDING);
  }
  const resultado = leerResumen(await enviar({ metodo: 'GET', ruta: '/resumen' }));
  if (resultado.tipo === 'listo') {
    const { pantalla } = resultado;
    const cuentasParaCobrar = hayCobros(pantalla) ? await leerCuentasParaCobrar(enviar) : [];
    return <Inicio pantalla={{ ...pantalla, cuentasParaCobrar }} />;
  }
  return <ErrorDelInicio sinPeriodo={resultado.tipo === 'sin_periodo'} />;
}

export default function PaginaDeInicio() {
  return (
    <Suspense fallback={<EsqueletoDelInicio />}>
      <ContenidoDelInicio />
    </Suspense>
  );
}
