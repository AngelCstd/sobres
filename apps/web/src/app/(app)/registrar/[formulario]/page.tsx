import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { IndicadorDeCarga } from '@/compartido/ui/atomos/indicador-de-carga';
import { ErrorDelRegistro } from '@/funcionalidades/registro/componentes/error-del-registro';
import { MarcoDeCaptura } from '@/funcionalidades/registro/componentes/marco-de-captura';
import { PeriodoTerminado } from '@/funcionalidades/registro/componentes/periodo-terminado';
import { type FormularioDelRegistro, Registro, TITULOS_DE_CAPTURA } from '@/funcionalidades/registro/componentes/registro';
import { leerCatalogo } from '@/funcionalidades/registro/servicios/catalogo-de-registro';
import { clienteDeLaApi } from '@/servicios/api/cliente';
import { leerSesion } from '@/servicios/supabase/sesion';

const FORMULARIOS: Readonly<Record<string, FormularioDelRegistro>> = {
  gasto: 'gasto',
  ingreso: 'ingreso',
  pasar: 'transferencia',
  prestamo: 'prestamo',
};

async function ContenidoDelRegistro({ formulario }: { readonly formulario: FormularioDelRegistro }) {
  const titulo = TITULOS_DE_CAPTURA[formulario];
  const sesion = await leerSesion();
  if (sesion === null) {
    return (
      <MarcoDeCaptura titulo={titulo}>
        <ErrorDelRegistro />
      </MarcoDeCaptura>
    );
  }
  const lectura = await leerCatalogo(clienteDeLaApi(sesion.token));
  if (lectura.tipo !== 'listo') {
    return (
      <MarcoDeCaptura titulo={titulo}>
        <ErrorDelRegistro sinPeriodo={lectura.tipo === 'sin_periodo'} />
      </MarcoDeCaptura>
    );
  }
  if (lectura.catalogo.periodo.estado === 'terminado') {
    return (
      <MarcoDeCaptura titulo={titulo}>
        <PeriodoTerminado nombre={lectura.catalogo.periodo.nombre} />
      </MarcoDeCaptura>
    );
  }
  return <Registro formulario={formulario} catalogo={lectura.catalogo} />;
}

export default async function PaginaDeUnRegistro({ params }: { readonly params: Promise<{ readonly formulario: string }> }) {
  const { formulario } = await params;
  const elegido = FORMULARIOS[formulario];
  if (elegido === undefined) {
    notFound();
  }
  return (
    <Suspense
      fallback={
        <MarcoDeCaptura titulo={TITULOS_DE_CAPTURA[elegido]}>
          <div className="flex justify-center py-10">
            <IndicadorDeCarga etiqueta="Cargando tus cuentas y sobres" />
          </div>
        </MarcoDeCaptura>
      }
    >
      <ContenidoDelRegistro formulario={elegido} />
    </Suspense>
  );
}
