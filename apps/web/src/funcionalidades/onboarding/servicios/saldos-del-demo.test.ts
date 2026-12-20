import { centavos } from '@presupuestos/dominio/dinero';
import { describe, expect, it } from 'vitest';
import { ESTADO_INICIAL_DE_ONBOARDING, type EstadoDeOnboarding, POR_REPARTIR } from './onboarding';
import { disponibleDelSobre, faltaPorRepartir, loQueTeDebe, porRepartir } from './saldos-del-demo';

const estado: EstadoDeOnboarding = {
  ...ESTADO_INICIAL_DE_ONBOARDING,
  cuentas: [
    { id: 'debito', tipo: 'efectivo', nombre: 'BBVA débito', saldo: centavos(1_000_000n) },
    { id: 'cartera', tipo: 'efectivo', nombre: 'Cartera', saldo: centavos(50_000n) },
    { id: 'azul', tipo: 'tarjeta', nombre: 'BBVA Azul', diaDeCorte: 3, diaLimite: 23, deuda: centavos(420_000n) },
    { id: 'ian', tipo: 'persona', nombre: 'Ian', meDebe: centavos(50_000n) },
  ],
  sobres: [{ id: 'salidas', nombre: 'Salidas', tipo: 'gasto', meta: centavos(300_000n), asignado: centavos(300_000n) }],
  pagos: [
    {
      id: 'cena',
      cuentaId: 'azul',
      descripcion: 'Cena',
      fecha: '2026-12-14',
      partes: [
        { tipo: 'gasto', monto: centavos(35_000n), sobreId: 'salidas', categoriaId: null, nota: '' },
        { tipo: 'prestamo', monto: centavos(25_000n), sobreId: POR_REPARTIR, personaId: 'ian', nota: '' },
      ],
    },
  ],
};

describe('saldos del demo', () => {
  it('Por repartir suma el efectivo y resta lo asignado a sobres y lo que salió directo de Por repartir', () => {
    expect(porRepartir(estado)).toBe(centavos(1_050_000n - 300_000n - 25_000n));
  });

  it('la deuda de la tarjeta no cuenta como dinero por repartir', () => {
    const sinTarjeta = { ...estado, cuentas: estado.cuentas.filter((cuenta) => cuenta.tipo !== 'tarjeta') };

    expect(porRepartir(sinTarjeta)).toBe(porRepartir(estado));
  });

  it('lo disponible de un sobre es lo asignado menos lo que ha salido de él', () => {
    expect(disponibleDelSobre(estado, 'salidas')).toBe(centavos(265_000n));
  });

  it('lo disponible de Por repartir es el mismo Por repartir', () => {
    expect(disponibleDelSobre(estado, POR_REPARTIR)).toBe(porRepartir(estado));
  });

  it('un sobre que no existe tiene cero disponible', () => {
    expect(disponibleDelSobre(estado, 'no-existe')).toBe(centavos(0n));
  });

  it('lo que te debe una persona suma su deuda inicial y lo que le prestaste', () => {
    expect(loQueTeDebe(estado, 'ian')).toBe(centavos(75_000n));
  });

  it('lo que falta por repartir de un pago es el total menos sus partes', () => {
    const partes = estado.pagos[0]?.partes ?? [];

    expect(faltaPorRepartir(centavos(120_000n), partes)).toBe(centavos(60_000n));
    expect(faltaPorRepartir(centavos(60_000n), partes)).toBe(centavos(0n));
  });
});
