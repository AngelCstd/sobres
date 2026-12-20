import { Enlace } from '@/compartido/ui/atomos/enlace';
import { IconoAtras } from '@/compartido/ui/atomos/iconos';
import { BotonDePerfil } from '@/funcionalidades/navegacion/componentes/boton-de-perfil';

export function Encabezado({ titulo, volverA, etiqueta }: { readonly titulo: string; readonly volverA: string; readonly etiqueta: string }) {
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

export function MarcoDelPeriodo({ titulo, volverA, etiqueta, children }: { readonly titulo: string; readonly volverA: string; readonly etiqueta: string; readonly children: React.ReactNode }) {
  return (
    <main className="flex min-h-dvh flex-col gap-5 px-5 pt-5 pb-28">
      <Encabezado titulo={titulo} volverA={volverA} etiqueta={etiqueta} />
      {children}
    </main>
  );
}

export function Cifras({ cifras }: { readonly cifras: readonly { readonly etiqueta: string; readonly valor: string }[] }) {
  return (
    <dl className="m-0 grid grid-cols-2 gap-2.5">
      {cifras.map((cifra) => (
        <div key={cifra.etiqueta} className="flex flex-col gap-1 rounded-tarjeta border border-borde bg-superficie p-4">
          <dt className="text-[13px] text-tenue">{cifra.etiqueta}</dt>
          <dd className="m-0 text-[22px] font-bold tracking-tight">{cifra.valor}</dd>
        </div>
      ))}
    </dl>
  );
}

export function FilaDeSobre({ fila }: { readonly fila: { readonly icono: string; readonly nombre: string; readonly detalle: string; readonly monto: string } }) {
  return (
    <li className="flex items-center gap-3 border-b border-borde px-4 py-3 last:border-b-0">
      <span aria-hidden="true" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-pastilla bg-fondo text-lg">
        {fila.icono}
      </span>
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="truncate text-[15px] font-semibold">{fila.nombre}</span>
        {fila.detalle === '' ? null : <span className="truncate text-[13px] text-tenue">{fila.detalle}</span>}
      </span>
      <span className="text-[15px] font-semibold whitespace-nowrap">{fila.monto}</span>
    </li>
  );
}
