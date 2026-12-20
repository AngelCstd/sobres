import { montoCorto } from '@/compartido/formato/montos';
import type { OpcionEnHoja } from '@/compartido/ui/moleculas/selector-en-hoja';
import type { SobreLeido } from '../esquemas/sobres';
import { ICONO_DE_SOBRE } from './pantalla-de-sobres';

export type OpcionDeSobre = OpcionEnHoja & { readonly libre: SobreLeido['estado']['disponible'] };

export const NOMBRE_DE_POR_REPARTIR = 'Por repartir';

function notaDe(descripcion: string | null): { readonly nota?: string } {
  return descripcion === null ? {} : { nota: descripcion };
}

export function opcionesParaMover(sobres: readonly SobreLeido[]): OpcionDeSobre[] {
  return sobres.flatMap(({ sobre, estado }): OpcionDeSobre[] => {
    if (sobre.tipo === 'por_repartir') {
      return [{ valor: sobre.id, titulo: NOMBRE_DE_POR_REPARTIR, icono: '💵', detalle: `Tienes ${montoCorto(estado.saldo)}`, libre: estado.saldo }];
    }
    if (sobre.tipo === 'gasto') {
      return [{ valor: sobre.id, titulo: sobre.nombre, icono: sobre.icono ?? ICONO_DE_SOBRE, detalle: `Libres ${montoCorto(estado.disponible)}`, ...notaDe(sobre.descripcion), libre: estado.disponible }];
    }
    if (sobre.tipo === 'ahorro') {
      return [{ valor: sobre.id, titulo: sobre.nombre, icono: sobre.icono ?? ICONO_DE_SOBRE, detalle: `Ahorrado ${montoCorto(estado.acumulado)}`, ...notaDe(sobre.descripcion), libre: estado.acumulado }];
    }
    return [];
  });
}

export function errorDelOrigen(origen: OpcionDeSobre | undefined, monto: SobreLeido['estado']['disponible'] | null): string | undefined {
  if (origen === undefined || monto === null || monto <= origen.libre) {
    return undefined;
  }
  return `${origen.titulo} solo tiene ${montoCorto(origen.libre)} libres.`;
}
