import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { ErrorDeCarga, EsqueletoDeLista } from '@/compartido/ui/moleculas/estados-de-carga';
import { DetalleDeCuenta } from '@/funcionalidades/cuentas/componentes/detalle-de-cuenta';
import { EncabezadoConVolver } from '@/funcionalidades/cuentas/componentes/encabezado-de-cuenta';
import { detalleDeCuenta } from '@/funcionalidades/cuentas/servicios/detalle-de-cuenta';
import { leerCuentaConMovimientos } from '@/funcionalidades/cuentas/servicios/leer-cuentas';
import { AccionesDeLaCuenta } from '@/funcionalidades/hojas-rapidas/componentes/acciones-de-la-cuenta';
import { leerDatosRapidos } from '@/funcionalidades/hojas-rapidas/servicios/leer-datos-rapidos';
import { RUTAS } from '@/funcionalidades/navegacion/servicios/rutas';
import { hoyComoFecha } from '@/funcionalidades/onboarding/esquemas/periodo';
import { clienteDeLaApi } from '@/servicios/api/cliente';
import { leerSesion } from '@/servicios/supabase/sesion';

function Marco({ children }: { readonly children: React.ReactNode }) {
  return (
    <main className="flex min-h-dvh flex-col gap-5 px-5 pt-5 pb-28">
      <EncabezadoConVolver titulo="Cuenta" volverA={RUTAS.cuentas} etiqueta="Volver a tus cuentas" />
      {children}
    </main>
  );
}

async function Contenido({ cuentaId }: { readonly cuentaId: string }) {
  const sesion = await leerSesion();
  const enviar = sesion === null ? null : clienteDeLaApi(sesion.token);
  const [lectura, datos] = enviar === null ? [null, null] : await Promise.all([leerCuentaConMovimientos(enviar, cuentaId), leerDatosRapidos(enviar)]);
  if (lectura?.tipo === 'no_existe') {
    notFound();
  }
  if (lectura?.tipo !== 'listo') {
    return (
      <Marco>
        <ErrorDeCarga titulo="No pudimos cargar esta cuenta" />
      </Marco>
    );
  }
  const { cuenta } = lectura.datos;
  return (
    <DetalleDeCuenta
      detalle={detalleDeCuenta(cuenta, lectura.datos.movimientos, hoyComoFecha(new Date()))}
      acciones={<AccionesDeLaCuenta cuenta={{ id: cuenta.id, nombre: cuenta.nombre, tipo: cuenta.tipo, saldo: cuenta.saldo }} datos={datos} />}
    />
  );
}

export default async function PaginaDeUnaCuenta({ params }: { readonly params: Promise<{ readonly cuentaId: string }> }) {
  const { cuentaId } = await params;
  return (
    <Suspense
      fallback={
        <Marco>
          <EsqueletoDeLista filas={4} />
        </Marco>
      }
    >
      <Contenido cuentaId={decodeURIComponent(cuentaId)} />
    </Suspense>
  );
}
