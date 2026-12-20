import { centavos, formatearMonto } from '@presupuestos/dominio/dinero';
import { Enlace } from '@/compartido/ui/atomos/enlace';
import type { ResultadoDePasar } from '../servicios/pasar-demo';

type Listo = Extract<ResultadoDePasar, { readonly tipo: 'listo' }>;

function contar(cantidad: number, singular: string, plural: string): string | null {
  if (cantidad === 0) {
    return null;
  }
  return `${String(cantidad)} ${cantidad === 1 ? singular : plural}`;
}

export function PantallaDeListo({ resultado }: { readonly resultado: Listo }) {
  const partes = [
    'tu periodo',
    contar(resultado.conteo.cuentas, 'cuenta', 'cuentas'),
    contar(resultado.conteo.sobres, 'sobre', 'sobres'),
    contar(resultado.conteo.categorias, 'categoría', 'categorías'),
    contar(resultado.conteo.movimientos, 'movimiento', 'movimientos'),
  ].filter((parte) => parte !== null);
  const porRepartir = /^-?\d+$/.test(resultado.porRepartir) ? centavos(BigInt(resultado.porRepartir)) : centavos(0n);
  return (
    <main className="flex min-h-dvh flex-col px-6 pt-5 pb-8">
      <div className="flex flex-1 flex-col items-center justify-center gap-4 text-center">
        <span aria-hidden="true" className="flex h-16 w-16 items-center justify-center rounded-[20px] bg-tinta text-[28px] text-fondo">
          ✓
        </span>
        <h1 className="m-0 text-[30px] leading-tight font-bold tracking-tight">Tu cuenta está lista</h1>
        <p className="m-0 max-w-[300px] text-[15px] leading-relaxed text-tenue">
          Pasamos {partes.join(', ')}. Tienes <b className="text-tinta">{formatearMonto(porRepartir)}</b> por repartir.
        </p>
      </div>
      <Enlace href="/" variante="principal">
        Ir a mi inicio
      </Enlace>
    </main>
  );
}
