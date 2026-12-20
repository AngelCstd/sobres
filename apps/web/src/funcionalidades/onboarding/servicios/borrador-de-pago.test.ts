import { centavos } from '@presupuestos/dominio/dinero';
import { describe, expect, it } from 'vitest';
import {
  aPagoDemo,
  type BorradorDePago,
  borradorNuevo,
  editarBorrador,
  faltante,
  loQueQueda,
  montoDeLaParte,
  type ParteBorrador,
  errorDelMontoDeParte,
  errorDelTotal,
  partesFijas,
  problemasDelBorrador,
  RESTO,
  tramosRepartidos,
} from './borrador-de-pago';

const encabezado = { total: centavos(120_000n), cuentaId: 'c1', fecha: '2026-12-14', descripcion: 'Súper con Sofi' };
const todo: ParteBorrador = { tipo: 'gasto', monto: RESTO, sobreId: 's1', categoriaId: null, nota: '' };
const deSofi: ParteBorrador = { tipo: 'prestamo', monto: centavos(45_000n), sobreId: 's1', personaId: 'p1', nota: 'Su mitad' };

function con(...partes: ParteBorrador[]): BorradorDePago {
  return { ...encabezado, partes };
}

describe('borrador de pago', () => {
  it('abre con una sola parte que se lleva todo el total', () => {
    const borrador = borradorNuevo(encabezado, todo);

    expect(montoDeLaParte(borrador, 0)).toBe(120_000n);
    expect(faltante(borrador)).toBe(0n);
  });

  it('al agregar otra parte, la de "todo" se queda con lo que sobra', () => {
    const borrador = editarBorrador(borradorNuevo(encabezado, todo), { tipo: 'guardarParte', indice: null, parte: deSofi });

    expect(montoDeLaParte(borrador, 0)).toBe(75_000n);
    expect(montoDeLaParte(borrador, 1)).toBe(45_000n);
    expect(faltante(borrador)).toBe(0n);
  });

  it('con partes fijas que no llegan al total, dice cuánto falta', () => {
    const borrador = con({ ...todo, monto: centavos(65_000n) }, { ...todo, monto: centavos(25_000n) });

    expect(faltante(borrador)).toBe(30_000n);
    expect(problemasDelBorrador(borrador)).toContain('Faltan $300.00 por repartir.');
  });

  it('si las partes fijas pasan el total, la de "todo" queda en cero y avisa', () => {
    const borrador = con(todo, { ...deSofi, monto: centavos(150_000n) });

    expect(montoDeLaParte(borrador, 0)).toBe(0n);
    expect(problemasDelBorrador(borrador)).toContain('Las partes suman $300.00 de más.');
  });

  it('una parte no puede pasar de lo que queda por repartir', () => {
    expect(errorDelMontoDeParte(centavos(80_000n), loQueQueda(con(todo, deSofi), null))).toBe('Solo quedan $750.00 por repartir.');
  });

  it('una parte igual a lo que queda sí cabe, y la de "todo" nunca se pasa', () => {
    expect(errorDelMontoDeParte(centavos(75_000n), centavos(75_000n))).toBeNull();
    expect(errorDelMontoDeParte(null, centavos(0n))).toBeNull();
  });

  it('las partes fijas no cuentan la parte de "todo"', () => {
    expect(partesFijas(con(todo, deSofi))).toBe(45_000n);
  });

  it('el total no puede quedar por debajo de lo que ya suman las partes fijas', () => {
    expect(errorDelTotal(centavos(40_000n), centavos(45_000n))).toBe('Tus partes ya suman $450.00. Sube el total o ajusta las partes.');
    expect(errorDelTotal(centavos(45_000n), centavos(45_000n))).toBeNull();
  });

  it('sin cuenta elegida pide elegir con qué pagaste', () => {
    expect(problemasDelBorrador({ ...con(todo), cuentaId: '' })).toContain('Elige con qué pagaste.');
  });

  it('si alguna parte no tiene sobre pide elegirlo', () => {
    expect(problemasDelBorrador(con(todo, { ...deSofi, sobreId: '' }))).toContain('Elige de qué sobre sale cada parte.');
  });

  it('con cuenta y sobres elegidos no pide elegir nada', () => {
    expect(problemasDelBorrador(con(todo))).toEqual([]);
  });

  it('lo que queda para una parte nueva no cuenta la parte de "todo"', () => {
    expect(loQueQueda(con(todo, deSofi))).toBe(75_000n);
    expect(loQueQueda(con({ ...todo, monto: centavos(100_000n) }))).toBe(20_000n);
  });

  it('no deja dos partes con "todo"', () => {
    const borrador = con(todo);

    expect(editarBorrador(borrador, { tipo: 'guardarParte', indice: null, parte: todo })).toBe(borrador);
  });

  it('editar una parte la reemplaza en su lugar', () => {
    const editado = editarBorrador(con(todo, deSofi), { tipo: 'guardarParte', indice: 1, parte: { ...deSofi, nota: 'Me paga el viernes' } });

    expect(editado.partes[1]).toEqual({ ...deSofi, nota: 'Me paga el viernes' });
  });

  it('quitar una parte la saca, pero nunca deja el gasto sin partes', () => {
    expect(editarBorrador(con(todo, deSofi), { tipo: 'quitarParte', indice: 1 }).partes).toEqual([todo]);
    expect(editarBorrador(con(todo), { tipo: 'quitarParte', indice: 0 }).partes).toEqual([todo]);
  });

  it('editar el encabezado cambia total, cuenta, fecha y descripción sin tocar las partes', () => {
    const editado = editarBorrador(con(todo, deSofi), {
      tipo: 'editarEncabezado',
      encabezado: { total: centavos(90_000n), cuentaId: 'c2', fecha: '2026-12-15', descripcion: 'Cena' },
    });

    expect(editado).toMatchObject({ total: 90_000n, cuentaId: 'c2', descripcion: 'Cena' });
    expect(editado.partes).toEqual([todo, deSofi]);
  });

  it('sin total ni descripción, pide ambos', () => {
    expect(problemasDelBorrador({ ...con(todo), total: centavos(0n), descripcion: ' ' })).toEqual(['Escribe cuánto gastaste.', 'Escribe qué fue.']);
  });

  it('una parte en cero no se puede guardar', () => {
    expect(problemasDelBorrador(con(todo, { ...deSofi, monto: centavos(120_000n) }))).toContain(
      'Hay una parte en $0.00. Quítala o ponle cuánto fue.',
    );
  });

  it('la barra de repartido se llena según lo que ya tiene parte', () => {
    expect(tramosRepartidos(con({ ...todo, monto: centavos(60_000n) }), 20)).toBe(10);
    expect(tramosRepartidos(con(todo), 20)).toBe(20);
    expect(tramosRepartidos({ ...con(todo), total: centavos(0n) }, 20)).toBe(0);
  });

  it('al guardar, cada parte lleva su monto real', () => {
    const pago = aPagoDemo(con(todo, deSofi), 'g1');

    expect(pago.partes.map((parte) => parte.monto)).toEqual([75_000n, 45_000n]);
    expect(pago).toMatchObject({ id: 'g1', cuentaId: 'c1', descripcion: 'Súper con Sofi', fecha: '2026-12-14' });
  });
});
