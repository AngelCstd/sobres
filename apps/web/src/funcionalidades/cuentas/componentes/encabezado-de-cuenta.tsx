import { Enlace } from '@/compartido/ui/atomos/enlace';
import { IconoAtras } from '@/compartido/ui/atomos/iconos';
import { BotonDePerfil } from '@/funcionalidades/navegacion/componentes/boton-de-perfil';

export function EncabezadoConVolver({ titulo, volverA, etiqueta }: { readonly titulo: string; readonly volverA: string; readonly etiqueta: string }) {
  return (
    <header className="flex h-11 items-center gap-3">
      <Enlace href={volverA} variante="simple" aria-label={etiqueta} className="flex h-11 w-11 items-center justify-center rounded-pastilla border border-borde bg-superficie">
        <IconoAtras tamano={20} />
      </Enlace>
      <span className="flex-1 text-center text-[15px] font-semibold">{titulo}</span>
      <BotonDePerfil />
    </header>
  );
}
