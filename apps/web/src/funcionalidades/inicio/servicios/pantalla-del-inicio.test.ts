import { describe, expect, it } from 'vitest';
import { esquemaDelResumen } from '../esquemas/resumen';
import { pantallaDelInicio, restoDelPeriodo } from './pantalla-del-inicio';
import { AVISOS_DE_PRUEBA, resumenEnJson } from './resumen-de-prueba';

function pantallaCon(cambios: Record<string, unknown> = {}) {
  return pantallaDelInicio(esquemaDelResumen.parse(resumenEnJson(cambios)));
}

function periodo(estado: string, diasQueQuedan: number) {
  return esquemaDelResumen.parse(resumenEnJson({ periodo: { ...(resumenEnJson().periodo as object), estado, diasQueQuedan } })).periodo;
}

describe('pantallaDelInicio', () => {
  it('sin avisos ni dinero por repartir queda todo en orden', () => {
    const pantalla = pantallaCon();
    expect(pantalla.estado).toBe('todo_en_orden');
    expect(pantalla.avisos).toEqual([]);
  });

  it('con dinero por repartir pone primero el aviso de Repartir y queda con pendientes', () => {
    const pantalla = pantallaCon({ porRepartir: '185000', avisos: AVISOS_DE_PRUEBA.slice(3) });
    expect(pantalla.estado).toBe('con_pendientes');
    expect(pantalla.avisos.map((aviso) => aviso.accion)).toEqual(['Repartir', 'Ya me pagó']);
    expect(pantalla.avisos[0]).toMatchObject({ titulo: 'Tienes $1,850 sin sobre', detalle: 'Dale un trabajo a cada peso' });
  });

  it('en un periodo sin movimientos el aviso de Repartir invita a empezar', () => {
    const pantalla = pantallaCon({ porRepartir: '185000', ultimosMovimientos: [] });
    expect(pantalla.avisos[0]?.detalle).toBe('Repártelo en tus sobres para empezar');
  });

  it('si repartiste de más avisa en rojo con lo que te pasaste', () => {
    const pantalla = pantallaCon({ porRepartir: '-25000' });
    expect(pantalla.estado).toBe('asignaste_de_mas');
    expect(pantalla.avisos[0]).toMatchObject({
      titulo: 'Asignaste $250 de más',
      detalle: 'Quita dinero de algún sobre para cuadrar',
      accion: 'Ajustar',
      urgente: true,
      ruta: '/repartir',
    });
  });

  it('si el periodo terminó arma la tarjeta para cerrarlo y no enseña los demás avisos', () => {
    const pantalla = pantallaCon({
      periodo: { ...(resumenEnJson().periodo as object), estado: 'terminado', diasQueQuedan: 0 },
      porRepartir: '-100',
      avisos: AVISOS_DE_PRUEBA,
    });
    expect(pantalla.estado).toBe('periodo_terminado');
    expect(pantalla.avisos).toEqual([]);
    expect(pantalla.cierre).toMatchObject({ titulo: 'Tu periodo de diciembre ya terminó', accion: 'Cerrar diciembre' });
    expect(pantalla.periodo.resto).toBe('terminó');
  });

  it('la tarjeta de cierre dice lo que sobró solo cuando el back lo manda', () => {
    const terminado = { ...(resumenEnJson().periodo as object), estado: 'terminado', diasQueQuedan: 0 };
    expect(pantallaCon({ periodo: { ...terminado, sobrante: '259000' } }).cierre?.detalle).toBe(
      'Te sobraron $2,590 en tus sobres. Ciérralo para decidir qué pasa con eso y empezar el siguiente.',
    );
    expect(pantallaCon({ periodo: terminado }).cierre?.detalle).toBe(
      'Ciérralo para decidir qué pasa con lo que quedó en tus sobres y empezar el siguiente.',
    );
  });

  it('traduce cada aviso del back a su texto, acción y pantalla destino', () => {
    const pantalla = pantallaCon({ avisos: AVISOS_DE_PRUEBA });
    expect(pantalla.avisos).toMatchObject([
      { titulo: 'Te pasaste en Súper', detalle: 'Vas $410 abajo', accion: 'Cubrir', ruta: '/sobres/s1', urgente: true },
      { titulo: 'Azul: pagas en 4 días', detalle: 'Apartado $3,800 de $4,200', accion: 'Apartar', ruta: '/cuentas/c2' },
      { titulo: 'Salidas: quedan $80', detalle: 'Es el 5% de lo que le pusiste', accion: 'Mover dinero', ruta: '/sobres/s2' },
      { titulo: 'Sofi te debe $450', detalle: 'Cuando te pague, regístralo', accion: 'Ya me pagó', ruta: '/cuentas/c3' },
    ]);
  });

  it('si el back manda la descripción y la fecha de lo que te deben, las usa como detalle', () => {
    const conDetalle = { ...AVISOS_DE_PRUEBA[3], descripcion: 'Súper con Sofi', fecha: '2026-12-14' };
    expect(pantallaCon({ avisos: [conDetalle] }).avisos[0]?.detalle).toBe('Súper con Sofi · 14 dic');
  });

  it('la tarjeta con fecha límite hoy o mañana se marca urgente', () => {
    const tarjeta = { ...AVISOS_DE_PRUEBA[1], diasQueQuedan: 1 };
    const pantalla = pantallaCon({ avisos: [tarjeta] });
    expect(pantalla.avisos[0]).toMatchObject({ titulo: 'Azul: pagas mañana', urgente: true });
  });

  it('arma cada movimiento con categoría · cuenta · cuándo y signo de entrada', () => {
    const [gasto, ingreso] = pantallaCon().movimientos;
    expect(gasto).toMatchObject({ descripcion: 'Súper Chedraui', detalle: 'Despensa · BBVA débito · hoy', monto: '−$1,200', entra: false, icono: '🥦', tono: 'salvia' });
    expect(ingreso).toMatchObject({ detalle: 'Ingreso · BBVA débito · 15 dic', monto: '+$15,000', entra: true, icono: null, tono: null });
  });

  it('solo muestra la deuda de tarjetas cuando hay', () => {
    expect(pantallaCon().deudaDeTarjetas).toBe('−$4,200');
    expect(pantallaCon({ dinero: { efectivoYDebito: '100', deudaDeTarjetas: '0', tienes: '100' } }).deudaDeTarjetas).toBeNull();
  });
});

describe('restoDelPeriodo', () => {
  it('dice cuántos días quedan, con singular, último día y por empezar', () => {
    expect(restoDelPeriodo(periodo('en_curso', 12))).toBe('quedan 12 días');
    expect(restoDelPeriodo(periodo('en_curso', 1))).toBe('queda 1 día');
    expect(restoDelPeriodo(periodo('en_curso', 0))).toBe('último día');
    expect(restoDelPeriodo(periodo('por_empezar', 40))).toBe('aún no empieza');
  });
});
