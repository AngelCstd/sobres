import { BotonDePerfil } from '@/funcionalidades/navegacion/componentes/boton-de-perfil';

export function EncabezadoDeSobres() {
  return (
    <header className="flex h-11 items-center justify-between">
      <h1 className="m-0 text-[28px] font-bold tracking-tight">Sobres</h1>
      <BotonDePerfil />
    </header>
  );
}
