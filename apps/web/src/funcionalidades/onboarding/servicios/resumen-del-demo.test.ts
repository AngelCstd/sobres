import { centavos } from '@presupuestos/dominio/dinero';
import { describe, expect, it } from 'vitest';
import { ESTADO_INICIAL_DE_ONBOARDING, type EstadoDeOnboarding, POR_REPARTIR } from './onboarding';
import { alternar, gruposDelResumen, seleccionInicial } from './resumen-del-demo';

const estado: EstadoDeOnboarding = {
  ...ESTADO_INICIAL_DE_ONBOARDING,
  paso: 'resumen',
  periodo: { nombre: 'Diciembre 2026', inicia: '2026-12-01', termina: '2026-12-31' },
  cuentas: [
    { id: 'c1', tipo: 'efectivo', nombre: 'BBVA débito', saldo: centavos(1_250_000n) },
    { id: 'p1', tipo: 'persona', nombre: 'Ian', meDebe: centavos(50_000n) },
  ],
  sobres: [{ id: 's1', nombre: 'Salidas', tipo: 'gasto', meta: centavos(300_000n), asignado: centavos(300_000n) }],
  categorias: [{ id: 'k1', nombre: 'Comida', tono: 'durazno', icono: '🍜' }],
  pagos: [
    {
      id: 'g1',
      cuentaId: 'c1',
      descripcion: 'Cena',
      fecha: '2026-12-14',
      partes: [
        { tipo: 'gasto', monto: centavos(30_000n), sobreId: 's1', categoriaId: 'k1', nota: '' },
        { tipo: 'prestamo', monto: centavos(30_000n), sobreId: 's1', personaId: 'p1', nota: '' },
      ],
    },
    {
      id: 'g2',
      cuentaId: 'c1',
      descripcion: 'Préstamo a Ian',
      fecha: '2026-12-14',
      partes: [{ tipo: 'prestamo', monto: centavos(25_000n), sobreId: POR_REPARTIR, personaId: 'p1', nota: '' }],
    },
  ],
};

describe('resumen del demo', () => {
  it('agrupa periodo, cuentas, sobres con categorías y movimientos de práctica', () => {
    expect(gruposDelResumen(estado).map((grupo) => grupo.titulo)).toEqual(['Periodo', 'Cuentas', 'Sobres y categorías', 'Movimientos de práctica']);
    expect(gruposDelResumen(estado)[0]?.elementos[0]?.detalle).toBe('1 de diciembre al 31 de diciembre');
  });

  it('de entrada marca todo menos los movimientos de práctica', () => {
    expect([...seleccionInicial(estado)]).toEqual(['periodo', 'c1', 'p1', 's1', 'k1']);
  });

  it('el periodo no se puede desmarcar', () => {
    const seleccion = seleccionInicial(estado);

    expect(alternar(estado, seleccion, 'periodo')).toBe(seleccion);
  });

  it('al marcar un movimiento, marca también su cuenta, sus sobres, su categoría y su persona', () => {
    const seleccion = alternar(estado, new Set(['periodo']), 'g1');

    expect([...seleccion].sort()).toEqual(['c1', 'g1', 'k1', 'p1', 'periodo', 's1']);
  });

  it('un préstamo desde Por repartir no necesita ningún sobre', () => {
    expect([...alternar(estado, new Set(['periodo']), 'g2')].sort()).toEqual(['c1', 'g2', 'p1', 'periodo']);
  });

  it('al desmarcar algo, desmarca los movimientos que lo usan', () => {
    const conTodo = alternar(estado, alternar(estado, seleccionInicial(estado), 'g1'), 'g2');
    const sinIan = alternar(estado, conTodo, 'p1');

    expect(sinIan.has('g1')).toBe(false);
    expect(sinIan.has('g2')).toBe(false);
    expect(sinIan.has('c1')).toBe(true);
  });
});
