import { describe, expect, it } from 'vitest';
import type { PedidoALaApi, RespuestaDeApi } from '@/compartido/api/contrato';
import { esquemaDeGrupoDeSobres, esquemaDePagina, esquemaDeTransaccion } from '../esquemas/historial';
import { cuerpoDeLaCorreccion, inicialDeLaCorreccion } from './correccion';
import { detalleDelMovimiento, detalleDeSobres } from './detalle-del-movimiento';
import { GRUPO_EN_JSON, PAGINA_EN_JSON, RETIRO_EN_JSON, SUELDO_EN_JSON, SUPER_EN_JSON, TACOS_EN_JSON } from './historial-de-prueba';
import { leerMovimiento } from './leer-historial';
import { diasDelHistorial, filtroDeLaRuta, plegar, rutaDeMovimientos } from './pantalla-del-historial';

const pagina = esquemaDePagina.parse(PAGINA_EN_JSON);
const tacos = esquemaDeTransaccion.parse(TACOS_EN_JSON);

describe('pantalla del historial', () => {
  it('agrupa por día y cada fila dice "categoría · cuenta" o cuántas partes, con su enlace al detalle', () => {
    const dias = diasDelHistorial(pagina.movimientos, '2026-12-19');
    expect(dias.map((dia) => [dia.dia, dia.filas.map((fila) => fila.titulo)])).toEqual([
      ['Hoy', ['Súper Chedraui']],
      ['Ayer', ['Retiro del cajero', 'Salidas → Súper']],
      ['15 dic', ['Sueldo']],
    ]);
    expect(dias[0]?.filas[0]).toMatchObject({
      detalle: '3 partes · BBVA débito',
      monto: '−$1,800',
      href: '/historial/t-super',
      tono: 'durazno',
    });
    expect(dias[1]?.filas[0]).toMatchObject({ monto: '$2,000', entra: false });
    expect(dias[1]?.filas[1]).toMatchObject({
      detalle: 'Moviste entre sobres',
      href: '/historial/sobres/g-1',
    });
    expect(dias[2]?.filas[0]).toMatchObject({
      detalle: 'Deshecho',
      deshecha: true,
    });
  });

  it('busca sin acentos ni mayúsculas y manda tipo, búsqueda y cursor a GET /movimientos', () => {
    expect(plegar('  Súper ÑANDÚ ')).toBe('super nandu');
    expect(rutaDeMovimientos({ tipo: 'gasto', buscar: 'Súper' }, 'c2')).toBe('/movimientos?tipo=gasto&buscar=super&cursor=c2&limite=30');
    expect(rutaDeMovimientos({ tipo: null, buscar: '  ' }, null)).toBe('/movimientos?limite=30');
  });

  it('lee el filtro de la URL e ignora un tipo que no existe', () => {
    expect(filtroDeLaRuta({ tipo: 'sobres', buscar: 'café' })).toEqual({
      tipo: 'sobres',
      buscar: 'café',
    });
    expect(filtroDeLaRuta({ tipo: 'inventado' })).toEqual({
      tipo: null,
      buscar: '',
    });
  });
});

describe('detalle del movimiento', () => {
  it('enseña con qué pagaste y cada parte con su categoría o persona y el sobre de donde salió', () => {
    const detalle = detalleDelMovimiento(tacos, 'p-dic');
    expect(detalle).toMatchObject({
      cifra: '−$350',
      titulo: 'Tacos con Ian',
      etiqueta: 'Gasto · 15 dic 2026',
      notas: 'Cumpleaños de Ian, yo invité las aguas.',
    });
    expect(detalle.datos).toEqual([{ etiqueta: 'Pagaste con', valor: 'BBVA débito' }]);
    expect(detalle.partes.map((parte) => [parte.titulo, parte.detalle, parte.monto])).toEqual([
      ['Ian', 'Te lo debe · Del sobre Comida', '$175'],
      ['Tacos', 'Del sobre Gastos libres', '$175'],
    ]);
  });

  it('empareja cada categoría con el sobre del mismo monto aunque la API los mande en otro orden', () => {
    const detalle = detalleDelMovimiento(esquemaDeTransaccion.parse(SUPER_EN_JSON), 'p-dic');
    expect(detalle.partes.map((parte) => [parte.titulo, parte.detalle])).toEqual([
      ['Antojos', 'Del sobre Gastos libres'],
      ['Despensa', 'Del sobre Súper'],
      ['Comida preparada', 'Del sobre Comida'],
    ]);
  });

  it('entre cuentas dice de dónde a dónde, sin signo y sin cambiar sobres', () => {
    const detalle = detalleDelMovimiento(esquemaDeTransaccion.parse(RETIRO_EN_JSON), 'p-dic');
    expect(detalle).toMatchObject({
      cifra: '$2,000',
      aclaracion: 'No cambia tus sobres.',
    });
    expect(detalle.datos).toEqual([
      { etiqueta: 'De', valor: 'BBVA débito' },
      { etiqueta: 'A', valor: 'Efectivo' },
    ]);
  });

  it('solo deja deshacer o editar lo del periodo abierto que no esté deshecho ni corregido', () => {
    expect(detalleDelMovimiento(tacos, 'p-dic')).toMatchObject({
      sePuedeDeshacer: true,
      sePuedeCorregir: true,
    });
    expect(detalleDelMovimiento(tacos, 'p-ene')).toMatchObject({
      sePuedeDeshacer: false,
      sePuedeCorregir: false,
    });
    expect(detalleDelMovimiento({ ...tacos, deshecha: true }, 'p-dic')).toMatchObject({ sePuedeDeshacer: false, sePuedeCorregir: false });
    expect(detalleDelMovimiento({ ...tacos, corregidaPorId: 't-nuevo' }, 'p-dic')).toMatchObject({ sePuedeDeshacer: false, corregidaPorId: 't-nuevo' });
  });

  it('un movimiento entre sobres enseña de qué sobre salió y a cuál entró, con Por repartir por su nombre', () => {
    const detalle = detalleDeSobres(esquemaDeGrupoDeSobres.parse(GRUPO_EN_JSON));
    expect(detalle).toMatchObject({
      titulo: 'Moviste entre sobres',
      cifra: '$300',
    });
    expect(detalle.lineas.map((linea) => [linea.titulo, linea.monto])).toEqual([
      ['Salidas', '−$300'],
      ['Súper', '+$300'],
    ]);
  });

  it('pide el movimiento y el periodo abierto; si la API no lo encuentra lo dice como no_existe', async () => {
    const pedidos: PedidoALaApi[] = [];
    const enviar = (pedido: PedidoALaApi): Promise<RespuestaDeApi> => {
      pedidos.push(pedido);
      if (pedido.ruta === '/resumen') {
        return Promise.resolve({
          ok: true,
          datos: {
            periodo: {
              id: 'p-dic',
              nombre: 'Diciembre',
              inicia: '2026-12-01',
              termina: '2026-12-31',
              hoy: '2026-12-19',
            },
          },
        });
      }
      return Promise.resolve(pedido.ruta.endsWith('t-tacos') ? { ok: true, datos: TACOS_EN_JSON } : { ok: false, codigo: 'TRANSACCION_NO_ENCONTRADA', mensaje: null });
    };
    expect(await leerMovimiento(enviar, 't-tacos')).toMatchObject({
      tipo: 'listo',
      datos: { periodoAbiertoId: 'p-dic' },
    });
    expect(await leerMovimiento(enviar, 'otro')).toEqual({ tipo: 'no_existe' });
    expect(pedidos.map((pedido) => pedido.ruta)).toContain('/transacciones/t-tacos');
  });
});

describe('corregir', () => {
  it('precarga el gasto con su total, cuenta y partes; la última parte toma lo que resta', () => {
    const inicial = inicialDeLaCorreccion(tacos);
    expect(inicial?.formulario).toBe('gasto');
    if (inicial?.formulario !== 'gasto') {
      return;
    }
    expect(inicial.borrador).toMatchObject({
      total: 35000n,
      cuentaId: 'c-bbva',
      descripcion: 'Tacos con Ian',
    });
    expect(inicial.borrador.partes).toEqual([
      {
        tipo: 'prestamo',
        monto: 17500n,
        sobreId: 's-comida',
        personaId: 'p-ian',
        nota: '',
      },
      {
        tipo: 'gasto',
        monto: 'resto',
        sobreId: 's-libres',
        categoriaId: 'g-tacos',
        nota: '',
      },
    ]);
  });

  it('precarga ingreso y entre cuentas con el monto en texto y sus cuentas', () => {
    expect(inicialDeLaCorreccion(esquemaDeTransaccion.parse(SUELDO_EN_JSON))).toMatchObject({
      formulario: 'ingreso',
      monto: '15,000.00',
      fuenteId: 'f-sueldo',
      cuentaId: 'c-bbva',
      nota: 'Quincena',
    });
    expect(inicialDeLaCorreccion(esquemaDeTransaccion.parse(RETIRO_EN_JSON))).toMatchObject({
      formulario: 'transferencia',
      monto: '2,000.00',
      origenId: 'c-bbva',
      destinoId: 'c-efectivo',
    });
  });

  it('manda el gasto como tipo pago y no deja corregir hacia algo que el back no acepta', () => {
    expect(cuerpoDeLaCorreccion({ tipo: 'gasto', cuerpo: { montoCentavos: '100' } })).toEqual({ tipo: 'pago', datos: { montoCentavos: '100' } });
    expect(cuerpoDeLaCorreccion({ tipo: 'cobro', cuerpo: {} })).toBeNull();
  });
});
