import { centavos } from '@presupuestos/dominio/dinero';
import { describe, expect, it } from 'vitest';
import type { PedidoALaApi, RespuestaDeApi } from '@/compartido/api/contrato';
import { esquemaDeCuentas, esquemaDeMovimientosDeCuenta } from '../esquemas/cuentas';
import { CUENTAS_EN_JSON, MOVIMIENTOS_EN_JSON } from './cuentas-de-prueba';
import { detalleDeCuenta } from './detalle-de-cuenta';
import { archivarCuenta, crearCuenta, eliminarCuenta, guardarCambios, reactivarCuenta } from './guardar-cuentas';
import { leerCuenta, leerCuentaConMovimientos, leerCuentasArchivadas } from './leer-cuentas';
import { pantallaDeCuentas } from './pantalla-de-cuentas';

const cuentas = esquemaDeCuentas.parse(CUENTAS_EN_JSON);

function api(respuestas: Record<string, RespuestaDeApi> = {}) {
  const pedidos: PedidoALaApi[] = [];
  return {
    pedidos,
    enviar: (pedido: PedidoALaApi): Promise<RespuestaDeApi> => {
      pedidos.push(pedido);
      const porDefecto: RespuestaDeApi = pedido.ruta === '/cuentas' && pedido.metodo === 'POST' ? { ok: true, datos: { id: 'nueva' } } : { ok: true, datos: null };
      return Promise.resolve(respuestas[`${pedido.metodo} ${pedido.ruta}`] ?? porDefecto);
    },
  };
}

describe('pantallaDeCuentas', () => {
  it('suma efectivo y tarjetas en "Tienes hoy" y agrupa sin archivadas ni cuentas de la app', () => {
    const pantalla = pantallaDeCuentas(cuentas);
    expect(pantalla.tienesHoy).toBe('$9,100.00');
    expect(pantalla.grupos.map((grupo) => [grupo.titulo, grupo.filas.map((fila) => fila.nombre)])).toEqual([
      ['Efectivo y débito', ['BBVA débito', 'Efectivo']],
      ['Tarjetas de crédito', ['Azul']],
      ['Personas', ['Sofi', 'Ian']],
      ['De dónde te llega dinero', ['Sueldo', 'Freelance']],
    ]);
  });

  it('explica cada fila: tarjeta con sus días, persona te debe o le debes, fuente con lo de este periodo', () => {
    const filas = pantallaDeCuentas(cuentas).grupos.flatMap((grupo) => grupo.filas);
    expect(filas.find((fila) => fila.id === 'c-azul')).toMatchObject({ detalle: 'Corte el 3 · pagas el 23', monto: '−$4,200', icono: '💳' });
    expect(filas.find((fila) => fila.id === 'c-sofi')).toMatchObject({ detalle: 'Te debe', monto: '$450', tinte: 'entra' });
    expect(filas.find((fila) => fila.id === 'c-ian')).toMatchObject({ detalle: 'Le debes', monto: '−$300' });
    expect(filas.find((fila) => fila.id === 'c-sueldo')).toMatchObject({ detalle: 'Te llegó este periodo', monto: '+$15,000' });
    expect(filas.find((fila) => fila.id === 'c-free')).toMatchObject({ detalle: 'Nada este periodo', monto: '$0' });
  });

  it('sin cuentas propias la pantalla queda vacía', () => {
    expect(pantallaDeCuentas(cuentas.filter((cuenta) => cuenta.tipo === 'capital')).vacia).toBe(true);
  });
});

describe('detalleDeCuenta', () => {
  it('enseña el saldo y los movimientos por día, el gasto con el ícono de su categoría', async () => {
    const lectura = await leerCuenta(api({ 'GET /cuentas': { ok: true, datos: CUENTAS_EN_JSON } }).enviar, 'c-bbva');
    if (lectura.tipo !== 'listo') {
      throw new TypeError(lectura.tipo);
    }
    const detalle = detalleDeCuenta(lectura.datos, esquemaDeMovimientosDeCuenta.parse(MOVIMIENTOS_EN_JSON).movimientos, '2026-12-19');
    expect(detalle).toMatchObject({ titulo: 'Cuenta', etiqueta: 'Saldo', cifra: '$12,500' });
    expect(detalle.dias.map((dia) => dia.dia)).toEqual(['Hoy', 'Ayer']);
    expect(detalle.dias[0]?.filas.map((fila) => [fila.icono, fila.titulo, fila.detalle, fila.monto])).toEqual([
      ['🥦', 'Súper Chedraui', 'Súper', '−$1,200'],
      ['🏦', 'Sofi te pagó', 'Cobro', '+$450'],
    ]);
  });

  it('una tarjeta dice cuánto debes y sus días; una persona que te debe lo dice', () => {
    const azul = cuentas.find((cuenta) => cuenta.id === 'c-azul');
    const sofi = cuentas.find((cuenta) => cuenta.id === 'c-sofi');
    if (azul === undefined || sofi === undefined) {
      throw new TypeError('faltan cuentas');
    }
    expect(detalleDeCuenta({ ...azul, tipo: 'tarjeta' }, [], '2026-12-19')).toMatchObject({
      etiqueta: 'Debes',
      cifra: '$4,200',
      datos: [
        { etiqueta: 'Día de corte', valor: 'Cada 3' },
        { etiqueta: 'Día límite', valor: 'Cada 23' },
      ],
      dias: [],
    });
    expect(detalleDeCuenta({ ...sofi, tipo: 'persona' }, [], '2026-12-19')).toMatchObject({ etiqueta: 'Te debe', cifra: '$450', vacio: 'Aquí verás lo que le prestas a Sofi y lo que te presta.' });
  });

  it('pide los movimientos de la cuenta y una cuenta de la app no existe para ti', async () => {
    const conexion = api({ 'GET /cuentas': { ok: true, datos: CUENTAS_EN_JSON } });
    await leerCuentaConMovimientos(conexion.enviar, 'c-bbva');
    expect(conexion.pedidos.map((pedido) => pedido.ruta)).toContain('/movimientos?cuentaId=c-bbva&limite=50');
    expect(await leerCuenta(conexion.enviar, 'c-capital')).toEqual({ tipo: 'no_existe' });
  });
});

describe('guardar cuentas', () => {
  it('crea la cuenta y luego su saldo inicial en centavos con su clave', async () => {
    const conexion = api();
    const resultado = await crearCuenta(conexion.enviar, { tipo: 'tarjeta', nombre: 'Azul', icono: null, diaDeCorte: 3, diaLimite: 23, saldoInicial: centavos(-420000n) }, 'k1');
    expect(resultado).toEqual({ tipo: 'listo', id: 'nueva', avisoDelSaldo: null });
    expect(conexion.pedidos).toEqual([
      { metodo: 'POST', ruta: '/cuentas', cuerpo: { nombre: 'Azul', tipo: 'tarjeta', icono: null, diaDeCorte: 3, diaLimite: 23 } },
      { metodo: 'POST', ruta: '/saldo-inicial', clave: 'k1-saldo', cuerpo: { fecha: null, saldos: [{ cuentaId: 'nueva', montoCentavos: '-420000' }] } },
    ]);
  });

  it('sin saldo no registra saldo inicial, y un nombre repetido se explica', async () => {
    const conexion = api();
    await crearCuenta(conexion.enviar, { tipo: 'ingreso', nombre: 'Sueldo', icono: '💼', diaDeCorte: null, diaLimite: null, saldoInicial: centavos(0n) }, 'k1');
    expect(conexion.pedidos).toHaveLength(1);
    const repetido = api({ 'POST /cuentas': { ok: false, codigo: 'NOMBRE_REPETIDO', mensaje: null } });
    expect(await crearCuenta(repetido.enviar, { tipo: 'efectivo', nombre: 'BBVA', icono: null, diaDeCorte: null, diaLimite: null, saldoInicial: centavos(0n) }, 'k1')).toEqual({
      tipo: 'error',
      mensaje: 'Ya tienes una cuenta con ese nombre.',
    });
  });

  it('si el saldo inicial falla la cuenta queda creada y avisa que falta su saldo', async () => {
    const conexion = api({ 'POST /saldo-inicial': { ok: false, codigo: 'SIN_CONEXION', mensaje: null } });
    const resultado = await crearCuenta(conexion.enviar, { tipo: 'efectivo', nombre: 'BBVA', icono: null, diaDeCorte: null, diaLimite: null, saldoInicial: centavos(100n) }, 'k1');
    expect(resultado).toMatchObject({ tipo: 'listo', id: 'nueva' });
    expect(resultado.tipo === 'listo' && resultado.avisoDelSaldo).toContain('Creamos BBVA, pero no pudimos guardar su saldo.');
  });

  it('editar cambia nombre e ícono y, en tarjeta, sus días', async () => {
    const conexion = api();
    expect(await guardarCambios(conexion.enviar, 'c-azul', { nombre: 'Azul BBVA', icono: '💳', dias: { diaDeCorte: 5, diaLimite: 25 } })).toEqual({ tipo: 'listo' });
    expect(conexion.pedidos).toEqual([
      { metodo: 'PATCH', ruta: '/cuentas/c-azul', cuerpo: { nombre: 'Azul BBVA', icono: '💳' } },
      { metodo: 'PUT', ruta: '/tarjetas/c-azul/dias', cuerpo: { diaDeCorte: 5, diaLimite: 25 } },
    ]);
  });

  it('eliminar una cuenta con movimientos avisa para ofrecer archivarla', async () => {
    const conexion = api({ 'DELETE /cuentas/c-bbva': { ok: false, codigo: 'TIENE_MOVIMIENTOS', mensaje: null } });
    expect(await eliminarCuenta(conexion.enviar, 'c-bbva')).toEqual({ tipo: 'tiene_movimientos' });
    expect(await archivarCuenta(conexion.enviar, 'c-bbva')).toEqual({ tipo: 'listo' });
    expect(conexion.pedidos.at(-1)).toEqual({ metodo: 'PATCH', ruta: '/cuentas/c-bbva', cuerpo: { archivado: true } });
  });
});

describe('cuentas archivadas', () => {
  it('pide las cuentas con archivadas, deja solo las archivadas propias, y reactivar manda archivado false', async () => {
    const conexion = api({ 'GET /cuentas?incluirArchivados=true': { ok: true, datos: CUENTAS_EN_JSON } });
    const lectura = await leerCuentasArchivadas(conexion.enviar);
    expect(lectura.tipo === 'listo' && lectura.datos.map((cuenta) => cuenta.id)).toEqual(['c-vieja']);
    await reactivarCuenta(conexion.enviar, 'c-vieja');
    expect(conexion.pedidos.at(-1)).toEqual({ metodo: 'PATCH', ruta: '/cuentas/c-vieja', cuerpo: { archivado: false } });
  });
});
