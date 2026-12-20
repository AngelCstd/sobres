import { type Centavos, negar } from '@presupuestos/dominio/dinero';
import { montoCorto } from '@/compartido/formato/montos';
import { esColorDeCategoria } from '@presupuestos/dominio/categorias';
import type { EnviarALaApi } from '@/compartido/api/contrato';
import type { CatalogoDelPago, OpcionDelCatalogo } from '@/funcionalidades/onboarding/servicios/catalogo-del-pago';
import {
  type CategoriaLeida,
  type CuentaLeida,
  esquemaDeCategorias,
  esquemaDeCuentas,
  esquemaDelPeriodo,
  esquemaDeSobres,
  type PeriodoDelRegistro,
  type SobreLeido,
} from '../esquemas/catalogo';

export interface CatalogoDeRegistro extends CatalogoDelPago {
  readonly periodo: PeriodoDelRegistro;
  readonly fuentes: readonly OpcionDelCatalogo[];
  readonly efectivo: readonly OpcionDelCatalogo[];
  readonly porRepartirId: string | null;
  readonly porRepartir: Centavos | null;
}

export type LecturaDelCatalogo =
  | { readonly tipo: 'listo'; readonly catalogo: CatalogoDeRegistro }
  | { readonly tipo: 'sin_periodo' }
  | { readonly tipo: 'error' };

function textoDePersona(saldo: Centavos): string {
  if (saldo > 0n) {
    return `Te debe ${montoCorto(saldo)}`;
  }
  return saldo < 0n ? `Le debes ${montoCorto(negar(saldo))}` : 'Están a mano';
}

function detalleDeTarjeta(saldo: Centavos): string {
  return saldo < 0n ? `Tarjeta · debes ${montoCorto(negar(saldo))}` : 'Tarjeta de crédito';
}

export function opcionDeEfectivo(cuenta: CuentaLeida): OpcionDelCatalogo {
  return { valor: cuenta.id, titulo: cuenta.nombre, detalle: `Tienes ${montoCorto(cuenta.saldo)}`, saldo: montoCorto(cuenta.saldo), icono: cuenta.icono };
}

function opcionesDeCuentas(cuentas: readonly CuentaLeida[]) {
  return {
    efectivo: cuentas.flatMap((cuenta) => (cuenta.tipo === 'efectivo' ? [opcionDeEfectivo(cuenta)] : [])),
    tarjetas: cuentas.flatMap((cuenta) => (cuenta.tipo === 'tarjeta' ? [cuenta.id] : [])),
    cuentas: cuentas.flatMap((cuenta): OpcionDelCatalogo[] => {
      if (cuenta.tipo === 'efectivo') {
        return [opcionDeEfectivo(cuenta)];
      }
      return cuenta.tipo === 'tarjeta'
        ? [{ valor: cuenta.id, titulo: cuenta.nombre, detalle: detalleDeTarjeta(cuenta.saldo), saldo: montoCorto(cuenta.saldo), icono: cuenta.icono }]
        : [];
    }),
    fuentes: cuentas.flatMap((cuenta): OpcionDelCatalogo[] =>
      cuenta.tipo === 'ingreso' ? [{ valor: cuenta.id, titulo: cuenta.nombre, detalle: 'De dónde te llega dinero', icono: cuenta.icono }] : [],
    ),
    personas: cuentas.flatMap((cuenta): OpcionDelCatalogo[] =>
      cuenta.tipo === 'persona' ? [{ valor: cuenta.id, titulo: cuenta.nombre, detalle: textoDePersona(cuenta.saldo), icono: cuenta.icono }] : [],
    ),
  };
}

function detalleDelSobre(fila: SobreLeido): string {
  if (fila.estado.disponible !== undefined) {
    return `Libres ${montoCorto(fila.estado.disponible)}`;
  }
  if (fila.estado.acumulado !== undefined) {
    return `Ahorrado ${montoCorto(fila.estado.acumulado)}`;
  }
  return fila.estado.saldo === undefined ? '' : `Hay ${montoCorto(fila.estado.saldo)}`;
}

export const CATEGORIA_DE_AJUSTE = 'Ajuste';

function categoriasDelPago(categorias: readonly CategoriaLeida[]): CatalogoDelPago['categorias'] {
  return categorias.flatMap((categoria) =>
    categoria.sinCategoria || categoria.sistema || categoria.nombre === CATEGORIA_DE_AJUSTE
      ? []
      : [
          {
            id: categoria.id,
            nombre: categoria.nombre,
            tono: categoria.color !== null && esColorDeCategoria(categoria.color) ? categoria.color : 'durazno',
            icono: categoria.icono ?? '🏷️',
          },
        ],
  );
}

export function armarCatalogo(datos: {
  readonly periodo: PeriodoDelRegistro;
  readonly cuentas: readonly CuentaLeida[];
  readonly sobres: readonly SobreLeido[];
  readonly categorias: readonly CategoriaLeida[];
}): CatalogoDeRegistro {
  const sobresParaGastar = datos.sobres.flatMap((fila): OpcionDelCatalogo[] =>
    fila.sobre.tipo === 'gasto' || fila.sobre.tipo === 'ahorro'
      ? [{ valor: fila.sobre.id, titulo: fila.sobre.nombre, detalle: detalleDelSobre(fila), icono: fila.sobre.icono, ...(fila.sobre.descripcion === null ? {} : { nota: fila.sobre.descripcion }) }]
      : [],
  );
  const porRepartir = datos.sobres.find((fila) => fila.sobre.tipo === 'por_repartir');
  return {
    periodo: datos.periodo,
    ...opcionesDeCuentas(datos.cuentas),
    sobresParaGastar,
    sobresParaPrestar:
      porRepartir === undefined ? sobresParaGastar : [{ valor: porRepartir.sobre.id, titulo: 'Por repartir', detalle: detalleDelSobre(porRepartir) }, ...sobresParaGastar],
    categorias: categoriasDelPago(datos.categorias),
    porRepartirId: porRepartir?.sobre.id ?? null,
    porRepartir: porRepartir?.estado.saldo ?? null,
  };
}

export async function leerCatalogo(enviar: EnviarALaApi): Promise<LecturaDelCatalogo> {
  const resumen = await enviar({ metodo: 'GET', ruta: '/resumen' });
  if (!resumen.ok) {
    return resumen.codigo === 'SIN_PERIODO_ABIERTO' ? { tipo: 'sin_periodo' } : { tipo: 'error' };
  }
  const periodo = esquemaDelPeriodo.safeParse(resumen.datos);
  if (!periodo.success) {
    return { tipo: 'error' };
  }
  const id = encodeURIComponent(periodo.data.periodo.id);
  const [cuentas, sobres, categorias] = await Promise.all([
    enviar({ metodo: 'GET', ruta: '/cuentas' }),
    enviar({ metodo: 'GET', ruta: `/sobres?periodoId=${id}` }),
    enviar({ metodo: 'GET', ruta: `/categorias?periodoId=${id}` }),
  ]);
  if (!cuentas.ok || !sobres.ok || !categorias.ok) {
    return { tipo: 'error' };
  }
  const leidas = esquemaDeCuentas.safeParse(cuentas.datos);
  const leidos = esquemaDeSobres.safeParse(sobres.datos);
  const leidasCategorias = esquemaDeCategorias.safeParse(categorias.datos);
  if (!leidas.success || !leidos.success || !leidasCategorias.success) {
    return { tipo: 'error' };
  }
  return {
    tipo: 'listo',
    catalogo: armarCatalogo({ periodo: periodo.data.periodo, cuentas: leidas.data, sobres: leidos.data, categorias: leidasCategorias.data }),
  };
}
