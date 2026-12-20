import { AreaTocable } from '@/compartido/ui/atomos/area-tocable';
import { formatearMonto, type Centavos } from '@presupuestos/dominio/dinero';
import type { ParteBorrador } from '../servicios/borrador-de-pago';

type PropiedadesDeTarjeta = {
  readonly parte: ParteBorrador;
  readonly monto: Centavos;
  readonly esTodo: boolean;
  readonly quien: string;
  readonly detalle: string;
  readonly alEditar: () => void;
};

export function TarjetaDeParte({ parte, monto, esTodo, quien, detalle, alEditar }: PropiedadesDeTarjeta) {
  return (
    <AreaTocable
      onClick={alEditar}
      aria-label={`Editar parte: ${quien}, ${esTodo ? 'todo' : formatearMonto(monto)}`}
      className="flex flex-col gap-1.5 rounded-[20px] border border-borde bg-superficie px-4 py-3.5"
    >
      <span className="flex w-full items-center justify-between">
        <span className="text-[15px] font-semibold">{quien}</span>
        <span className="text-lg font-bold">{esTodo ? 'Todo' : formatearMonto(monto)}</span>
      </span>
      <span className="text-[13px] text-marcador">{detalle}</span>
      {parte.nota !== '' && <span className="border-l-2 border-borde pl-2 text-[13px] text-tenue">{parte.nota}</span>}
    </AreaTocable>
  );
}
