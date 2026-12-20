export const NOMBRE_DE_LA_CLASE: Readonly<Record<string, string>> = {
  gasto: 'Gasto',
  pago_dividido: 'Gasto',
  devolucion: 'Devolución',
  ingreso: 'Ingreso',
  prestamo: 'Préstamo',
  cobro: 'Cobro',
  deuda: 'Te prestaron',
  pago_deuda: 'Le pagaste',
  transferencia: 'Entre cuentas',
  pago_tarjeta: 'Pago de tarjeta',
  ajuste: 'Ajuste de saldo',
  saldo_inicial: 'Saldo inicial',
  reversa: 'Deshecho',
};

export const ICONO_DE_LA_CLASE: Readonly<Record<string, string>> = {
  ingreso: '💼',
  prestamo: '🤝',
  cobro: '🤝',
  deuda: '🤝',
  pago_deuda: '🤝',
  transferencia: '💵',
  pago_tarjeta: '💳',
  ajuste: '⚖️',
  saldo_inicial: '🏁',
  devolucion: '↩️',
};

export function nombreDeLaClase(clase: string): string {
  return NOMBRE_DE_LA_CLASE[clase] ?? 'Movimiento';
}

export function iconoDeLaClase(clase: string): string {
  return ICONO_DE_LA_CLASE[clase] ?? '🧾';
}

export const FILTROS = [
  { valor: null, texto: 'Todo' },
  { valor: 'gasto', texto: 'Gastos' },
  { valor: 'ingreso', texto: 'Ingresos' },
  { valor: 'prestamo', texto: 'Préstamos' },
  { valor: 'entre_cuentas', texto: 'Entre cuentas' },
  { valor: 'sobres', texto: 'Sobres' },
] as const;
