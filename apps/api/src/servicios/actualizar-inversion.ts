import {
  type Centavos,
  cambioDeInversion,
  construirGananciaDeInversion,
  construirPerdidaDeInversion,
  CuentaNoEncontrada,
} from '@presupuestos/dominio';
import type { Repositorios } from '../repositorios/index.js';
import { type Registro, registrarOperacion, sobreQueDaDinero } from './comunes.js';

export const CATEGORIA_DE_PERDIDA = 'Pérdida de inversión';

export function fuenteDeRendimientos(nombreDeLaCuenta: string): string {
  return `Rendimientos ${nombreDeLaCuenta}`;
}

export interface PedidoDeActualizacionDeInversion {
  readonly usuarioId: string;
  readonly cuentaId: string;
  readonly saldoReal: Centavos;
  readonly sobreId: string;
  readonly notas: string | null;
  readonly claveIdempotencia: string | null;
}

export async function actualizarInversion(repos: Repositorios, pedido: PedidoDeActualizacionDeInversion): Promise<Registro> {
  const cuenta = (await repos.cuentas.listar(pedido.usuarioId)).find((encontrada) => encontrada.id === pedido.cuentaId);
  if (cuenta === undefined) {
    throw new CuentaNoEncontrada();
  }
  const cambio = cambioDeInversion(cuenta, pedido.saldoReal);
  const esGanancia = cambio.tipo === 'ganancia';
  return registrarOperacion(
    repos,
    {
      ...pedido,
      fecha: null,
      descripcion: esGanancia ? fuenteDeRendimientos(cuenta.nombre) : `Pérdida en ${cuenta.nombre}`,
    },
    esGanancia ? 'ingreso' : 'gasto',
    async () => {
      const sobreId = await sobreQueDaDinero(repos, pedido.usuarioId, pedido.sobreId);
      if (esGanancia) {
        const fuente = await repos.cuentas.buscarOCrearPorNombre(pedido.usuarioId, 'ingreso', fuenteDeRendimientos(cuenta.nombre));
        return construirGananciaDeInversion({ cuentaId: cuenta.id, fuenteId: fuente.id, sobreId, monto: cambio.monto });
      }
      const categoria = await repos.cuentas.buscarOCrearPorNombre(pedido.usuarioId, 'gasto', CATEGORIA_DE_PERDIDA);
      return construirPerdidaDeInversion({ cuentaId: cuenta.id, categoriaId: categoria.id, sobreId, monto: cambio.monto });
    },
  );
}
