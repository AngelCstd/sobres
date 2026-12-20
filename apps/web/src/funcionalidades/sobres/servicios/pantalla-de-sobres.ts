import { type Centavos, centavos, negar } from '@presupuestos/dominio/dinero';
import { esColorDeCategoria } from '@presupuestos/dominio/categorias';
import { montoCorto } from '@/compartido/formato/montos';
import type { Tono } from '@/compartido/ui/tonos';
import type { SobreLeido, TarjetaLeida } from '../esquemas/sobres';
import { porcentaje } from './porcentajes';

export type Barra = { readonly metiste: string; readonly gastaste: string };

export type FilaDeSobre = {
  readonly id: string;
  readonly nombre: string;
  readonly descripcion?: string | null;
  readonly icono: string;
  readonly tono: Tono | null;
  readonly detalle: string;
  readonly monto: string;
  readonly etiquetaDelMonto: string | null;
  readonly bajo: boolean;
  readonly barra: Barra;
  readonly faltaMeter: string | null;
};

export type FilaDeTarjeta = { readonly id: string; readonly nombre: string; readonly detalle: string; readonly monto: string };

export type PantallaDeSobres = {
  readonly sinSobre: Centavos;
  readonly sinSobreTexto: string;
  readonly paraGastar: readonly FilaDeSobre[];
  readonly paraAhorrar: readonly FilaDeSobre[];
  readonly tarjetas: readonly FilaDeTarjeta[];
  readonly vacia: boolean;
};

export const ICONO_DE_SOBRE = '✉️';

function tonoDe(color: string | null): Tono | null {
  return color !== null && esColorDeCategoria(color) ? color : null;
}

export function quedaPoco(disponible: Centavos, asignado: Centavos): boolean {
  return asignado > 0n && disponible * 10n < asignado;
}

function filaDeGasto({ sobre, estado }: SobreLeido): FilaDeSobre {
  const meta = sobre.montoObjetivo > 0n ? sobre.montoObjetivo : estado.asignado;
  const nada = estado.asignado === 0n;
  return {
    id: sobre.id,
    nombre: sobre.nombre,
    descripcion: sobre.descripcion,
    icono: sobre.icono ?? ICONO_DE_SOBRE,
    tono: tonoDe(sobre.color),
    detalle: nada
      ? `Meta ${montoCorto(sobre.montoObjetivo)} · aún no metes nada`
      : `Meta ${montoCorto(sobre.montoObjetivo)} · metiste ${montoCorto(estado.asignado)} · gastaste ${montoCorto(estado.gastado)}`,
    monto: nada ? 'Sin dinero' : montoCorto(estado.disponible),
    etiquetaDelMonto: nada ? null : 'libre',
    bajo: estado.disponible < 0n || quedaPoco(estado.disponible, estado.asignado),
    barra: { metiste: porcentaje(estado.asignado, meta), gastaste: porcentaje(estado.gastado, meta) },
    faltaMeter: estado.falta > 0n ? `Faltan ${montoCorto(estado.falta)} por meter` : null,
  };
}

function filaDeAhorro({ sobre, estado }: SobreLeido): FilaDeSobre {
  const meta = sobre.montoObjetivo;
  const completo = estado.falta <= 0n;
  return {
    id: sobre.id,
    nombre: sobre.nombre,
    descripcion: sobre.descripcion,
    icono: sobre.icono ?? ICONO_DE_SOBRE,
    tono: tonoDe(sobre.color),
    detalle: `Este periodo ${montoCorto(estado.aportadoEstePeriodo)} de ${montoCorto(meta)}${completo ? ' ✓' : ` · faltan ${montoCorto(estado.falta)}`}`,
    monto: montoCorto(estado.acumulado),
    etiquetaDelMonto: 'ahorrado',
    bajo: false,
    barra: { metiste: porcentaje(estado.aportadoEstePeriodo, meta), gastaste: '0' },
    faltaMeter: null,
  };
}

function filaDeTarjeta({ sobre, estado }: SobreLeido, tarjetas: readonly TarjetaLeida[]): FilaDeTarjeta {
  const tarjeta = tarjetas.find((cuenta) => cuenta.id === sobre.cuentaTarjetaId);
  const debes = tarjeta === undefined || tarjeta.saldo >= 0n ? null : negar(tarjeta.saldo);
  return {
    id: sobre.id,
    nombre: sobre.nombre,
    detalle: debes === null ? 'No debes nada' : `Debes ${montoCorto(debes)} del corte`,
    monto: debes === null ? montoCorto(estado.saldo) : `${montoCorto(estado.saldo)} de ${montoCorto(debes)}`,
  };
}

export function pantallaDeSobres(sobres: readonly SobreLeido[], tarjetas: readonly TarjetaLeida[]): PantallaDeSobres {
  const sinSobre = sobres.find((fila) => fila.sobre.tipo === 'por_repartir')?.estado.saldo ?? centavos(0n);
  const paraGastar = sobres.filter((fila) => fila.sobre.tipo === 'gasto').map(filaDeGasto);
  const paraAhorrar = sobres.filter((fila) => fila.sobre.tipo === 'ahorro').map(filaDeAhorro);
  return {
    sinSobre,
    sinSobreTexto: montoCorto(sinSobre),
    paraGastar,
    paraAhorrar,
    tarjetas: sobres.filter((fila) => fila.sobre.tipo === 'pago_tarjeta').map((fila) => filaDeTarjeta(fila, tarjetas)),
    vacia: paraGastar.length === 0 && paraAhorrar.length === 0,
  };
}
