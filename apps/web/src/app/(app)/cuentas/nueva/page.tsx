import { FormularioDeCuentaNueva } from '@/funcionalidades/cuentas/componentes/formulario-de-cuenta-nueva';
import { tipoDeLaRuta } from '@/funcionalidades/cuentas/servicios/textos-de-cuentas';
import { MarcoDeCaptura } from '@/funcionalidades/registro/componentes/marco-de-captura';

export default async function PaginaDeNuevaCuenta({ searchParams }: { readonly searchParams: Promise<{ readonly tipo?: string | string[] }> }) {
  const { tipo } = await searchParams;
  const tipoInicial = tipoDeLaRuta(tipo);
  return (
    <MarcoDeCaptura titulo={tipoInicial === 'persona' ? 'Nueva persona' : 'Nueva cuenta'}>
      <FormularioDeCuentaNueva tipoInicial={tipoInicial} />
    </MarcoDeCaptura>
  );
}
