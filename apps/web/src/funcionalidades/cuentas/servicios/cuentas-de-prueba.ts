export const CUENTAS_EN_JSON = [
  { id: 'c-bbva', tipo: 'efectivo', nombre: 'BBVA débito', saldo: '1250000', diaDeCorte: null, diaLimite: null, icono: '🏦', archivada: false, entroEstePeriodo: null },
  { id: 'c-cartera', tipo: 'efectivo', nombre: 'Efectivo', saldo: '80000', diaDeCorte: null, diaLimite: null, icono: null, archivada: false, entroEstePeriodo: null },
  { id: 'c-azul', tipo: 'tarjeta', nombre: 'Azul', saldo: '-420000', diaDeCorte: 3, diaLimite: 23, icono: null, archivada: false, entroEstePeriodo: null },
  { id: 'c-sofi', tipo: 'persona', nombre: 'Sofi', saldo: '45000', diaDeCorte: null, diaLimite: null, icono: '👩', archivada: false, entroEstePeriodo: null },
  { id: 'c-ian', tipo: 'persona', nombre: 'Ian', saldo: '-30000', diaDeCorte: null, diaLimite: null, icono: '🧑', archivada: false, entroEstePeriodo: null },
  { id: 'c-sueldo', tipo: 'ingreso', nombre: 'Sueldo', saldo: '-1500000', diaDeCorte: null, diaLimite: null, icono: '💼', archivada: false, entroEstePeriodo: '1500000' },
  { id: 'c-free', tipo: 'ingreso', nombre: 'Freelance', saldo: '0', diaDeCorte: null, diaLimite: null, icono: null, archivada: false, entroEstePeriodo: '0' },
  { id: 'c-vieja', tipo: 'efectivo', nombre: 'Cuenta vieja', saldo: '0', diaDeCorte: null, diaLimite: null, icono: null, archivada: true, entroEstePeriodo: null },
  { id: 'c-capital', tipo: 'capital', nombre: 'Capital', saldo: '0', diaDeCorte: null, diaLimite: null, icono: null, archivada: false, entroEstePeriodo: null },
];

export const MOVIMIENTOS_EN_JSON = {
  movimientos: [
    { origen: 'transaccion', id: 't1', fecha: '2026-12-19', descripcion: 'Súper Chedraui', clase: 'gasto', monto: '-120000', deshecha: false, categoria: { id: 'k1', nombre: 'Súper', icono: '🥦', color: null } },
    { origen: 'transaccion', id: 't2', fecha: '2026-12-19', descripcion: 'Sofi te pagó', clase: 'cobro', monto: '45000', deshecha: false, categoria: null },
    { origen: 'transaccion', id: 't3', fecha: '2026-12-18', descripcion: 'Retiro del cajero', clase: 'transferencia', monto: '-200000', deshecha: false, categoria: null },
  ],
  siguiente: null,
};
