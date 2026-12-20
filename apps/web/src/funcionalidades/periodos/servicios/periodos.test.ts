import { describe, expect, it } from 'vitest';
import { avanceNuevo, avanzarCierre, claveDelCierre, cuerpoDelCierre, leerAvance, opcionesDeSiguiente, pasosDelCierre, quedaPorRepartir } from './cierre';
import { detalleDelPeriodo, restoDe } from './detalle-del-periodo';
import { DATOS_DEL_CIERRE, RESUMEN_DE_PRUEBA, SOBRES_DE_PRUEBA, VISTA_DE_PRUEBA } from './periodos-de-prueba';
import { periodosAnteriores } from './periodos-anteriores';

describe('detalle del periodo', () => {
  it('enseña entró, gastaste y los sobres de mayor a menor gasto, sin los que están en cero', () => {
    const detalle = detalleDelPeriodo(RESUMEN_DE_PRUEBA, SOBRES_DE_PRUEBA);
    expect(detalle).toMatchObject({ nombre: 'Diciembre 2026', entro: '+$30,000', gastaste: '−$22,350' });
    expect(detalle.filas.map((fila) => fila.nombre)).toEqual(['Súper', 'Auto']);
    expect(detalle.filas[1]).toMatchObject({ icono: '⛽', detalle: 'quedan $650 de $1,800', monto: '−$1,150' });
  });

  it('dice cuántos días quedan, si ya terminó o si está cerrado', () => {
    const base = RESUMEN_DE_PRUEBA.periodo;
    expect(restoDe({ ...base, estado: 'en_curso', diasQueQuedan: 12 })).toBe('quedan 12 días');
    expect(restoDe({ ...base, estado: 'en_curso', diasQueQuedan: 1 })).toBe('queda 1 día');
    expect(restoDe(base)).toBe('terminó');
    expect(restoDe({ ...base, estado: 'cerrado' })).toBe('cerrado');
  });
});

describe('cierre del periodo', () => {
  it('avanza y regresa entre los 4 pasos sin salirse de ellos', () => {
    let avance = avanceNuevo('p-dic');
    avance = avanzarCierre(avance, { tipo: 'atras' });
    expect(avance.paso).toBe(1);
    for (let vez = 0; vez < 6; vez += 1) {
      avance = avanzarCierre(avance, { tipo: 'avanzar' });
    }
    expect(avance.paso).toBe(4);
    expect(avanzarCierre(avance, { tipo: 'atras' }).paso).toBe(3);
  });

  it('el avance guardado solo se usa si es del mismo periodo y tiene forma válida', () => {
    const guardado = JSON.stringify({ ...avanceNuevo('p-dic'), paso: 3 });
    expect(leerAvance(guardado, 'p-dic')?.paso).toBe(3);
    expect(leerAvance(guardado, 'p-otro')).toBeNull();
    expect(leerAvance('{"paso":9}', 'p-dic')).toBeNull();
    expect(leerAvance('no es json', 'p-dic')).toBeNull();
    expect(claveDelCierre('u1')).not.toBe(claveDelCierre('u2'));
  });

  it('no arma el cierre mientras falte decidir un negativo o elegir el siguiente periodo', () => {
    const sinDecidir = avanzarCierre(avanceNuevo('p-dic'), { tipo: 'elegirSiguiente', siguiente: 'sugerido' });
    expect(cuerpoDelCierre(sinDecidir, VISTA_DE_PRUEBA)).toBeNull();
    const decidido = avanzarCierre(sinDecidir, { tipo: 'decidir', sobreId: 's-super', decision: 'cubrir' });
    expect(cuerpoDelCierre(decidido, VISTA_DE_PRUEBA)).toEqual({ decisiones: { 's-super': 'cubrir' }, siguiente: { termina: '2027-01-31', nombre: 'Enero 2027' } });
  });

  it('con otras fechas pide una fecha de fin que no sea antes del inicio y manda el nombre solo si lo escribiste', () => {
    let avance = avanzarCierre(avanceNuevo('p-dic'), { tipo: 'decidir', sobreId: 's-super', decision: 'arrastrar' });
    avance = avanzarCierre(avance, { tipo: 'elegirSiguiente', siguiente: 'otras' });
    expect(cuerpoDelCierre(avance, VISTA_DE_PRUEBA)).toBeNull();
    expect(cuerpoDelCierre(avanzarCierre(avance, { tipo: 'escribir', termina: '2026-12-20' }), VISTA_DE_PRUEBA)).toBeNull();
    expect(cuerpoDelCierre(avanzarCierre(avance, { tipo: 'escribir', termina: '2027-01-14' }), VISTA_DE_PRUEBA)).toEqual({ decisiones: { 's-super': 'arrastrar' }, siguiente: { termina: '2027-01-14' } });
  });

  it('sugiere el mes completo, la primera quincena u otras fechas', () => {
    expect(opcionesDeSiguiente(VISTA_DE_PRUEBA).map((opcion) => [opcion.texto, opcion.termina])).toEqual([
      ['Enero 2027 completo', '2027-01-31'],
      ['1ª quincena de enero', '2027-01-15'],
      ['Otras fechas', ''],
    ]);
  });

  it('cubrir un negativo lo descuenta de lo que queda por repartir; pasarlo no', () => {
    const avance = avanceNuevo('p-dic');
    expect(quedaPorRepartir(avance, VISTA_DE_PRUEBA)).toBe(172000n);
    expect(quedaPorRepartir(avanzarCierre(avance, { tipo: 'decidir', sobreId: 's-super', decision: 'cubrir' }), VISTA_DE_PRUEBA)).toBe(131000n);
    expect(quedaPorRepartir(avanzarCierre(avance, { tipo: 'decidir', sobreId: 's-super', decision: 'arrastrar' }), VISTA_DE_PRUEBA)).toBe(172000n);
  });

  it('el resumen del cierre separa lo que regresa a sin sobre de los ahorros que se quedan', () => {
    const pasos = pasosDelCierre(DATOS_DEL_CIERRE);
    expect(pasos.titulo).toBe('Cerrar diciembre');
    expect(pasos.comoTeFue.map((cifra) => cifra.valor)).toEqual(['$30,000', '$22,350', '$1,500', '$1,320']);
    expect(pasos.regresan.map((fila) => fila.nombre)).toEqual(['Auto', 'Comida']);
    expect(pasos.seQuedan.map((fila) => [fila.nombre, fila.monto])).toEqual([
      ['Veterinario', '$3,500'],
      ['Vacaciones', '$6,400'],
    ]);
    expect(pasos.negativos[0]).toMatchObject({ icono: '🥦', detalle: 'Gastaste $410 más de lo que metiste' });
  });
});

describe('periodos anteriores', () => {
  it('cada periodo dice cuánto entró, cuánto gastaste y la diferencia, y lleva a su detalle', () => {
    const vista = periodosAnteriores([
      { id: 'p-nov', nombre: 'Noviembre 2026', inicia: '2026-11-01', termina: '2026-11-30', cerrado: true, resumen: { ...RESUMEN_DE_PRUEBA, entro: RESUMEN_DE_PRUEBA.gastaste, gastaste: RESUMEN_DE_PRUEBA.entro } },
      { id: 'p-oct', nombre: 'Octubre 2026', inicia: '2026-10-01', termina: '2026-10-31', cerrado: true, resumen: RESUMEN_DE_PRUEBA },
    ]);
    expect(vista.filas[0]).toMatchObject({ href: '/periodo/p-nov', detalle: 'Entró $22,350 · gastaste $30,000', balance: '−$7,650', positivo: false });
    expect(vista.filas[1]).toMatchObject({ balance: '+$7,650', positivo: true });
    expect(vista.barras.map((barra) => barra.mes)).toEqual(['oct', 'nov']);
    expect(vista.barras[1]).toEqual({ mes: 'nov', entro: '74%', gastaste: '100%' });
  });
});
