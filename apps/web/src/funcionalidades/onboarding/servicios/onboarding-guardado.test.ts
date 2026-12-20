import { centavos } from '@presupuestos/dominio/dinero';
import { describe, expect, it } from 'vitest';
import { ESTADO_INICIAL_DE_ONBOARDING, type EstadoDeOnboarding } from './onboarding';
import { claveDelOnboarding, estaVacio, guardarComoTexto, leerGuardado, seRetomaAMitad } from './onboarding-guardado';

const estado: EstadoDeOnboarding = {
  paso: 'gasto',
  periodo: { nombre: 'Diciembre 2026', inicia: '2026-12-01', termina: '2026-12-31' },
  cuentas: [
    { id: 'c1', tipo: 'efectivo', nombre: 'BBVA débito', saldo: centavos(9_007_199_254_740_993n) },
    { id: 'c2', tipo: 'tarjeta', nombre: 'Azul', diaDeCorte: 3, diaLimite: 23, deuda: centavos(420_000n) },
    { id: 'p1', tipo: 'persona', nombre: 'Sofi', meDebe: centavos(0n) },
  ],
  sobres: [{ id: 's1', nombre: 'Súper', tipo: 'gasto', meta: centavos(300_000n), asignado: centavos(300_000n) }],
  categorias: [{ id: 'k1', nombre: 'Despensa', tono: 'salvia', icono: '🥦' }],
  pagos: [
    {
      id: 'g1',
      cuentaId: 'c1',
      descripcion: 'Súper con Sofi',
      fecha: '2026-12-14',
      partes: [
        { tipo: 'gasto', monto: centavos(75_000n), sobreId: 's1', categoriaId: 'k1', nota: '' },
        { tipo: 'prestamo', monto: centavos(45_000n), sobreId: 's1', personaId: 'p1', nota: 'Me paga el viernes' },
      ],
    },
  ],
};

describe('onboarding guardado', () => {
  it('ida y vuelta conserva todo, con montos más grandes de lo que cabe en un number', () => {
    expect(leerGuardado(guardarComoTexto(estado))).toEqual(estado);
  });

  it('un texto corrupto o vacío regresa null para empezar de cero', () => {
    expect(leerGuardado('{no es json')).toBeNull();
    expect(leerGuardado(null)).toBeNull();
  });

  it('una versión distinta regresa null', () => {
    expect(leerGuardado(guardarComoTexto(estado).replace('"v":1', '"v":2'))).toBeNull();
  });

  it('un tono fuera de la paleta o un paso que no existe regresan null', () => {
    expect(leerGuardado(guardarComoTexto(estado).replace('"salvia"', '"neon"'))).toBeNull();
    expect(leerGuardado(guardarComoTexto(estado).replace('"paso":"gasto"', '"paso":"magia"'))).toBeNull();
  });

  it('un monto con decimales regresa null', () => {
    expect(leerGuardado(guardarComoTexto(estado).replace('"420000"', '"4200.5"'))).toBeNull();
  });

  it('solo el estado inicial cuenta como vacío', () => {
    expect(estaVacio(ESTADO_INICIAL_DE_ONBOARDING)).toBe(true);
    expect(estaVacio(estado)).toBe(false);
  });

  it('se retoma a mitad solo si lo guardado ya pasó de la bienvenida', () => {
    expect(seRetomaAMitad(estado)).toBe(true);
    expect(seRetomaAMitad(ESTADO_INICIAL_DE_ONBOARDING)).toBe(false);
    expect(seRetomaAMitad(null)).toBe(false);
  });

  it('la clave lleva el id del usuario para no mezclar demos en el mismo teléfono', () => {
    expect(claveDelOnboarding('u-123')).toBe('presupuestos:onboarding:u-123');
  });
});
