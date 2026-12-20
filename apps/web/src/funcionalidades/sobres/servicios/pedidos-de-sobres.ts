import type { Centavos } from '@presupuestos/dominio/dinero';
import type { PedidoALaApi } from '@/compartido/api/contrato';

export function pedidoDeAsignacion(sobreId: string, monto: Centavos, clave: string): PedidoALaApi {
  return { metodo: 'POST', ruta: '/asignaciones', cuerpo: { sobreId, montoCentavos: String(monto), fecha: null }, clave };
}

export function pedidoDeMovimiento(origenId: string, destinoId: string, monto: Centavos, clave: string): PedidoALaApi {
  return {
    metodo: 'POST',
    ruta: '/movimientos-entre-sobres',
    cuerpo: { sobreOrigenId: origenId, sobreDestinoId: destinoId, montoCentavos: String(monto), fecha: null },
    clave,
  };
}
