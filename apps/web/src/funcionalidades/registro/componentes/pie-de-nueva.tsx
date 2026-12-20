import { Boton } from '@/compartido/ui/atomos/boton';

export function PieDeNueva({ texto, alPedir, cerrar }: { readonly texto: string; readonly alPedir: () => void; readonly cerrar: () => void }) {
  return (
    <Boton
      variante="secundario"
      onClick={() => {
        cerrar();
        alPedir();
      }}
    >
      {texto}
    </Boton>
  );
}
