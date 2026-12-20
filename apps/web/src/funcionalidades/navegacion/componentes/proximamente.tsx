import { Enlace } from '@/compartido/ui/atomos/enlace';
import { RUTAS } from '../servicios/rutas';
import { BotonDePerfil } from './boton-de-perfil';

export function Proximamente({ titulo }: { readonly titulo: string }) {
  return (
    <main className="flex min-h-dvh flex-col gap-6 px-5 pt-5 pb-28">
      <header className="flex min-h-11 items-center justify-between gap-3">
        <h1 className="m-0 text-[28px] font-bold tracking-tight">{titulo}</h1>
        <BotonDePerfil />
      </header>
      <section className="flex flex-col items-center gap-3 rounded-tarjeta border border-borde bg-superficie px-6 py-10 text-center">
        <h2 className="m-0 text-[17px] font-bold">Próximamente</h2>
        <p className="m-0 text-sm leading-relaxed text-tenue">Esta pantalla todavía no está lista. Ya la diseñamos y es de las siguientes en llegar.</p>
        <Enlace href={RUTAS.inicio}>Volver al inicio</Enlace>
      </section>
    </main>
  );
}
