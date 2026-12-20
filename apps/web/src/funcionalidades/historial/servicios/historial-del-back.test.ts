import { describe, expect, it } from 'vitest';
import { avanzarAviso, sePuedeDeshacerElAviso } from '@/funcionalidades/registro/servicios/aviso-de-listo';
import { esquemaDeGrupoDeSobres, esquemaDePagina, esquemaDeTransaccion } from '../esquemas/historial';
import { cuerpoDeLaCorreccion, inicialDeLaCorreccion } from './correccion';
import { avisoDeDeshecho, detalleDeSobres, detalleDelMovimiento } from './detalle-del-movimiento';
import { GRUPO_EN_JSON, PAGINA_EN_JSON, TACOS_EN_JSON } from './historial-de-prueba';
import { filaDelHistorial } from './pantalla-del-historial';

const parte = (numero: number, cuenta: Record<string, unknown>, sobre: { id: string; nombre: string } | null, monto: string) => ({ parte: numero, cuenta: { color: null, icono: null, ...cuenta }, sobre, monto, notas: null });

describe('lo nuevo del back en el historial', () => {
  it('usa las partes emparejadas del back aunque dos partes tengan el mismo monto', () => {
    const tacos = esquemaDeTransaccion.parse({
      ...TACOS_EN_JSON,
      partes: [parte(0, { id: 'p-ian', nombre: 'Ian', tipo: 'persona' }, { id: 's-libres', nombre: 'Gastos libres' }, '17500'), parte(1, { id: 'g-tacos', nombre: 'Tacos', tipo: 'gasto' }, { id: 's-comida', nombre: 'Comida' }, '17500')],
    });
    expect(detalleDelMovimiento(tacos, 'p-dic').partes.map((fila) => [fila.titulo, fila.detalle])).toEqual([
      ['Ian', 'Te lo debe · Del sobre Gastos libres'],
      ['Tacos', 'Del sobre Comida'],
    ]);
  });

  it('el aviso rojo dice la fecha en que lo deshiciste, o solo que lo deshiciste si no viene', () => {
    expect(avisoDeDeshecho(true, '2026-12-16')).toBe('Lo deshiciste el 16 dic.');
    expect(avisoDeDeshecho(true, null)).toBe('Deshiciste este movimiento.');
    expect(avisoDeDeshecho(false, null)).toBeNull();
  });

  it('"Me prestaron" se puede editar y se manda como corrección de tipo deuda', () => {
    const deuda = esquemaDeTransaccion.parse({
      ...TACOS_EN_JSON,
      clase: 'deuda',
      descripcion: 'Me prestó Ana',
      notas: null,
      cuentas: [
        { cuentaId: 'p-ana', nombre: 'Ana', tipo: 'persona', esSistema: false, monto: '-150000' },
        { cuentaId: 'c-bbva', nombre: 'BBVA débito', tipo: 'efectivo', esSistema: false, monto: '150000' },
      ],
      sobres: [],
    });
    expect(detalleDelMovimiento(deuda, 'p-dic').sePuedeCorregir).toBe(true);
    expect(inicialDeLaCorreccion(deuda)).toMatchObject({ formulario: 'prestamo', direccion: 'me_prestaron', monto: '1,500.00', personaId: 'p-ana', cuentaId: 'c-bbva' });
    expect(cuerpoDeLaCorreccion({ tipo: 'deuda', cuerpo: { montoCentavos: '150000' } })).toEqual({ tipo: 'deuda', datos: { montoCentavos: '150000' } });
  });

  it('un movimiento entre sobres se deshace solo si es del periodo abierto, no está deshecho y no es del cierre', () => {
    const grupo = esquemaDeGrupoDeSobres.parse(GRUPO_EN_JSON);
    expect(detalleDeSobres(grupo, 'p-dic').sePuedeDeshacer).toBe(true);
    expect(detalleDeSobres(grupo, 'p-ene').sePuedeDeshacer).toBe(false);
    expect(detalleDeSobres({ ...grupo, clase: 'cierre' }, 'p-dic').sePuedeDeshacer).toBe(false);
    const deshecho = detalleDeSobres(esquemaDeGrupoDeSobres.parse({ ...GRUPO_EN_JSON, deshecha: true, deshechaEn: '2026-12-19' }), 'p-dic');
    expect(deshecho).toMatchObject({ sePuedeDeshacer: false, deshecha: true, avisoDeDeshecho: 'Lo deshiciste el 19 dic.' });
  });

  it('la fila de un movimiento entre sobres deshecho se tacha y dice "Deshecho"', () => {
    const pagina = esquemaDePagina.parse({
      movimientos: [{ origen: 'sobres', id: 'g-1', fecha: '2026-12-18', clase: 'mover', monto: '30000', desde: { id: 's-libres', nombre: 'Salidas' }, hacia: { id: 's-super', nombre: 'Súper' }, deshecha: true }],
      siguiente: null,
    });
    const [fila] = pagina.movimientos;
    expect(fila === undefined ? null : filaDelHistorial(fila)).toMatchObject({ deshecha: true, detalle: 'Deshecho' });
    expect(esquemaDePagina.parse(PAGINA_EN_JSON).movimientos.length).toBeGreaterThan(0);
  });

  it('el aviso de Listo ofrece Deshacer también cuando el back regresa un grupo de sobres', () => {
    const conGrupo = avanzarAviso(null, { tipo: 'mostrar', texto: 'Listo, moviste $300', transaccionId: null, grupoId: 'g-1' });
    const sinNada = avanzarAviso(null, { tipo: 'mostrar', texto: 'Listo, repartiste $300', transaccionId: null });
    expect(conGrupo !== null && sePuedeDeshacerElAviso(conGrupo)).toBe(true);
    expect(sinNada !== null && sePuedeDeshacerElAviso(sinNada)).toBe(false);
  });
});
