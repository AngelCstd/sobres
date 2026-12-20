import {
  type CicloDeTarjeta,
  cicloDeTarjeta,
  type CuentaDelCorte,
  cuentaDelCorte,
  CuentaNoEsTarjeta,
  type DiasDeTarjeta,
  validarDiasDeTarjeta,
} from '@presupuestos/dominio';
import type { CuentaConSaldo, Repositorios } from '../repositorios/index.js';
import { exigirCuenta } from './comunes.js';

export interface EstadoDeTarjeta extends CuentaConSaldo {
  readonly ciclo: (CicloDeTarjeta & CuentaDelCorte) | null;
}

export interface PedidoDeDiasDeTarjeta extends DiasDeTarjeta {
  readonly usuarioId: string;
  readonly cuentaId: string;
}

async function estadoDe(repos: Repositorios, usuarioId: string, hoy: string, tarjeta: CuentaConSaldo): Promise<EstadoDeTarjeta> {
  if (tarjeta.diaDeCorte === null || tarjeta.diaLimite === null) {
    return { ...tarjeta, ciclo: null };
  }
  const ciclo = cicloDeTarjeta(hoy, { diaDeCorte: tarjeta.diaDeCorte, diaLimite: tarjeta.diaLimite });
  const movimientos = await repos.cuentas.movimientos(usuarioId, tarjeta.id);
  return { ...tarjeta, ciclo: { ...ciclo, ...cuentaDelCorte(movimientos, ciclo.ultimoCorte) } };
}

export async function consultarTarjetas(repos: Repositorios, usuarioId: string): Promise<EstadoDeTarjeta[]> {
  const [cuentas, hoy] = await Promise.all([repos.cuentas.listar(usuarioId), repos.perfiles.hoy(usuarioId)]);
  return Promise.all(
    cuentas.filter((cuenta) => cuenta.tipo === 'tarjeta').map((tarjeta) => estadoDe(repos, usuarioId, hoy, tarjeta)),
  );
}

export async function cambiarDiasDeTarjeta(repos: Repositorios, pedido: PedidoDeDiasDeTarjeta): Promise<void> {
  const dias = { diaDeCorte: pedido.diaDeCorte, diaLimite: pedido.diaLimite };
  validarDiasDeTarjeta(dias);
  const tarjeta = exigirCuenta(await repos.cuentas.buscar(pedido.usuarioId, pedido.cuentaId), ['tarjeta'], () => new CuentaNoEsTarjeta());
  await repos.cuentas.cambiarDiasDeTarjeta(pedido.usuarioId, tarjeta.id, dias);
}
