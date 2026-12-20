export const PAGINA_EN_JSON = {
  movimientos: [
    {
      origen: 'transaccion',
      id: 't-super',
      fecha: '2026-12-19',
      descripcion: 'Súper Chedraui',
      notas: null,
      clase: 'pago_dividido',
      monto: '-180000',
      cuenta: { id: 'c-bbva', nombre: 'BBVA débito', tipo: 'efectivo' },
      categoria: {
        id: 'g-despensa',
        nombre: 'Despensa',
        color: 'durazno',
        icono: '🥦',
      },
      sobres: [
        { id: 's-super', nombre: 'Súper' },
        { id: 's-libres', nombre: 'Gastos libres' },
        { id: 's-comida', nombre: 'Comida' },
      ],
      deshecha: false,
      corrigeId: null,
      corregidaPorId: null,
    },
    {
      origen: 'transaccion',
      id: 't-retiro',
      fecha: '2026-12-18',
      descripcion: 'Retiro del cajero',
      notas: null,
      clase: 'transferencia',
      monto: '-200000',
      cuenta: { id: 'c-bbva', nombre: 'BBVA débito', tipo: 'efectivo' },
      categoria: null,
      sobres: [],
      deshecha: false,
      corrigeId: null,
      corregidaPorId: null,
    },
    {
      origen: 'sobres',
      id: 'g-1',
      fecha: '2026-12-18',
      clase: 'mover',
      monto: '30000',
      desde: { id: 's-libres', nombre: 'Salidas' },
      hacia: { id: 's-super', nombre: 'Súper' },
    },
    {
      origen: 'transaccion',
      id: 't-sueldo',
      fecha: '2026-12-15',
      descripcion: 'Sueldo',
      notas: null,
      clase: 'ingreso',
      monto: '1500000',
      cuenta: { id: 'c-bbva', nombre: 'BBVA débito', tipo: 'efectivo' },
      categoria: null,
      sobres: [],
      deshecha: true,
      corrigeId: null,
      corregidaPorId: null,
    },
  ],
  siguiente: 'cursor-2',
};

const linea = (cuentaId: string, nombre: string, tipo: string, monto: string, extra: Record<string, unknown> = {}) => ({
  cuentaId,
  nombre,
  tipo,
  esSistema: tipo === 'gasto',
  color: null,
  icono: null,
  monto,
  notas: null,
  ...extra,
});

export const TACOS_EN_JSON = {
  origen: 'transaccion',
  id: 't-tacos',
  fecha: '2026-12-15',
  descripcion: 'Tacos con Ian',
  notas: 'Cumpleaños de Ian, yo invité las aguas.',
  clase: 'pago_dividido',
  periodoId: 'p-dic',
  deshecha: false,
  revierteId: null,
  relacionadaId: null,
  corrigeId: null,
  corregidaPorId: null,
  cuentas: [
    linea('c-bbva', 'BBVA débito', 'efectivo', '-35000'),
    linea('p-ian', 'Ian', 'persona', '17500'),
    linea('g-tacos', 'Tacos', 'gasto', '17500', {
      color: 'durazno',
      icono: '🌮',
    }),
  ],
  sobres: [
    { sobreId: 's-comida', nombre: 'Comida', tipo: 'gasto', monto: '-17500' },
    {
      sobreId: 's-libres',
      nombre: 'Gastos libres',
      tipo: 'gasto',
      monto: '-17500',
    },
  ],
};

export const SUPER_EN_JSON = {
  ...TACOS_EN_JSON,
  id: 't-super',
  descripcion: 'Súper Chedraui',
  notas: null,
  cuentas: [
    linea('c-bbva', 'BBVA débito', 'efectivo', '-180000'),
    linea('g-antojos', 'Antojos', 'gasto', '35000', { icono: '🍫' }),
    linea('g-despensa', 'Despensa', 'gasto', '120000', { icono: '🥦' }),
    linea('g-comida', 'Comida preparada', 'gasto', '25000', { icono: '🍜' }),
  ],
  sobres: [
    { sobreId: 's-super', nombre: 'Súper', tipo: 'gasto', monto: '-120000' },
    { sobreId: 's-comida', nombre: 'Comida', tipo: 'gasto', monto: '-25000' },
    {
      sobreId: 's-libres',
      nombre: 'Gastos libres',
      tipo: 'gasto',
      monto: '-35000',
    },
  ],
};

export const RETIRO_EN_JSON = {
  ...TACOS_EN_JSON,
  id: 't-retiro',
  descripcion: 'Retiro del cajero',
  notas: null,
  clase: 'transferencia',
  cuentas: [linea('c-bbva', 'BBVA débito', 'efectivo', '-200000'), linea('c-efectivo', 'Efectivo', 'efectivo', '200000')],
  sobres: [],
};

export const SUELDO_EN_JSON = {
  ...TACOS_EN_JSON,
  id: 't-sueldo',
  descripcion: 'Sueldo',
  notas: 'Quincena',
  clase: 'ingreso',
  cuentas: [linea('f-sueldo', 'Sueldo', 'ingreso', '-1500000'), linea('c-bbva', 'BBVA débito', 'efectivo', '1500000')],
  sobres: [
    {
      sobreId: 's-repartir',
      nombre: 'Por repartir',
      tipo: 'por_repartir',
      monto: '1500000',
    },
  ],
};

export const GRUPO_EN_JSON = {
  origen: 'sobres',
  id: 'g-1',
  fecha: '2026-12-18',
  clase: 'mover',
  periodoId: 'p-dic',
  sobres: [
    { sobreId: 's-libres', nombre: 'Salidas', tipo: 'gasto', monto: '-30000' },
    { sobreId: 's-super', nombre: 'Súper', tipo: 'gasto', monto: '30000' },
  ],
};
