import { describe, expect, it } from 'vitest';
import type { DemoParaPasar } from '../esquemas/demo-para-pasar';
import { POR_REPARTIR } from './onboarding';
import type { PedidoALaApi, RespuestaDeApi } from '@/compartido/api/contrato';
import { pasarDemo } from './pasar-demo';

const demo: DemoParaPasar = {
  periodo: { nombre: 'Diciembre 2026', inicia: '2026-12-01', termina: '2026-12-31' },
  cuentas: [
    { id: 'c1', tipo: 'efectivo', nombre: 'BBVA débito', diaDeCorte: null, diaLimite: null, saldoInicial: '1250000' },
    { id: 'c2', tipo: 'tarjeta', nombre: 'BBVA Azul', diaDeCorte: 3, diaLimite: 23, saldoInicial: '-420000' },
    { id: 'p1', tipo: 'persona', nombre: 'Ian', diaDeCorte: null, diaLimite: null, saldoInicial: '0' },
  ],
  categorias: [{ id: 'k1', nombre: 'Comida', color: 'durazno', icono: '🍜' }],
  sobres: [{ id: 's1', nombre: 'Salidas', tipo: 'gasto', meta: '300000', asignado: '300000' }],
  pagos: [
    {
      id: 'g1',
      cuentaId: 'c1',
      descripcion: 'Cena',
      fecha: '2026-12-14',
      partes: [
        { tipo: 'gasto', monto: '30000', sobreId: 's1', categoriaId: 'k1', nota: 'Tacos' },
        { tipo: 'prestamo', monto: '25000', sobreId: POR_REPARTIR, personaId: 'p1', nota: '' },
      ],
    },
  ],
};

function apiFalsa(fallaEn: string | null = null) {
  const pedidos: PedidoALaApi[] = [];
  let contador = 0;
  const enviar = (pedido: PedidoALaApi): Promise<RespuestaDeApi> => {
    pedidos.push(pedido);
    if (pedido.ruta === fallaEn) {
      return Promise.resolve({ ok: false, codigo: 'SIN_CONEXION', mensaje: null });
    }
    if (pedido.metodo === 'GET') {
      return Promise.resolve({ ok: true, datos: [{ sobre: { id: 'real-pr', tipo: 'por_repartir' }, estado: { tipo: 'por_repartir', saldo: '925000' } }] });
    }
    contador += 1;
    return Promise.resolve({ ok: true, datos: { id: `real-${String(contador)}` } });
  };
  return { enviar, pedidos };
}

describe('pasarDemo', () => {
  it('pasa todo en orden: cuenta, periodo, cuentas, saldos, categorías, sobres, dinero y movimientos', async () => {
    const { enviar, pedidos } = apiFalsa();

    const resultado = await pasarDemo(demo, enviar);

    expect(pedidos.map((pedido) => `${pedido.metodo} ${pedido.ruta.split('?')[0] ?? ''}`)).toEqual([
      'POST /inicio',
      'POST /periodos',
      'POST /cuentas',
      'POST /cuentas',
      'POST /cuentas',
      'POST /saldo-inicial',
      'POST /categorias',
      'POST /sobres',
      'POST /asignaciones',
      'GET /sobres',
      'POST /pagos',
      'GET /sobres',
    ]);
    expect(resultado).toEqual({ tipo: 'listo', porRepartir: '925000', conteo: { cuentas: 3, sobres: 1, categorias: 1, movimientos: 1 } });
  });

  it('los saldos iniciales usan los ids reales y dejan fuera las cuentas en cero', async () => {
    const { enviar, pedidos } = apiFalsa();
    await pasarDemo(demo, enviar);

    expect(pedidos.find((pedido) => pedido.ruta === '/saldo-inicial')?.cuerpo).toEqual({
      fecha: '2026-12-01',
      saldos: [
        { cuentaId: 'real-3', montoCentavos: '1250000' },
        { cuentaId: 'real-4', montoCentavos: '-420000' },
      ],
    });
  });

  it('el movimiento manda cada parte con su nota y el préstamo sale del Por repartir real', async () => {
    const { enviar, pedidos } = apiFalsa();
    await pasarDemo(demo, enviar);

    expect(pedidos.find((pedido) => pedido.ruta === '/pagos')).toMatchObject({
      clave: 'demo-pago-g1',
      cuerpo: {
        cuentaOrigenId: 'real-3',
        montoCentavos: '55000',
        partes: [
          { tipo: 'gasto', montoCentavos: '30000', sobreId: 'real-8', categoriaId: 'real-7', notas: 'Tacos' },
          { tipo: 'prestamo', montoCentavos: '25000', sobreId: 'real-pr', cuentaPersonaId: 'real-5', notas: '' },
        ],
      },
    });
  });

  it('la categoría lleva su color y su ícono', async () => {
    const { enviar, pedidos } = apiFalsa();
    await pasarDemo(demo, enviar);

    expect(pedidos.find((pedido) => pedido.ruta === '/categorias')?.cuerpo).toEqual({ nombre: 'Comida', color: 'durazno', icono: '🍜' });
  });

  it('si algo falla se detiene, dice qué faltó y recuerda lo que ya pasó', async () => {
    const { enviar } = apiFalsa('/sobres');

    const resultado = await pasarDemo(demo, enviar);

    expect(resultado).toMatchObject({
      tipo: 'fallo',
      pendiente: 'Sobre Salidas',
      mensaje: 'No pudimos conectar con el servidor. Revisa tu internet.',
      hechos: { periodo: 'real-2', c1: 'real-3', k1: 'real-7' },
    });
  });

  it('al reintentar no vuelve a crear lo que ya pasó', async () => {
    const { enviar, pedidos } = apiFalsa();

    await pasarDemo(demo, enviar, { inicio: 'hecho', periodo: 'r-p', c1: 'r-c1', c2: 'r-c2', p1: 'r-p1', 'saldo-inicial': 'hecho', k1: 'r-k1' });

    expect(pedidos.filter((pedido) => pedido.metodo === 'POST').map((pedido) => pedido.ruta)).toEqual(['/inicio', '/sobres', '/asignaciones', '/pagos']);
  });
});
