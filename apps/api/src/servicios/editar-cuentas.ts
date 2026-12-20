import { type ColorDeCategoria, CuentaDeSistema, CuentaNoEncontrada, CuentaNoSeOculta } from '@presupuestos/dominio';
import type { CuentaEditable, Repositorios, TipoCuenta } from '../repositorios/index.js';

export const TIPOS_DE_CUENTA_EDITABLES = ['efectivo', 'tarjeta', 'persona', 'ingreso'] as const;
export const TIPOS_DE_CATEGORIA_EDITABLES = ['gasto'] as const;
export const TIPOS_DE_CUENTA_OCULTABLES: readonly TipoCuenta[] = ['efectivo', 'tarjeta'];

export interface PedidoDeEdicionDeCuenta {
  readonly usuarioId: string;
  readonly cuentaId: string;
  readonly tiposPermitidos: readonly TipoCuenta[];
  readonly nombre?: string;
  readonly icono?: string | null;
  readonly color?: ColorDeCategoria | null;
  readonly oculta?: boolean;
  readonly archivada?: boolean;
}

async function cuentaPropiaEditable(
  repos: Repositorios,
  usuarioId: string,
  cuentaId: string,
  tiposPermitidos: readonly TipoCuenta[],
): Promise<CuentaEditable> {
  const cuenta = await repos.cuentas.buscarAunqueArchivada(usuarioId, cuentaId);
  if (cuenta === null || !tiposPermitidos.includes(cuenta.tipo)) {
    throw new CuentaNoEncontrada();
  }
  if (cuenta.esSistema) {
    throw new CuentaDeSistema();
  }
  return cuenta;
}

export async function editarCuenta(repos: Repositorios, pedido: PedidoDeEdicionDeCuenta): Promise<void> {
  const cuenta = await cuentaPropiaEditable(repos, pedido.usuarioId, pedido.cuentaId, pedido.tiposPermitidos);
  if (pedido.oculta === true && !TIPOS_DE_CUENTA_OCULTABLES.includes(cuenta.tipo)) {
    throw new CuentaNoSeOculta();
  }
  await repos.cuentas.editar(pedido.usuarioId, pedido.cuentaId, {
    ...(pedido.nombre === undefined ? {} : { nombre: pedido.nombre }),
    ...(pedido.icono === undefined ? {} : { icono: pedido.icono }),
    ...(pedido.color === undefined ? {} : { color: pedido.color }),
    ...(pedido.oculta === undefined ? {} : { oculta: pedido.oculta }),
    ...(pedido.archivada === undefined ? {} : { archivada: pedido.archivada }),
  });
}

export async function eliminarCuenta(
  repos: Repositorios,
  usuarioId: string,
  cuentaId: string,
  tiposPermitidos: readonly TipoCuenta[],
): Promise<void> {
  await cuentaPropiaEditable(repos, usuarioId, cuentaId, tiposPermitidos);
  await repos.cuentas.eliminar(usuarioId, cuentaId);
}
