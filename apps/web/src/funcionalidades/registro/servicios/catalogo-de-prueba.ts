import type { PedidoALaApi, RespuestaDeApi } from '@/compartido/api/contrato';

export const PERIODO_DE_PRUEBA = {
  id: 'p1',
  nombre: 'Diciembre 2026',
  inicia: '2026-12-01',
  termina: '2026-12-31',
  hoy: '2026-12-16',
  estado: 'en_curso',
} as const;

export const CUENTAS_DE_PRUEBA = [
  { id: 'c-bbva', tipo: 'efectivo', nombre: 'BBVA débito', saldo: '820000' },
  { id: 'c-azul', tipo: 'tarjeta', nombre: 'Azul', saldo: '-150000' },
  { id: 'c-ian', tipo: 'persona', nombre: 'Ian', saldo: '45000' },
  { id: 'c-sueldo', tipo: 'ingreso', nombre: 'Sueldo', saldo: '0' },
  { id: 'c-cat', tipo: 'categoria', nombre: 'Súper', saldo: '0' },
];

export const SOBRES_DE_PRUEBA = [
  { sobre: { id: 's-pr', tipo: 'por_repartir', nombre: 'Por repartir' }, estado: { tipo: 'por_repartir', saldo: '120000' } },
  { sobre: { id: 's-desp', tipo: 'gasto', nombre: 'Despensa' }, estado: { tipo: 'gasto', disponible: '300000' } },
  { sobre: { id: 's-viaje', tipo: 'ahorro', nombre: 'Viaje' }, estado: { tipo: 'ahorro', acumulado: '500000' } },
  { sobre: { id: 's-pago', tipo: 'pago_tarjeta', nombre: 'Pago Azul' }, estado: { tipo: 'pago_tarjeta', saldo: '150000' } },
];

export const CATEGORIAS_DE_PRUEBA = [
  { id: 'k-super', nombre: 'Súper', sinCategoria: false, color: 'salvia', icono: '🛒', gastado: '0' },
  { id: 'k-sin', nombre: 'Sin categoría', sinCategoria: true, color: null, icono: null, gastado: '0' },
  { id: 'k-ajuste', nombre: 'Ajuste', sinCategoria: false, sistema: true, color: null, icono: null, gastado: '0' },
];

export function apiDePrueba(cambios: Partial<Record<string, RespuestaDeApi>> = {}) {
  const pedidos: PedidoALaApi[] = [];
  const respuestas: Record<string, RespuestaDeApi> = {
    '/resumen': { ok: true, datos: { periodo: PERIODO_DE_PRUEBA } },
    '/cuentas': { ok: true, datos: CUENTAS_DE_PRUEBA },
    '/sobres?periodoId=p1': { ok: true, datos: SOBRES_DE_PRUEBA },
    '/categorias?periodoId=p1': { ok: true, datos: CATEGORIAS_DE_PRUEBA },
    ...cambios,
  };
  return {
    pedidos,
    enviar: (pedido: PedidoALaApi): Promise<RespuestaDeApi> => {
      pedidos.push(pedido);
      return Promise.resolve(respuestas[pedido.ruta] ?? { ok: false, codigo: null, mensaje: null });
    },
  };
}
