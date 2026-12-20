import { type Centavos, construirAjuste, CuentaNoEncontrada } from '@presupuestos/dominio';
import type { Repositorios } from '../repositorios/index.js';
import { type Registro, registrarOperacion, sobreQueDaDinero } from './comunes.js';

export const DESCRIPCION_DEL_AJUSTE = 'Ajuste de saldo';

export interface PedidoDeAjuste {
  readonly usuarioId: string;
  readonly cuentaId: string;
  readonly saldoReal: Centavos;
  readonly sobreId: string | null;
  readonly notas: string | null;
  readonly claveIdempotencia: string | null;
}

export function ajustarSaldo(repos: Repositorios, pedido: PedidoDeAjuste): Promise<Registro> {
  return registrarOperacion(
    repos,
    { ...pedido, fecha: null, descripcion: DESCRIPCION_DEL_AJUSTE },
    'ajuste',
    async () => {
      const [cuentas, porRepartir, categoria, fuente] = await Promise.all([
        repos.cuentas.listar(pedido.usuarioId),
        repos.sobres.buscarPorRepartir(pedido.usuarioId),
        repos.cuentas.buscarDeSistema(pedido.usuarioId, 'ajuste_gasto'),
        repos.cuentas.buscarDeSistema(pedido.usuarioId, 'ajuste_ingreso'),
      ]);
      const cuenta = cuentas.find((encontrada) => encontrada.id === pedido.cuentaId);
      if (cuenta === undefined) {
        throw new CuentaNoEncontrada();
      }
      const [sobreDelFaltanteId, pagoDeTarjeta] = await Promise.all([
        pedido.sobreId === null ? Promise.resolve(porRepartir.id) : sobreQueDaDinero(repos, pedido.usuarioId, pedido.sobreId),
        cuenta.tipo === 'tarjeta' ? repos.sobres.buscarPagoDeTarjeta(pedido.usuarioId, cuenta.id) : Promise.resolve(null),
      ]);
      return construirAjuste({
        cuenta: { id: cuenta.id, tipo: cuenta.tipo, saldo: cuenta.saldo },
        saldoReal: pedido.saldoReal,
        sobreDelFaltanteId,
        porRepartirId: porRepartir.id,
        pagoDeTarjetaId: pagoDeTarjeta?.id ?? null,
        categoriaDeAjusteId: categoria.id,
        fuenteDeAjusteId: fuente.id,
      });
    },
  );
}
