import { centavos } from '@presupuestos/dominio/dinero';
import { describe, expect, it } from 'vitest';
import { esquemaDeVistaPrevia } from '../esquemas/periodos';
import { pasosDelCierre } from './cierre';
import { pedidoDeEdicion } from './editar-periodo';
import { DATOS_DEL_CIERRE, RESUMEN_DE_PRUEBA } from './periodos-de-prueba';
import { ahorroAcumulado } from './periodos-anteriores';

const abierto = { ...RESUMEN_DE_PRUEBA.periodo, estado: 'en_curso' as const };

describe('editar periodo', () => {
  it('manda solo lo que cambiaste y no deja guardar sin cambios ni sin nombre', () => {
    expect(pedidoDeEdicion(abierto, { nombre: 'Diciembre', termina: '2027-01-14' })).toEqual({ tipo: 'listo', cuerpo: { nombre: 'Diciembre', termina: '2027-01-14' } });
    expect(pedidoDeEdicion(abierto, { nombre: 'Diciembre 2026', termina: '2027-01-05' })).toEqual({ tipo: 'listo', cuerpo: { termina: '2027-01-05' } });
    expect(pedidoDeEdicion(abierto, { nombre: 'Diciembre 2026', termina: '2026-12-31' })).toMatchObject({ tipo: 'error', mensaje: 'No cambiaste nada.' });
    expect(pedidoDeEdicion(abierto, { nombre: '  ', termina: '2026-12-31' })).toMatchObject({ tipo: 'error', campo: 'nombre' });
  });

  it('no deja que termine antes de empezar, y en un periodo cerrado solo cambia el nombre', () => {
    expect(pedidoDeEdicion(abierto, { nombre: 'Diciembre 2026', termina: '2026-11-30' })).toMatchObject({ tipo: 'error', campo: 'termina' });
    const cerrado = { ...abierto, estado: 'cerrado' as const };
    expect(pedidoDeEdicion(cerrado, { nombre: 'Dic', termina: '2027-02-01' })).toEqual({ tipo: 'listo', cuerpo: { nombre: 'Dic' } });
  });
});

describe('ahorro de los periodos', () => {
  it('el ahorro acumulado enseña el total más reciente y una barra por periodo, con etiqueta solo en la última', () => {
    const ahorro = ahorroAcumulado([
      { id: 'p-nov', nombre: 'Noviembre 2026', inicia: '2026-11-01', termina: '2026-11-30', cerrado: true, ahorrado: centavos(150000n), acumulado: centavos(500000n) },
      { id: 'p-dic', nombre: 'Diciembre 2026', inicia: '2026-12-01', termina: '2026-12-31', cerrado: false, ahorrado: centavos(490000n), acumulado: centavos(990000n) },
    ]);
    expect(ahorro).toEqual({
      total: '$9,900',
      barras: [
        { mes: 'nov', alto: '50%', etiqueta: null },
        { mes: 'dic', alto: '100%', etiqueta: '$9.9k' },
      ],
    });
    expect(ahorroAcumulado([])).toBeNull();
  });

  it('"Ahorraste" del cierre usa lo que calcula el back cuando viene en la vista previa', () => {
    const vista = esquemaDeVistaPrevia.parse({
      periodoId: 'p-dic',
      sobrantes: [],
      negativos: [],
      porRepartir: '0',
      porRepartirConSobrantes: '0',
      ahorraste: '-20000',
      siguienteSugerido: { inicia: '2027-01-01', termina: '2027-01-31', nombre: 'Enero 2027' },
    });
    expect(pasosDelCierre({ ...DATOS_DEL_CIERRE, vista }).comoTeFue[2]).toEqual({ etiqueta: 'Ahorraste', valor: '−$200' });
  });
});
