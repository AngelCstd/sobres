import { type Centavos, centavos } from './dinero.js';
import { diasEntre } from './fechas.js';
import type { ClasePresupuesto } from './presupuesto.js';

export const PORCENTAJE_SOBRE_POR_ACABARSE = 10n;
export const DIAS_DE_AVISO_DE_TARJETA = 7;
export const TIPOS_DE_CUENTA_QUE_CUENTAN_COMO_ENTRADA = ['ingreso'] as const;

export type EstadoDelPeriodo = 'por_empezar' | 'en_curso' | 'terminado' | 'cerrado';

export interface SituacionDelPeriodo {
  readonly estado: EstadoDelPeriodo;
  readonly diasQueQuedan: number;
}

export function situacionDelPeriodo(
  periodo: { readonly inicia: string; readonly termina: string; readonly cerrado: boolean },
  hoy: string,
): SituacionDelPeriodo {
  if (periodo.cerrado) {
    return { estado: 'cerrado', diasQueQuedan: 0 };
  }
  if (hoy > periodo.termina) {
    return { estado: 'terminado', diasQueQuedan: 0 };
  }
  return { estado: hoy < periodo.inicia ? 'por_empezar' : 'en_curso', diasQueQuedan: diasEntre(hoy, periodo.termina) };
}

export interface SaldoDeCuenta {
  readonly tipo: string;
  readonly saldo: Centavos;
  readonly oculta?: boolean;
}

export interface DineroQueTienes {
  readonly efectivoYDebito: Centavos;
  readonly deudaDeTarjetas: Centavos;
  readonly tienes: Centavos;
  readonly enCuentasOcultas: Centavos;
}

function netoDe(cuentas: readonly SaldoDeCuenta[]): { efectivo: bigint; deuda: bigint } {
  const efectivo = cuentas.filter((cuenta) => cuenta.tipo === 'efectivo').reduce<bigint>((suma, cuenta) => suma + cuenta.saldo, 0n);
  const deuda = cuentas
    .filter((cuenta) => cuenta.tipo === 'tarjeta' && cuenta.saldo < 0n)
    .reduce<bigint>((suma, cuenta) => suma - cuenta.saldo, 0n);
  return { efectivo, deuda };
}

export function dineroQueTienes(cuentas: readonly SaldoDeCuenta[]): DineroQueTienes {
  const visibles = netoDe(cuentas.filter((cuenta) => cuenta.oculta !== true));
  const ocultas = netoDe(cuentas.filter((cuenta) => cuenta.oculta === true));
  return {
    efectivoYDebito: centavos(visibles.efectivo),
    deudaDeTarjetas: centavos(visibles.deuda),
    tienes: centavos(visibles.efectivo - visibles.deuda),
    enCuentasOcultas: centavos(ocultas.efectivo - ocultas.deuda),
  };
}

export interface SobreParaAviso {
  readonly sobreId: string;
  readonly nombre: string;
  readonly tipo: 'gasto' | 'ahorro';
  readonly asignado: Centavos;
  readonly disponible: Centavos;
}

export interface TarjetaParaAviso {
  readonly cuentaId: string;
  readonly nombre: string;
  readonly fechaLimite: string;
  readonly diasQueQuedan: number;
  readonly debes: Centavos;
  readonly apartado: Centavos;
}

export interface PersonaParaAviso {
  readonly cuentaId: string;
  readonly nombre: string;
  readonly saldo: Centavos;
}

export type Aviso =
  | { readonly tipo: 'sobre_en_negativo'; readonly sobreId: string; readonly nombre: string; readonly disponible: Centavos }
  | ({ readonly tipo: 'pago_de_tarjeta' } & TarjetaParaAviso)
  | {
      readonly tipo: 'sobre_por_acabarse';
      readonly sobreId: string;
      readonly nombre: string;
      readonly disponible: Centavos;
      readonly asignado: Centavos;
    }
  | { readonly tipo: 'te_deben'; readonly cuentaId: string; readonly nombre: string; readonly monto: Centavos };

function comparar(a: bigint, b: bigint): number {
  if (a === b) {
    return 0;
  }
  return a < b ? -1 : 1;
}

function estaPorAcabarse(sobre: SobreParaAviso): boolean {
  return (
    sobre.tipo === 'gasto' &&
    sobre.asignado > 0n &&
    sobre.disponible >= 0n &&
    sobre.disponible * 100n <= sobre.asignado * PORCENTAJE_SOBRE_POR_ACABARSE
  );
}

function tarjetaPorPagar(tarjeta: TarjetaParaAviso): boolean {
  return tarjeta.diasQueQuedan <= DIAS_DE_AVISO_DE_TARJETA && tarjeta.debes > 0n && tarjeta.apartado < tarjeta.debes;
}

export function avisosDelInicio(datos: {
  readonly sobres: readonly SobreParaAviso[];
  readonly tarjetas: readonly TarjetaParaAviso[];
  readonly personas: readonly PersonaParaAviso[];
}): Aviso[] {
  const enNegativo = datos.sobres
    .filter((sobre) => sobre.tipo === 'gasto' && sobre.disponible < 0n)
    .sort((a, b) => comparar(a.disponible, b.disponible))
    .map((sobre): Aviso => ({ tipo: 'sobre_en_negativo', sobreId: sobre.sobreId, nombre: sobre.nombre, disponible: sobre.disponible }));
  const tarjetas = datos.tarjetas
    .filter(tarjetaPorPagar)
    .sort((a, b) => a.diasQueQuedan - b.diasQueQuedan)
    .map((tarjeta): Aviso => ({ tipo: 'pago_de_tarjeta', ...tarjeta }));
  const porAcabarse = datos.sobres
    .filter(estaPorAcabarse)
    .sort((a, b) => comparar(a.disponible * b.asignado, b.disponible * a.asignado))
    .map(
      (sobre): Aviso => ({
        tipo: 'sobre_por_acabarse',
        sobreId: sobre.sobreId,
        nombre: sobre.nombre,
        disponible: sobre.disponible,
        asignado: sobre.asignado,
      }),
    );
  const teDeben = datos.personas
    .filter((persona) => persona.saldo > 0n)
    .sort((a, b) => comparar(b.saldo, a.saldo))
    .map((persona): Aviso => ({ tipo: 'te_deben', cuentaId: persona.cuentaId, nombre: persona.nombre, monto: persona.saldo }));
  return [...enNegativo, ...tarjetas, ...porAcabarse, ...teDeben];
}

export interface LineaDeTransaccion {
  readonly cuentaId: string;
  readonly nombre: string;
  readonly tipo: string;
  readonly esSistema: boolean;
  readonly color: string | null;
  readonly icono: string | null;
  readonly monto: Centavos;
}

export interface TransaccionReciente {
  readonly transaccionId: string;
  readonly fecha: string;
  readonly descripcion: string;
  readonly clase: string;
  readonly lineas: readonly LineaDeTransaccion[];
}

export interface MovimientoReciente {
  readonly transaccionId: string;
  readonly fecha: string;
  readonly descripcion: string;
  readonly clase: string;
  readonly monto: Centavos;
  readonly cuenta: { readonly id: string; readonly nombre: string; readonly tipo: string } | null;
  readonly categoria: {
    readonly id: string;
    readonly nombre: string;
    readonly color: string | null;
    readonly icono: string | null;
  } | null;
}

const TIPOS_DE_CUENTA_PROPIA: ReadonlySet<string> = new Set(['efectivo', 'tarjeta']);

function absoluto(monto: bigint): bigint {
  return monto < 0n ? -monto : monto;
}

function laMayor(lineas: readonly LineaDeTransaccion[]): LineaDeTransaccion | null {
  return lineas.reduce<LineaDeTransaccion | null>(
    (mayor, linea) => (mayor === null || absoluto(linea.monto) > absoluto(mayor.monto) ? linea : mayor),
    null,
  );
}

function cuentaYMonto(propias: readonly LineaDeTransaccion[]): { cuenta: LineaDeTransaccion | null; monto: bigint } {
  const neto = propias.reduce<bigint>((suma, linea) => suma + linea.monto, 0n);
  if (neto !== 0n || propias.length === 0) {
    return { cuenta: laMayor(propias), monto: neto };
  }
  const origen = propias.find((linea) => linea.monto < 0n) ?? null;
  const entrada = propias.filter((linea) => linea.monto > 0n).reduce<bigint>((suma, linea) => suma + linea.monto, 0n);
  return { cuenta: origen, monto: entrada };
}

export function movimientoReciente(transaccion: TransaccionReciente): MovimientoReciente {
  const { cuenta, monto } = cuentaYMonto(transaccion.lineas.filter((linea) => TIPOS_DE_CUENTA_PROPIA.has(linea.tipo)));
  const categoria = laMayor(transaccion.lineas.filter((linea) => linea.tipo === 'gasto'));
  return {
    transaccionId: transaccion.transaccionId,
    fecha: transaccion.fecha,
    descripcion: transaccion.descripcion,
    clase: transaccion.clase,
    monto: centavos(monto),
    cuenta: cuenta === null ? null : { id: cuenta.cuentaId, nombre: cuenta.nombre, tipo: cuenta.tipo },
    categoria:
      categoria === null || categoria.esSistema
        ? null
        : { id: categoria.cuentaId, nombre: categoria.nombre, color: categoria.color, icono: categoria.icono },
  };
}

export interface LineaDeSobreDelPeriodo {
  readonly sobreId: string;
  readonly periodoId: string;
  readonly clase: ClasePresupuesto;
  readonly monto: Centavos;
}

export interface SobreDelResumen {
  readonly id: string;
  readonly nombre: string;
  readonly tipo: string;
}

export interface CategoriaDelResumen {
  readonly id: string;
  readonly nombre: string;
  readonly sinCategoria: boolean;
  readonly color: string | null;
  readonly icono: string | null;
  readonly gastado: Centavos;
}

export interface GastoPorSobre {
  readonly sobreId: string;
  readonly nombre: string;
  readonly gastado: Centavos;
}

export interface GastoPorCategoria {
  readonly categoriaId: string | null;
  readonly nombre: string;
  readonly color: string | null;
  readonly icono: string | null;
  readonly gastado: Centavos;
}

export interface GastoDelPeriodo {
  readonly gastaste: Centavos;
  readonly porSobre: GastoPorSobre[];
  readonly porCategoria: GastoPorCategoria[];
}

const TIPOS_DE_SOBRE_QUE_GASTAN: ReadonlySet<string> = new Set(['gasto', 'ahorro']);
export const NOMBRE_DE_SIN_CATEGORIA = 'Sin categoría';

export function gastoDelPeriodo(datos: {
  readonly periodoId: string;
  readonly sobres: readonly SobreDelResumen[];
  readonly lineas: readonly LineaDeSobreDelPeriodo[];
  readonly categorias: readonly CategoriaDelResumen[];
}): GastoDelPeriodo {
  const gastadoEn = (sobreId: string): bigint =>
    -datos.lineas
      .filter((linea) => linea.sobreId === sobreId && linea.periodoId === datos.periodoId && linea.clase === 'gasto')
      .reduce<bigint>((suma, linea) => suma + linea.monto, 0n);
  const todos = datos.sobres
    .filter((sobre) => TIPOS_DE_SOBRE_QUE_GASTAN.has(sobre.tipo))
    .map((sobre) => ({ sobreId: sobre.id, nombre: sobre.nombre, gastado: centavos(gastadoEn(sobre.id)) }));
  const gastaste = todos.reduce<bigint>((suma, sobre) => suma + sobre.gastado, 0n);
  return {
    gastaste: centavos(gastaste),
    porSobre: todos.filter((sobre) => sobre.gastado > 0n).sort((a, b) => comparar(b.gastado, a.gastado)),
    porCategoria: datos.categorias
      .filter((categoria) => categoria.gastado > 0n)
      .sort((a, b) => comparar(b.gastado, a.gastado))
      .map((categoria) => ({
        categoriaId: categoria.sinCategoria ? null : categoria.id,
        nombre: categoria.sinCategoria ? NOMBRE_DE_SIN_CATEGORIA : categoria.nombre,
        color: categoria.color,
        icono: categoria.icono,
        gastado: categoria.gastado,
      })),
  };
}
