export const SOBRES_EN_JSON = [
  { sobre: { id: 's-pr', tipo: 'por_repartir', nombre: 'Por repartir', montoObjetivo: '0', cuentaTarjetaId: null }, estado: { tipo: 'por_repartir', saldo: '185000' } },
  {
    sobre: { id: 's-super', tipo: 'gasto', nombre: 'Súper', montoObjetivo: '300000', cuentaTarjetaId: null, icono: '🥦', color: 'salvia' },
    estado: { tipo: 'gasto', asignado: '300000', gastado: '288000', falta: '0', disponible: '12000' },
  },
  {
    sobre: { id: 's-comida', tipo: 'gasto', nombre: 'Comida', montoObjetivo: '300000', cuentaTarjetaId: null, icono: '🍜' },
    estado: { tipo: 'gasto', asignado: '150000', gastado: '50000', falta: '150000', disponible: '100000' },
  },
  {
    sobre: { id: 's-internet', tipo: 'gasto', nombre: 'Internet', montoObjetivo: '60000', cuentaTarjetaId: null },
    estado: { tipo: 'gasto', asignado: '0', gastado: '0', falta: '60000', disponible: '0' },
  },
  {
    sobre: { id: 's-vet', tipo: 'ahorro', nombre: 'Veterinario', montoObjetivo: '50000', cuentaTarjetaId: null, icono: '🐱' },
    estado: { tipo: 'ahorro', aportadoEstePeriodo: '50000', falta: '0', acumulado: '350000' },
  },
  {
    sobre: { id: 's-vacas', tipo: 'ahorro', nombre: 'Vacaciones', montoObjetivo: '100000', cuentaTarjetaId: null, icono: '🏖️' },
    estado: { tipo: 'ahorro', aportadoEstePeriodo: '40000', falta: '60000', acumulado: '640000' },
  },
  { sobre: { id: 's-azul', tipo: 'pago_tarjeta', nombre: 'Pago de Azul', montoObjetivo: '0', cuentaTarjetaId: 'c-azul' }, estado: { tipo: 'pago_tarjeta', saldo: '380000' } },
];

export const TARJETAS_EN_JSON = [
  { id: 'c-azul', tipo: 'tarjeta', nombre: 'Azul', saldo: '-420000' },
  { id: 'c-bbva', tipo: 'efectivo', nombre: 'BBVA débito', saldo: '1330000' },
];

export const MOVIMIENTOS_EN_JSON = [
  { fecha: '2026-12-15', clase: 'asignacion', monto: '150000', transaccionId: null, descripcion: null },
  { fecha: '2026-12-19', clase: 'gasto', monto: '-35000', transaccionId: 't1', descripcion: 'Tacos con Ian' },
  { fecha: '2026-12-15', clase: 'gasto', monto: '-15000', transaccionId: 't2', descripcion: 'Comida corrida' },
];
