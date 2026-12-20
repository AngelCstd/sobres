import type { Centavos } from '@presupuestos/dominio/dinero';
import { type BorradorDePago, montoDeLaParte, prestamoSinSobre } from '@/funcionalidades/onboarding/servicios/borrador-de-pago';

export const TIPOS_DE_REGISTRO = ['gasto', 'ingreso', 'transferencia', 'prestamo', 'deuda', 'cobro'] as const;

export type TipoDeRegistro = (typeof TIPOS_DE_REGISTRO)[number];

export const RUTA_DEL_REGISTRO: Readonly<Record<TipoDeRegistro, string>> = {
  gasto: '/pagos',
  ingreso: '/ingresos',
  transferencia: '/transferencias',
  prestamo: '/prestamos',
  deuda: '/deudas',
  cobro: '/cobros',
};

export type PedidoDeRegistro = { readonly tipo: TipoDeRegistro; readonly cuerpo: Readonly<Record<string, unknown>> };

function textoDe(nota: string): string | null {
  return nota.trim() === '' ? null : nota.trim();
}

export function pedidoDeGasto(borrador: BorradorDePago, tarjetas: readonly string[] = []): PedidoDeRegistro {
  const sinSobre = prestamoSinSobre(borrador.cuentaId, tarjetas);
  return {
    tipo: 'gasto',
    cuerpo: {
      cuentaOrigenId: borrador.cuentaId,
      montoCentavos: String(borrador.total),
      fecha: borrador.fecha,
      descripcion: borrador.descripcion.trim(),
      notas: null,
      partes: borrador.partes.map((parte, indice) => {
        const montoCentavos = String(montoDeLaParte(borrador, indice));
        if (parte.tipo === 'prestamo') {
          return { tipo: 'prestamo', montoCentavos, ...(sinSobre || parte.sobreId === '' ? {} : { sobreId: parte.sobreId }), cuentaPersonaId: parte.personaId, notas: textoDe(parte.nota) };
        }
        return {
          tipo: 'gasto',
          montoCentavos,
          sobreId: parte.sobreId,
          ...(parte.categoriaId === null || parte.categoriaId === '' ? {} : { categoriaId: parte.categoriaId }),
          notas: textoDe(parte.nota),
        };
      }),
    },
  };
}

type Comunes = { readonly monto: Centavos; readonly fecha: string; readonly descripcion: string; readonly nota: string };

export function pedidoDeIngreso(datos: Comunes & { readonly fuenteId: string; readonly cuentaId: string }): PedidoDeRegistro {
  return {
    tipo: 'ingreso',
    cuerpo: {
      fuenteId: datos.fuenteId,
      cuentaDestinoId: datos.cuentaId,
      montoCentavos: String(datos.monto),
      fecha: datos.fecha,
      descripcion: datos.descripcion,
      notas: textoDe(datos.nota),
    },
  };
}

export function pedidoDeTransferencia(datos: Comunes & { readonly origenId: string; readonly destinoId: string }): PedidoDeRegistro {
  return {
    tipo: 'transferencia',
    cuerpo: {
      cuentaOrigenId: datos.origenId,
      cuentaDestinoId: datos.destinoId,
      montoCentavos: String(datos.monto),
      sobreDelFaltanteId: null,
      fecha: datos.fecha,
      descripcion: datos.descripcion,
      notas: textoDe(datos.nota),
    },
  };
}

export type DireccionDelPrestamo = 'yo_preste' | 'me_prestaron';

export function pedidoDePrestamo(
  datos: Comunes & { readonly direccion: DireccionDelPrestamo; readonly personaId: string; readonly cuentaId: string; readonly sobreId: string },
): PedidoDeRegistro {
  const comunes = {
    cuentaPersonaId: datos.personaId,
    montoCentavos: String(datos.monto),
    fecha: datos.fecha,
    descripcion: datos.descripcion,
    notas: textoDe(datos.nota),
  };
  if (datos.direccion === 'yo_preste') {
    return { tipo: 'prestamo', cuerpo: { ...comunes, cuentaOrigenId: datos.cuentaId, ...(datos.sobreId === '' ? {} : { sobreOrigenId: datos.sobreId }) } };
  }
  return { tipo: 'deuda', cuerpo: { ...comunes, cuentaEfectivoId: datos.cuentaId } };
}

export function descripcionODefecto(escrita: string, porDefecto: string): string {
  return escrita.trim() === '' ? porDefecto : escrita.trim();
}

export function pedidoDeCobro(datos: { readonly personaId: string; readonly nombre: string; readonly cuentaId: string; readonly monto: Centavos }): PedidoDeRegistro {
  return {
    tipo: 'cobro',
    cuerpo: {
      cuentaEfectivoId: datos.cuentaId,
      cuentaPersonaId: datos.personaId,
      montoCentavos: String(datos.monto),
      fecha: null,
      descripcion: `${datos.nombre} te pagó`,
      notas: null,
    },
  };
}
