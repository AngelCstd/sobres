import { type Centavos, centavos, negar } from '@presupuestos/dominio/dinero';
import { fechaCorta } from '@/compartido/formato/fechas';
import { montoCorto } from '@/compartido/formato/montos';
import type { TipoRapido } from '../esquemas/hojas-rapidas';

export type PedidoRapido = { readonly tipo: TipoRapido; readonly cuerpo: Readonly<Record<string, unknown>>; readonly cuentaId?: string };

export const RUTA_RAPIDA: Readonly<Record<Exclude<TipoRapido, 'inversion'>, string>> = {
  pago_deuda: '/pagos-de-deuda',
  cobro: '/cobros',
  pago_tarjeta: '/transferencias',
  apartar: '/movimientos-entre-sobres',
  ajuste: '/ajustes',
};

export function rutaRapida(pedido: { readonly tipo: TipoRapido; readonly cuentaId?: string | undefined }): string | null {
  if (pedido.tipo === 'inversion') {
    return pedido.cuentaId === undefined || pedido.cuentaId === '' ? null : `/cuentas/${encodeURIComponent(pedido.cuentaId)}/saldo-de-inversion`;
  }
  return RUTA_RAPIDA[pedido.tipo];
}

type Cuenta = { readonly id: string; readonly nombre: string };

export function pedidoDeLePague(datos: { readonly persona: Cuenta; readonly cuentaId: string; readonly sobreId: string; readonly monto: Centavos }): PedidoRapido {
  return {
    tipo: 'pago_deuda',
    cuerpo: {
      cuentaEfectivoId: datos.cuentaId,
      cuentaPersonaId: datos.persona.id,
      sobreOrigenId: datos.sobreId,
      montoCentavos: String(datos.monto),
      fecha: null,
      descripcion: `Le pagaste a ${datos.persona.nombre}`,
      notas: null,
    },
  };
}

export function pedidoDeMePago(datos: { readonly persona: Cuenta; readonly cuentaId: string; readonly monto: Centavos }): PedidoRapido {
  return {
    tipo: 'cobro',
    cuerpo: {
      cuentaEfectivoId: datos.cuentaId,
      cuentaPersonaId: datos.persona.id,
      montoCentavos: String(datos.monto),
      fecha: null,
      descripcion: `${datos.persona.nombre} te pagó`,
      notas: null,
    },
  };
}

export function pedidoDePagarTarjeta(datos: { readonly tarjeta: Cuenta; readonly cuentaId: string; readonly monto: Centavos }): PedidoRapido {
  return {
    tipo: 'pago_tarjeta',
    cuerpo: {
      cuentaOrigenId: datos.cuentaId,
      cuentaDestinoId: datos.tarjeta.id,
      montoCentavos: String(datos.monto),
      sobreDelFaltanteId: null,
      fecha: null,
      descripcion: `Pago de ${datos.tarjeta.nombre}`,
      notas: null,
    },
  };
}

export function pedidoDeApartar(datos: { readonly origenId: string; readonly pagoId: string; readonly monto: Centavos }): PedidoRapido {
  return { tipo: 'apartar', cuerpo: { sobreOrigenId: datos.origenId, sobreDestinoId: datos.pagoId, montoCentavos: String(datos.monto), fecha: null } };
}

export function pedidoDeAjuste(datos: { readonly cuentaId: string; readonly saldoReal: Centavos; readonly sobreId: string | null }): PedidoRapido {
  return { tipo: 'ajuste', cuerpo: { cuentaId: datos.cuentaId, saldoRealCentavos: String(datos.saldoReal), sobreId: datos.sobreId, notas: null } };
}

export function pedidoDeInversion(datos: { readonly cuentaId: string; readonly saldoReal: Centavos; readonly sobreId: string }): PedidoRapido {
  return { tipo: 'inversion', cuentaId: datos.cuentaId, cuerpo: { saldoRealCentavos: String(datos.saldoReal), sobreId: datos.sobreId, notas: null } };
}

export type ActualizacionDeInversion = { readonly saldoReal: Centavos; readonly diferencia: Centavos; readonly gano: boolean; readonly texto: string };

export function actualizacionDeInversion(nombre: string, saldoEnLaApp: Centavos, escrito: Centavos | null): ActualizacionDeInversion | null {
  if (escrito === null || escrito < 0n) {
    return null;
  }
  const diferencia = centavos(escrito - saldoEnLaApp);
  if (diferencia === 0n) {
    return { saldoReal: escrito, diferencia, gano: false, texto: 'Ya está al día: no hay ganancia ni pérdida que registrar.' };
  }
  const gano = diferencia > 0n;
  return {
    saldoReal: escrito,
    diferencia,
    gano,
    texto: gano
      ? `Ganaste ${montoCorto(diferencia)}. Se registra como un ingreso de "Rendimientos ${nombre}" y entra directo al sobre, sin pasar por Por repartir.`
      : `Perdiste ${montoCorto(negar(diferencia))}. Se registra como un gasto en "Pérdida de inversión" y sale del sobre.`,
  };
}

function positivo(monto: Centavos): Centavos {
  return monto > 0n ? monto : centavos(0n);
}

export type SugerenciaDeMonto = { readonly valor: string; readonly texto: string; readonly monto: Centavos | null };

export type DatosDeTarjeta = {
  readonly debes: Centavos;
  readonly delCorte: Centavos | null;
  readonly fechaLimite: string | null;
  readonly apartado: Centavos;
};

export function sugerenciasDePago(tarjeta: DatosDeTarjeta): SugerenciaDeMonto[] {
  const corte = tarjeta.delCorte !== null && tarjeta.delCorte > 0n ? [{ valor: 'corte', texto: 'Lo del corte', monto: tarjeta.delCorte }] : [];
  return [...corte, { valor: 'todo', texto: 'Todo lo que debo', monto: tarjeta.debes }, { valor: 'otra', texto: 'Otra cantidad', monto: null }];
}

export function ayudaDelPago(tarjeta: DatosDeTarjeta): string {
  if (tarjeta.delCorte === null || tarjeta.fechaLimite === null) {
    return `Debes ${montoCorto(tarjeta.debes)}`;
  }
  return `Lo del corte · fecha límite ${fechaCorta(tarjeta.fechaLimite)}`;
}

export function repartoDelPago(monto: Centavos | null, apartado: Centavos): string | null {
  if (monto === null || monto <= 0n) {
    return null;
  }
  if (monto <= apartado) {
    return `Sale todo de los ${montoCorto(apartado)} que tienes apartados para esta tarjeta.`;
  }
  const resto = centavos(monto - apartado);
  return apartado > 0n
    ? `Tienes ${montoCorto(apartado)} apartado para esta tarjeta. Los otros ${montoCorto(resto)} salen de lo que tienes sin sobre.`
    : `No tienes nada apartado para esta tarjeta: los ${montoCorto(resto)} salen de lo que tienes sin sobre.`;
}

export function faltaPorApartar(tarjeta: DatosDeTarjeta): Centavos {
  return positivo(centavos((tarjeta.delCorte ?? tarjeta.debes) - tarjeta.apartado));
}

export type Ajuste = { readonly saldoReal: Centavos; readonly diferencia: Centavos; readonly falta: boolean; readonly texto: string };

export function ajusteDelSaldo(tipo: 'efectivo' | 'tarjeta', saldoEnLaApp: Centavos, escrito: Centavos | null): Ajuste | null {
  if (escrito === null) {
    return null;
  }
  const saldoReal = tipo === 'tarjeta' ? negar(escrito) : escrito;
  const diferencia = centavos(saldoReal - saldoEnLaApp);
  if (diferencia === 0n) {
    return { saldoReal, diferencia, falta: false, texto: 'Ya cuadra con lo que tienes en la app.' };
  }
  const falta = diferencia < 0n;
  return {
    saldoReal,
    diferencia,
    falta,
    texto: falta
      ? `Se guarda como un gasto "Ajuste" de ${montoCorto(negar(diferencia))} y lo ves en el historial.`
      : `Los ${montoCorto(diferencia)} de más entran a Por repartir.`,
  };
}
