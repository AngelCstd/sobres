import { GRUPOS_DE_ICONOS } from '@/compartido/iconos/catalogo-de-iconos';
import { CampoOculto } from '@/compartido/ui/atomos/campo-oculto';
import { SelectorDeIcono } from '@/compartido/ui/moleculas/selector-de-icono';
import type { TipoDeCuentaPropia } from '../esquemas/cuentas';
import { GRUPO_DE_ICONOS_POR_TIPO } from '../servicios/textos-de-cuentas';

type PropiedadesDeElegirIcono = {
  readonly tipo: TipoDeCuentaPropia;
  readonly valor: string | null;
  readonly alCambiar: (icono: string) => void;
};

export function ElegirIcono({ tipo, valor, alCambiar }: PropiedadesDeElegirIcono) {
  const primero = GRUPO_DE_ICONOS_POR_TIPO[tipo];
  const grupos = [...GRUPOS_DE_ICONOS.filter((grupo) => grupo.nombre === primero), ...GRUPOS_DE_ICONOS.filter((grupo) => grupo.nombre !== primero)];
  return (
    <>
      {valor === null ? null : <CampoOculto name="icono" value={valor} />}
      <SelectorDeIcono nombre="icono-visible" leyenda="Elige un emoji (opcional)" grupos={grupos} valor={valor} alCambiar={alCambiar} />
    </>
  );
}
