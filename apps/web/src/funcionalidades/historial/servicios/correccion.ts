import { type Centavos, negar } from '@presupuestos/dominio/dinero';
import { borradorNuevo, type ParteBorrador, RESTO } from '@/funcionalidades/onboarding/servicios/borrador-de-pago';
import type { InicialDelRegistro } from '@/funcionalidades/registro/servicios/inicial-del-registro';
import { montoParaEditar } from '@/funcionalidades/sobres/servicios/guardar-sobres';
import type { TransaccionLeida } from '../esquemas/historial';
import { lineasPropias, partesEmparejadas } from './detalle-del-movimiento';

const TIPO_DE_CORRECCION: Readonly<Record<string, string>> = {
  gasto: 'pago',
  ingreso: 'ingreso',
  transferencia: 'transferencia',
  prestamo: 'prestamo',
  deuda: 'deuda',
};

function absoluto(monto: Centavos): Centavos {
  return monto < 0n ? negar(monto) : monto;
}

function partesDelGasto(transaccion: TransaccionLeida): ParteBorrador[] {
  const pares = partesEmparejadas(transaccion);
  const partes = pares.map(({ destino, sobre }): ParteBorrador => {
    const comun = {
      monto: destino.monto,
      sobreId: sobre?.sobreId ?? '',
      nota: destino.notas ?? '',
    };
    return destino.tipo === 'persona' ? { ...comun, tipo: 'prestamo', personaId: destino.cuentaId } : { ...comun, tipo: 'gasto', categoriaId: destino.cuentaId };
  });
  const ultima = partes.at(-1);
  if (ultima === undefined) {
    return [{ tipo: 'gasto', monto: RESTO, sobreId: '', categoriaId: null, nota: '' }];
  }
  return [...partes.slice(0, -1), { ...ultima, monto: RESTO }];
}

export function inicialDeLaCorreccion(transaccion: TransaccionLeida): InicialDelRegistro | null {
  const propias = lineasPropias(transaccion);
  const sale = propias.find((linea) => linea.monto < 0n);
  const entra = propias.find((linea) => linea.monto > 0n);
  const comunes = {
    fecha: transaccion.fecha,
    descripcion: transaccion.descripcion,
    nota: transaccion.notas ?? '',
  };
  switch (transaccion.clase) {
    case 'gasto':
    case 'pago_dividido': {
      if (sale === undefined) {
        return null;
      }
      const [primera, ...resto] = partesDelGasto(transaccion);
      if (primera === undefined) {
        return null;
      }
      const borrador = borradorNuevo(
        {
          total: absoluto(sale.monto),
          cuentaId: sale.cuentaId,
          fecha: transaccion.fecha,
          descripcion: transaccion.descripcion,
        },
        primera,
      );
      return {
        formulario: 'gasto',
        fecha: transaccion.fecha,
        borrador: { ...borrador, partes: [primera, ...resto] },
      };
    }
    case 'ingreso': {
      const fuente = transaccion.cuentas.find((linea) => linea.tipo === 'ingreso');
      if (entra === undefined || fuente === undefined) {
        return null;
      }
      return {
        ...comunes,
        formulario: 'ingreso',
        monto: montoParaEditar(entra.monto),
        fuenteId: fuente.cuentaId,
        cuentaId: entra.cuentaId,
      };
    }
    case 'transferencia':
      if (sale === undefined || entra === undefined) {
        return null;
      }
      return {
        ...comunes,
        formulario: 'transferencia',
        monto: montoParaEditar(entra.monto),
        origenId: sale.cuentaId,
        destinoId: entra.cuentaId,
      };
    case 'prestamo': {
      const persona = transaccion.cuentas.find((linea) => linea.tipo === 'persona');
      if (sale === undefined || persona === undefined) {
        return null;
      }
      const sobre = transaccion.sobres.find((linea) => linea.monto < 0n);
      return {
        ...comunes,
        formulario: 'prestamo',
        direccion: 'yo_preste',
        monto: montoParaEditar(absoluto(sale.monto)),
        personaId: persona.cuentaId,
        cuentaId: sale.cuentaId,
        sobreId: sobre?.sobreId ?? '',
      };
    }
    case 'deuda': {
      const persona = transaccion.cuentas.find((linea) => linea.tipo === 'persona');
      if (entra === undefined || persona === undefined) {
        return null;
      }
      return {
        ...comunes,
        formulario: 'prestamo',
        direccion: 'me_prestaron',
        monto: montoParaEditar(entra.monto),
        personaId: persona.cuentaId,
        cuentaId: entra.cuentaId,
        sobreId: '',
      };
    }
    default:
      return null;
  }
}

export function cuerpoDeLaCorreccion(pedido: { readonly tipo: string; readonly cuerpo: Readonly<Record<string, unknown>> }): Readonly<Record<string, unknown>> | null {
  const tipo = TIPO_DE_CORRECCION[pedido.tipo];
  return tipo === undefined ? null : { tipo, datos: pedido.cuerpo };
}
