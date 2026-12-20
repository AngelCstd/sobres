import { z } from 'zod';
import type { DemoParaPasar } from '../esquemas/demo-para-pasar';
import type { EnviarALaApi, PedidoALaApi } from '@/compartido/api/contrato';
import { POR_REPARTIR } from './onboarding';

export type Hechos = Readonly<Record<string, string>>;

export type ResultadoDePasar =
  | {
      readonly tipo: 'listo';
      readonly porRepartir: string;
      readonly conteo: { readonly cuentas: number; readonly sobres: number; readonly categorias: number; readonly movimientos: number };
    }
  | { readonly tipo: 'fallo'; readonly hechos: Hechos; readonly pendiente: string; readonly mensaje: string };

type Tarea = {
  readonly clave: string;
  readonly titulo: string;
  readonly hacer: (ids: Hechos) => Promise<string>;
};

class FalloDeLaApi extends Error {
  constructor(
    readonly codigo: string | null,
    mensaje: string | null,
  ) {
    super(mensaje ?? '');
  }
}

const conId = z.object({ id: z.string() });
const listaDeSobres = z.array(z.object({ sobre: z.object({ id: z.string(), tipo: z.string() }), estado: z.object({ saldo: z.string().optional() }) }));

function mensajeDe(codigo: string | null, mensaje: string | null): string {
  switch (codigo) {
    case 'SIN_CONEXION':
      return 'No pudimos conectar con el servidor. Revisa tu internet.';
    case 'HAY_UN_PERIODO_ABIERTO':
      return 'Tu cuenta ya tiene un periodo abierto. Ciérralo antes de pasar el demo.';
    case 'NOMBRE_REPETIDO':
      return 'En tu cuenta ya hay algo con ese nombre.';
    case 'NO_AUTENTICADO':
      return 'Tu sesión se cerró. Vuelve a entrar e inténtalo otra vez.';
    default:
      return mensaje ?? 'Algo falló del otro lado. Inténtalo otra vez.';
  }
}

function idReal(ids: Hechos, demoId: string): string {
  const real = ids[demoId];
  if (real === undefined) {
    throw new FalloDeLaApi(null, 'Falta algo que este movimiento necesita.');
  }
  return real;
}

async function pedir(enviar: EnviarALaApi, pedido: PedidoALaApi): Promise<unknown> {
  const respuesta = await enviar(pedido);
  if (!respuesta.ok) {
    throw new FalloDeLaApi(respuesta.codigo, respuesta.mensaje);
  }
  return respuesta.datos;
}

async function crear(enviar: EnviarALaApi, ruta: string, cuerpo: unknown): Promise<string> {
  return conId.parse(await pedir(enviar, { metodo: 'POST', ruta, cuerpo })).id;
}

async function sobresDelPeriodo(enviar: EnviarALaApi, periodoId: string) {
  return listaDeSobres.parse(await pedir(enviar, { metodo: 'GET', ruta: `/sobres?periodoId=${encodeURIComponent(periodoId)}` }));
}

function tareasDe(demo: DemoParaPasar, enviar: EnviarALaApi): readonly Tarea[] {
  const fecha = demo.periodo.inicia;
  const conSaldo = demo.cuentas.filter((cuenta) => cuenta.saldoInicial !== '0');
  return [
    {
      clave: 'inicio',
      titulo: 'Tu cuenta',
      hacer: async () => {
        await pedir(enviar, { metodo: 'POST', ruta: '/inicio' });
        return 'hecho';
      },
    },
    { clave: 'periodo', titulo: `Periodo ${demo.periodo.nombre}`, hacer: () => crear(enviar, '/periodos', demo.periodo) },
    ...demo.cuentas.map((cuenta) => ({
      clave: cuenta.id,
      titulo: `Cuenta ${cuenta.nombre}`,
      hacer: () =>
        crear(enviar, '/cuentas', { nombre: cuenta.nombre, tipo: cuenta.tipo, diaDeCorte: cuenta.diaDeCorte, diaLimite: cuenta.diaLimite }),
    })),
    ...(conSaldo.length === 0
      ? []
      : [
          {
            clave: 'saldo-inicial',
            titulo: 'Saldos de tus cuentas',
            hacer: async (ids: Hechos) => {
              await pedir(enviar, {
                metodo: 'POST',
                ruta: '/saldo-inicial',
                clave: `demo-saldo-${idReal(ids, 'periodo')}`,
                cuerpo: { fecha, saldos: conSaldo.map((cuenta) => ({ cuentaId: idReal(ids, cuenta.id), montoCentavos: cuenta.saldoInicial })) },
              });
              return 'hecho';
            },
          },
        ]),
    ...demo.categorias.map((categoria) => ({
      clave: categoria.id,
      titulo: `Categoría ${categoria.nombre}`,
      hacer: () => crear(enviar, '/categorias', { nombre: categoria.nombre, color: categoria.color, icono: categoria.icono }),
    })),
    ...demo.sobres.flatMap((sobre) => [
      {
        clave: sobre.id,
        titulo: `Sobre ${sobre.nombre}`,
        hacer: () => crear(enviar, '/sobres', { nombre: sobre.nombre, tipo: sobre.tipo, metaCentavos: sobre.meta }),
      },
      ...(sobre.asignado === '0'
        ? []
        : [
            {
              clave: `asignar-${sobre.id}`,
              titulo: `Dinero para ${sobre.nombre}`,
              hacer: async (ids: Hechos) => {
                await pedir(enviar, {
                  metodo: 'POST',
                  ruta: '/asignaciones',
                  clave: `demo-asignar-${sobre.id}`,
                  cuerpo: { sobreId: idReal(ids, sobre.id), montoCentavos: sobre.asignado, fecha },
                });
                return 'hecho';
              },
            },
          ]),
    ]),
    ...(demo.pagos.some((pago) => pago.partes.some((parte) => parte.sobreId === POR_REPARTIR))
      ? [
          {
            clave: POR_REPARTIR,
            titulo: 'Por repartir',
            hacer: async (ids: Hechos) => {
              const sobres = await sobresDelPeriodo(enviar, idReal(ids, 'periodo'));
              const porRepartir = sobres.find((fila) => fila.sobre.tipo === 'por_repartir');
              if (porRepartir === undefined) {
                throw new FalloDeLaApi(null, 'No encontramos tu sobre Por repartir.');
              }
              return porRepartir.sobre.id;
            },
          },
        ]
      : []),
    ...demo.pagos.map((pago) => ({
      clave: pago.id,
      titulo: pago.descripcion,
      hacer: async (ids: Hechos) => {
        const total = pago.partes.reduce<bigint>((suma, parte) => suma + BigInt(parte.monto), 0n);
        await pedir(enviar, {
          metodo: 'POST',
          ruta: '/pagos',
          clave: `demo-pago-${pago.id}`,
          cuerpo: {
            cuentaOrigenId: idReal(ids, pago.cuentaId),
            montoCentavos: String(total),
            fecha: pago.fecha,
            descripcion: pago.descripcion,
            notas: null,
            partes: pago.partes.map((parte) =>
              parte.tipo === 'gasto'
                ? {
                    tipo: 'gasto',
                    montoCentavos: parte.monto,
                    sobreId: idReal(ids, parte.sobreId),
                    ...(parte.categoriaId === null ? {} : { categoriaId: idReal(ids, parte.categoriaId) }),
                    notas: parte.nota,
                  }
                : {
                    tipo: 'prestamo',
                    montoCentavos: parte.monto,
                    sobreId: idReal(ids, parte.sobreId),
                    cuentaPersonaId: idReal(ids, parte.personaId),
                    notas: parte.nota,
                  },
            ),
          },
        });
        return 'hecho';
      },
    })),
  ];
}

async function saldoPorRepartir(enviar: EnviarALaApi, ids: Hechos): Promise<string> {
  try {
    const sobres = await sobresDelPeriodo(enviar, idReal(ids, 'periodo'));
    return sobres.find((fila) => fila.sobre.tipo === 'por_repartir')?.estado.saldo ?? '0';
  } catch {
    return '0';
  }
}

export async function pasarDemo(demo: DemoParaPasar, enviar: EnviarALaApi, previos: Hechos = {}): Promise<ResultadoDePasar> {
  const ids: Record<string, string> = { ...previos };
  for (const tarea of tareasDe(demo, enviar)) {
    if (ids[tarea.clave] !== undefined && tarea.clave !== 'inicio' && tarea.clave !== POR_REPARTIR) {
      continue;
    }
    try {
      ids[tarea.clave] = await tarea.hacer(ids);
    } catch (error) {
      const fallo = error instanceof FalloDeLaApi ? mensajeDe(error.codigo, error.message === '' ? null : error.message) : mensajeDe(null, null);
      return { tipo: 'fallo', hechos: ids, pendiente: tarea.titulo, mensaje: fallo };
    }
  }
  const porRepartir = await saldoPorRepartir(enviar, ids);
  return {
    tipo: 'listo',
    porRepartir,
    conteo: { cuentas: demo.cuentas.length, sobres: demo.sobres.length, categorias: demo.categorias.length, movimientos: demo.pagos.length },
  };
}
