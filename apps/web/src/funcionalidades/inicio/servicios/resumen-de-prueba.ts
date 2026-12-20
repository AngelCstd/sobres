export function resumenEnJson(cambios: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    periodo: {
      id: 'p1',
      nombre: 'Diciembre 2026',
      inicia: '2026-12-01',
      termina: '2026-12-31',
      hoy: '2026-12-19',
      diasQueQuedan: 12,
      estado: 'en_curso',
    },
    dinero: { efectivoYDebito: '1330000', deudaDeTarjetas: '420000', tienes: '910000' },
    porRepartir: '0',
    avisos: [],
    ultimosMovimientos: [
      {
        transaccionId: 't1',
        fecha: '2026-12-19',
        descripcion: 'Súper Chedraui',
        clase: 'gasto',
        monto: '-120000',
        cuenta: { id: 'c1', nombre: 'BBVA débito', tipo: 'efectivo' },
        categoria: { id: 'k1', nombre: 'Despensa', color: 'salvia', icono: '🥦' },
      },
      {
        transaccionId: 't2',
        fecha: '2026-12-15',
        descripcion: 'Sueldo',
        clase: 'ingreso',
        monto: '1500000',
        cuenta: { id: 'c1', nombre: 'BBVA débito', tipo: 'efectivo' },
        categoria: null,
      },
    ],
    ...cambios,
  };
}

export const AVISOS_DE_PRUEBA = [
  { tipo: 'sobre_en_negativo', sobreId: 's1', nombre: 'Súper', disponible: '-41000' },
  { tipo: 'pago_de_tarjeta', cuentaId: 'c2', nombre: 'Azul', fechaLimite: '2026-12-23', diasQueQuedan: 4, debes: '420000', apartado: '380000' },
  { tipo: 'sobre_por_acabarse', sobreId: 's2', nombre: 'Salidas', disponible: '8000', asignado: '150000' },
  { tipo: 'te_deben', cuentaId: 'c3', nombre: 'Sofi', monto: '45000' },
];
