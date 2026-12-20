import { IndicadorDeCarga } from '@/compartido/ui/atomos/indicador-de-carga';

export function PantallaDePasando() {
  return (
    <main aria-busy="true" className="flex min-h-dvh flex-col items-center justify-center gap-5 px-6 text-center">
      <IndicadorDeCarga etiqueta="Pasando todo a tu cuenta" />
      <h1 className="m-0 text-[26px] leading-tight font-bold tracking-tight">Pasando todo a tu cuenta…</h1>
      <p className="m-0 max-w-[280px] text-[15px] leading-relaxed text-tenue">
        Estamos guardando tu periodo, tus cuentas y tus sobres. Tarda unos segundos; no cierres la app.
      </p>
    </main>
  );
}
