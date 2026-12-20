import {
  type Centavos,
  CuentaNoEsEfectivo,
  CuentaNoEsPersona,
} from '@presupuestos/dominio';
import type { ClaseTransaccion, Repositorios } from '../repositorios/index.js';
import {
  exigirCuenta,
  type PartesDeLaOperacion,
  type PedidoDeDinero,
  type Registro,
  registrarOperacion,
} from './comunes.js';

export interface PedidoConPersona extends PedidoDeDinero {
  readonly cuentaEfectivoId: string;
  readonly cuentaPersonaId: string;
  readonly monto: Centavos;
}

export interface CuentasConPersona {
  readonly efectivoId: string;
  readonly personaId: string;
}

export function registrarConPersona(
  repos: Repositorios,
  pedido: PedidoConPersona,
  clase: ClaseTransaccion,
  armar: (cuentas: CuentasConPersona) => Promise<PartesDeLaOperacion>,
): Promise<Registro> {
  return registrarOperacion(repos, pedido, clase, async () => {
    const [efectivo, persona] = await Promise.all([
      repos.cuentas
        .buscar(pedido.usuarioId, pedido.cuentaEfectivoId)
        .then((cuenta) => exigirCuenta(cuenta, ['efectivo'], () => new CuentaNoEsEfectivo())),
      repos.cuentas
        .buscar(pedido.usuarioId, pedido.cuentaPersonaId)
        .then((cuenta) => exigirCuenta(cuenta, ['persona'], () => new CuentaNoEsPersona())),
    ]);
    return armar({ efectivoId: efectivo.id, personaId: persona.id });
  });
}
