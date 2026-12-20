import { describe, expect, it } from 'vitest';
import { esquemaDeMovimientosDelSobre, esquemaDeSobres, esquemaDeTarjetas } from '../esquemas/sobres';
import { detalleDelSobre } from './detalle-del-sobre';
import { pantallaDeSobres } from './pantalla-de-sobres';
import { asignacionesDe, avanzarReparto, quedaPorRepartir, repartoNuevo, textoDelSobreARepartir } from './reparto';
import { MOVIMIENTOS_EN_JSON, SOBRES_EN_JSON, TARJETAS_EN_JSON } from './sobres-de-prueba';

const sobres = esquemaDeSobres.parse(SOBRES_EN_JSON);
const tarjetas = esquemaDeTarjetas.parse(TARJETAS_EN_JSON);

function sobre(id: string) {
  const encontrado = sobres.find((fila) => fila.sobre.id === id);
  if (encontrado === undefined) {
    throw new TypeError(id);
  }
  return encontrado;
}

describe('pantallaDeSobres', () => {
  it('separa sin sobre, para gastar, para ahorrar y para pagar tarjetas', () => {
    const pantalla = pantallaDeSobres(sobres, tarjetas);
    expect(pantalla.sinSobreTexto).toBe('$1,850');
    expect(pantalla.paraGastar.map((fila) => fila.nombre)).toEqual(['Súper', 'Comida', 'Internet']);
    expect(pantalla.paraAhorrar.map((fila) => fila.nombre)).toEqual(['Veterinario', 'Vacaciones']);
    expect(pantalla.tarjetas).toEqual([{ id: 's-azul', nombre: 'Pago de Azul', detalle: 'Debes $4,200 del corte', monto: '$3,800 de $4,200' }]);
  });

  it('un sobre de gasto dice meta, metiste y gastaste; marca en rojo cuando le queda menos del 10%', () => {
    const [superMercado, comida, internet] = pantallaDeSobres(sobres, tarjetas).paraGastar;
    expect(superMercado).toMatchObject({ detalle: 'Meta $3,000 · metiste $3,000 · gastaste $2,880', monto: '$120', bajo: true, barra: { metiste: '100', gastaste: '96' } });
    expect(comida).toMatchObject({ monto: '$1,000', bajo: false, faltaMeter: 'Faltan $1,500 por meter', barra: { metiste: '50', gastaste: '16' } });
    expect(internet).toMatchObject({ detalle: 'Meta $600 · aún no metes nada', monto: 'Sin dinero', etiquetaDelMonto: null });
  });

  it('un sobre de ahorro dice lo de este periodo y lo ahorrado en total', () => {
    const [vet, vacas] = pantallaDeSobres(sobres, tarjetas).paraAhorrar;
    expect(vet).toMatchObject({ detalle: 'Este periodo $500 de $500 ✓', monto: '$3,500', etiquetaDelMonto: 'ahorrado' });
    expect(vacas?.detalle).toBe('Este periodo $400 de $1,000 · faltan $600');
  });

  it('sin sobres de gasto ni de ahorro la pantalla queda vacía', () => {
    expect(pantallaDeSobres(sobres.filter((fila) => fila.sobre.tipo === 'por_repartir'), []).vacia).toBe(true);
  });
});

describe('detalleDelSobre', () => {
  it('en un sobre de gasto enseña lo libre, los cuatro datos y los movimientos por día, el más nuevo primero', () => {
    const detalle = detalleDelSobre(sobre('s-comida'), esquemaDeMovimientosDelSobre.parse(MOVIMIENTOS_EN_JSON), '2026-12-19');
    expect(detalle.principal).toMatchObject({ etiqueta: 'Libre para gastar', cifra: '$1,000' });
    expect(detalle.datos.map((dato) => [dato.etiqueta, dato.valor])).toEqual([
      ['Metiste', '$1,500'],
      ['Falta meter', '$1,500'],
      ['Gastaste', '$500'],
      ['Te falta gastar de la meta', '$2,500'],
    ]);
    expect(detalle.dias.map((dia) => dia.dia)).toEqual(['Hoy', '15 dic']);
    expect(detalle.dias[1]?.filas.map((fila) => [fila.titulo, fila.detalle, fila.monto])).toEqual([
      ['Metiste dinero', 'Desde sin sobre', '+$1,500'],
      ['Comida corrida', 'Gasto', '−$150'],
    ]);
  });

  it('en un sobre de ahorro enseña lo ahorrado y si ya cumplió este periodo', () => {
    const detalle = detalleDelSobre(sobre('s-vet'), [], '2026-12-19');
    expect(detalle.principal).toMatchObject({ etiqueta: 'Llevas ahorrado', cifra: '$3,500', barra: null });
    expect(detalle.datos[1]).toEqual({ etiqueta: 'Falta este periodo', valor: '$0 ✓', bien: true });
  });

  it('un sobre sin dinero ni movimientos queda vacío', () => {
    expect(detalleDelSobre(sobre('s-internet'), [], '2026-12-19').vacio).toBe(true);
  });
});

describe('reparto', () => {
  it('empieza sin montos, con todo por repartir, y explica cuánto le falta a cada sobre', () => {
    const reparto = repartoNuevo(sobres);
    expect(quedaPorRepartir(reparto)).toBe(185000n);
    expect(reparto.sobres.map(textoDelSobreARepartir)).toEqual([
      'Ya está lleno ✓',
      'Le faltan $1,500 · tiene $1,500',
      'Le faltan $600 · tiene $0',
      'Ya está lleno ✓',
      'Le faltan $600 · tiene $400',
    ]);
  });

  it('llenar en orden pone a cada sobre lo que le falta hasta que se acaba lo que tienes sin sobre', () => {
    const lleno = avanzarReparto(repartoNuevo(sobres), { tipo: 'llenarEnOrden' });
    expect(asignacionesDe(lleno)).toEqual([
      { sobreId: 's-comida', monto: 150000n },
      { sobreId: 's-internet', monto: 35000n },
    ]);
    expect(quedaPorRepartir(lleno)).toBe(0n);
  });

  it('si repartes más de lo que tienes, lo que queda sale negativo', () => {
    const reparto = avanzarReparto(repartoNuevo(sobres), { tipo: 'escribir', sobreId: 's-comida', texto: '2,100' });
    expect(quedaPorRepartir(reparto)).toBe(-25000n);
  });
});
