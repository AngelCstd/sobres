import { centavos } from '@presupuestos/dominio/dinero';
import { describe, expect, it } from 'vitest';
import {
  type AccionDeOnboarding,
  avanzarOnboarding,
  type CuentaDemo,
  ESTADO_INICIAL_DE_ONBOARDING,
  type EstadoDeOnboarding,
  progresoDe,
  puedeContinuar,
} from './onboarding';

const periodo = { nombre: 'Diciembre', inicia: '2026-12-01', termina: '2026-12-31' };
const debito: CuentaDemo = { id: 'c1', tipo: 'efectivo', nombre: 'BBVA débito', saldo: centavos(1_250_000n) };
const tarjeta: CuentaDemo = { id: 'c2', tipo: 'tarjeta', nombre: 'BBVA Azul', diaDeCorte: 3, diaLimite: 23, deuda: centavos(0n) };
const salidas = { id: 's1', nombre: 'Salidas', tipo: 'gasto', meta: centavos(300_000n), asignado: centavos(300_000n) } as const;

function aplicar(...acciones: AccionDeOnboarding[]): EstadoDeOnboarding {
  return acciones.reduce(avanzarOnboarding, ESTADO_INICIAL_DE_ONBOARDING);
}

describe('avanzarOnboarding', () => {
  it('empieza en la bienvenida y sin nada creado', () => {
    expect(ESTADO_INICIAL_DE_ONBOARDING).toMatchObject({ paso: 'bienvenida', periodo: null, cuentas: [], sobres: [], pagos: [] });
  });

  it('al empezar pasa de la bienvenida al periodo', () => {
    expect(aplicar({ tipo: 'empezar' }).paso).toBe('periodo');
  });

  it('guardar el periodo lo conserva y lleva al paso de cuenta', () => {
    const estado = aplicar({ tipo: 'empezar' }, { tipo: 'guardarPeriodo', periodo });

    expect(estado.periodo).toEqual(periodo);
    expect(estado.paso).toBe('cuenta');
  });

  it('ignora guardar un periodo si no está en ese paso', () => {
    expect(aplicar({ tipo: 'guardarPeriodo', periodo })).toEqual(ESTADO_INICIAL_DE_ONBOARDING);
  });

  it('no deja continuar del periodo sin haberlo guardado', () => {
    expect(aplicar({ tipo: 'empezar' }, { tipo: 'continuar' }).paso).toBe('periodo');
  });

  it('agregar cuentas se queda en el paso de cuenta para poder agregar otra', () => {
    const estado = aplicar({ tipo: 'empezar' }, { tipo: 'guardarPeriodo', periodo }, { tipo: 'agregarCuenta', cuenta: tarjeta });

    expect(estado.paso).toBe('cuenta');
    expect(estado.cuentas).toEqual([tarjeta]);
  });

  it('no deja pasar a sobres sin al menos una cuenta de efectivo o débito', () => {
    const soloTarjeta = aplicar({ tipo: 'empezar' }, { tipo: 'guardarPeriodo', periodo }, { tipo: 'agregarCuenta', cuenta: tarjeta });

    expect(puedeContinuar(soloTarjeta)).toBe(false);
    expect(avanzarOnboarding(soloTarjeta, { tipo: 'continuar' }).paso).toBe('cuenta');
    expect(avanzarOnboarding(avanzarOnboarding(soloTarjeta, { tipo: 'agregarCuenta', cuenta: debito }), { tipo: 'continuar' }).paso).toBe('sobre');
  });

  it('no agrega una cuenta con un nombre que ya existe, sin importar mayúsculas ni espacios', () => {
    const estado = aplicar({ tipo: 'agregarCuenta', cuenta: debito }, { tipo: 'agregarCuenta', cuenta: { ...tarjeta, nombre: '  bbva DÉBITO ' } });

    expect(estado.cuentas).toEqual([debito]);
  });

  it('no deja pasar del sobre a la categoría sin al menos un sobre', () => {
    const enSobre: EstadoDeOnboarding = { ...ESTADO_INICIAL_DE_ONBOARDING, paso: 'sobre' };

    expect(avanzarOnboarding(enSobre, { tipo: 'continuar' }).paso).toBe('sobre');
    expect(avanzarOnboarding(avanzarOnboarding(enSobre, { tipo: 'agregarSobre', sobre: salidas }), { tipo: 'continuar' }).paso).toBe('categoria');
  });

  it('la categoría se puede omitir y lleva al gasto', () => {
    const enCategoria: EstadoDeOnboarding = { ...ESTADO_INICIAL_DE_ONBOARDING, paso: 'categoria' };

    expect(avanzarOnboarding(enCategoria, { tipo: 'continuar' }).paso).toBe('gasto');
  });

  it('no agrega una categoría con un nombre que ya existe', () => {
    const comida = { id: 'k1', nombre: 'Comida', tono: 'durazno', icono: '🍜' } as const;
    const estado = aplicar({ tipo: 'agregarCategoria', categoria: comida }, { tipo: 'agregarCategoria', categoria: { ...comida, id: 'k2', nombre: 'comida ' } });

    expect(estado.categorias).toEqual([comida]);
  });

  it('el gasto y el préstamo se pueden omitir', () => {
    const enGasto: EstadoDeOnboarding = { ...ESTADO_INICIAL_DE_ONBOARDING, paso: 'gasto' };

    expect(avanzarOnboarding(enGasto, { tipo: 'continuar' }).paso).toBe('prestamo');
    expect(avanzarOnboarding(avanzarOnboarding(enGasto, { tipo: 'continuar' }), { tipo: 'continuar' }).paso).toBe('resumen');
  });

  it('registrar un pago lo guarda y avanza al siguiente paso', () => {
    const enGasto: EstadoDeOnboarding = { ...ESTADO_INICIAL_DE_ONBOARDING, paso: 'gasto' };
    const pago = {
      id: 'p1',
      cuentaId: 'c1',
      descripcion: 'Tacos',
      fecha: '2026-12-14',
      partes: [{ tipo: 'gasto', monto: centavos(35_000n), sobreId: 's1', categoriaId: null, nota: '' }],
    } as const;
    const estado = avanzarOnboarding(enGasto, { tipo: 'registrarPago', pago });

    expect(estado.pagos).toEqual([pago]);
    expect(estado.paso).toBe('prestamo');
  });

  it('del resumen ya no se continúa: ahí se decide si pasar los datos a la cuenta real', () => {
    const enResumen: EstadoDeOnboarding = { ...ESTADO_INICIAL_DE_ONBOARDING, paso: 'resumen' };

    expect(avanzarOnboarding(enResumen, { tipo: 'continuar' })).toBe(enResumen);
  });

  it('regresar vuelve al paso anterior sin borrar lo que ya se capturó', () => {
    const estado = aplicar({ tipo: 'empezar' }, { tipo: 'guardarPeriodo', periodo }, { tipo: 'regresar' });

    expect(estado.paso).toBe('periodo');
    expect(estado.periodo).toEqual(periodo);
  });

  it('regresar desde la bienvenida se queda en la bienvenida', () => {
    expect(aplicar({ tipo: 'regresar' }).paso).toBe('bienvenida');
  });
});

describe('progresoDe', () => {
  it('cuenta los seis pasos de captura, sin la bienvenida ni el resumen', () => {
    expect(progresoDe('bienvenida')).toEqual({ actual: 0, total: 6 });
    expect(progresoDe('periodo')).toEqual({ actual: 1, total: 6 });
    expect(progresoDe('prestamo')).toEqual({ actual: 6, total: 6 });
    expect(progresoDe('resumen')).toEqual({ actual: 6, total: 6 });
  });
});
