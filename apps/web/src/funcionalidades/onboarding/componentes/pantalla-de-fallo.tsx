import { Alerta } from '@/compartido/ui/atomos/alerta';
import { Boton } from '@/compartido/ui/atomos/boton';
import type { ResultadoDePasar } from '../servicios/pasar-demo';

type Fallo = Extract<ResultadoDePasar, { readonly tipo: 'fallo' }>;

type PropiedadesDePantalla = {
  readonly resultado: Fallo;
  readonly pasando: boolean;
  readonly alReintentar: () => void;
  readonly alSeguirSinMovimientos: () => void;
};

export function PantallaDeFallo({ resultado, pasando, alReintentar, alSeguirSinMovimientos }: PropiedadesDePantalla) {
  const yaPasaron = Object.keys(resultado.hechos).filter((clave) => clave !== 'inicio').length;
  return (
    <main className="flex min-h-dvh flex-col gap-4 px-6 pt-5 pb-8">
      <div className="flex flex-1 flex-col justify-center gap-4">
        <h1 className="m-0 text-[30px] leading-tight font-bold tracking-tight">{yaPasaron > 0 ? 'Casi listo' : 'No se pudo pasar'}</h1>
        <p className="m-0 text-[15px] leading-relaxed text-tenue">
          {yaPasaron > 0 ? 'Pasamos una parte, pero algo falló.' : 'Algo falló antes de empezar.'} No se perdió nada de tu práctica: puedes
          intentarlo otra vez.
        </p>
        <div className="rounded-[20px] border border-borde bg-superficie px-4 py-3">
          <span className="block text-[15px] font-medium">{resultado.pendiente}</span>
          <span className="text-xs text-marcador">No se pudo pasar</span>
        </div>
        <Alerta>{resultado.mensaje}</Alerta>
      </div>
      <Boton onClick={alReintentar} disabled={pasando}>
        {pasando ? 'Pasando…' : 'Intentar otra vez'}
      </Boton>
      <Boton variante="fantasma" tamano="mediano" onClick={alSeguirSinMovimientos} disabled={pasando}>
        Seguir sin los movimientos de práctica
      </Boton>
    </main>
  );
}
