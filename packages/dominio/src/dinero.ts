declare const marcaCentavos: unique symbol;

export type Centavos = bigint & { readonly [marcaCentavos]: true };

export function centavos(valor: bigint): Centavos {
  return valor as Centavos;
}

const PATRON_MONTO = /^(-)?\$?(\d{1,3}(?:,\d{3})+|\d+)(?:\.(\d{1,2}))?$/;

export function leerMonto(texto: string): Centavos | null {
  const coincidencia = PATRON_MONTO.exec(texto.trim());
  if (coincidencia === null) {
    return null;
  }

  const [, signo, enteros = '', decimales = ''] = coincidencia;
  const absoluto =
    BigInt(enteros.replaceAll(',', '')) * 100n + BigInt(decimales.padEnd(2, '0'));

  return centavos(signo === '-' ? -absoluto : absoluto);
}

const formateadores = new Map<string, Intl.NumberFormat>();

function formateadorPara(moneda: string): Intl.NumberFormat {
  let formateador = formateadores.get(moneda);
  if (formateador === undefined) {
    formateador = new Intl.NumberFormat('es-MX', { style: 'currency', currency: moneda });
    formateadores.set(moneda, formateador);
  }
  return formateador;
}

function aTextoDecimalExacto(monto: Centavos): `${number}` {
  const valor: bigint = monto;
  const negativo = valor < 0n;
  const absoluto = negativo ? -valor : valor;
  const pesos = (absoluto / 100n).toString();
  const resto = (absoluto % 100n).toString().padStart(2, '0');
  return `${negativo ? '-' : ''}${pesos}.${resto}` as `${number}`;
}

export function formatearMonto(monto: Centavos, moneda = 'MXN'): string {
  return formateadorPara(moneda).format(aTextoDecimalExacto(monto));
}

export function negar(monto: Centavos): Centavos {
  const valor: bigint = monto;
  return centavos(-valor);
}

const PATRON_CENTAVOS = /^-?\d+$/;

export function centavosDesdeTexto(texto: string): Centavos | null {
  return PATRON_CENTAVOS.test(texto) ? centavos(BigInt(texto)) : null;
}
