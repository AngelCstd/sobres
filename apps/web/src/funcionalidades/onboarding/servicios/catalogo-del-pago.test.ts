import { centavos } from '@presupuestos/dominio/dinero';
import { describe, expect, it } from 'vitest';
import { catalogoDelPago, idDeLaPersona } from './catalogo-del-pago';
import { ESTADO_INICIAL_DE_ONBOARDING, type EstadoDeOnboarding, POR_REPARTIR } from './onboarding';

const estado: EstadoDeOnboarding = {
  ...ESTADO_INICIAL_DE_ONBOARDING,
  cuentas: [
    { id: 'c1', tipo: 'efectivo', nombre: 'BBVA débito', saldo: centavos(1_000_000n) },
    { id: 'c2', tipo: 'tarjeta', nombre: 'BBVA Azul', diaDeCorte: 3, diaLimite: 23, deuda: centavos(0n) },
    { id: 'p1', tipo: 'persona', nombre: 'Ian', meDebe: centavos(50_000n) },
    { id: 'i1', tipo: 'ingreso', nombre: 'Sueldo' },
  ],
  sobres: [{ id: 's1', nombre: 'Súper', tipo: 'gasto', meta: centavos(300_000n), asignado: centavos(300_000n) }],
};

describe('catalogoDelPago', () => {
  it('solo se paga con efectivo, débito o tarjeta', () => {
    expect(catalogoDelPago(estado).cuentas.map((cuenta) => cuenta.titulo)).toEqual(['BBVA débito', 'BBVA Azul']);
  });

  it('cada sobre dice cuánto le queda', () => {
    expect(catalogoDelPago(estado).sobresParaGastar).toEqual([{ valor: 's1', titulo: 'Súper', detalle: 'Quedan $3,000.00' }]);
  });

  it('para prestar también se puede sacar de Por repartir', () => {
    expect(catalogoDelPago(estado).sobresParaPrestar[0]).toEqual({ valor: POR_REPARTIR, titulo: 'Por repartir', detalle: 'Hay $7,000.00' });
  });

  it('cada persona dice cómo están hoy', () => {
    expect(catalogoDelPago(estado).personas).toEqual([{ valor: 'p1', titulo: 'Ian', detalle: 'Ya te debe $500.00' }]);
  });
});

describe('idDeLaPersona', () => {
  it('encuentra a la persona recién agregada por su nombre', () => {
    expect(idDeLaPersona([{ valor: 'p9', titulo: 'Ian', detalle: '' }], 'Ian')).toBe('p9');
  });

  it('sin nombre pendiente o si aún no llega al catálogo, no elige a nadie', () => {
    expect(idDeLaPersona([{ valor: 'p9', titulo: 'Ian', detalle: '' }], null)).toBe('');
    expect(idDeLaPersona([], 'Ian')).toBe('');
  });
});
