import { type Centavos, COLORES_DE_CATEGORIA, centavos, centavosDesdeTexto, esIconoDeCategoria } from '@presupuestos/dominio';
import type { Request } from 'express';
import { z } from 'zod';

const MAXIMO_EN_LA_BASE = 9_223_372_036_854_775_807n;

function dentroDeLaBase(monto: bigint): boolean {
  return monto <= MAXIMO_EN_LA_BASE && monto >= -MAXIMO_EN_LA_BASE;
}

export const montoEnCentavos = z.string().transform((texto, contexto): Centavos => {
  const monto = centavosDesdeTexto(texto);
  if (monto === null || !dentroDeLaBase(monto)) {
    contexto.addIssue({ code: 'custom', message: 'El monto debe venir en centavos, como texto de dígitos.' });
    return z.NEVER;
  }
  return monto;
});

export const montoNoNegativo = z.string().transform((texto, contexto): Centavos => {
  const monto = texto === '0' ? centavos(0n) : centavosDesdeTexto(texto);
  if (monto === null || monto < 0n || !dentroDeLaBase(monto)) {
    contexto.addIssue({ code: 'custom', message: 'El monto debe venir en centavos, como texto de dígitos sin signo.' });
    return z.NEVER;
  }
  return monto;
});

export const montoConSigno = z.string().transform((texto, contexto): Centavos => {
  const negativo = texto.startsWith('-');
  const monto = centavosDesdeTexto(negativo ? texto.slice(1) : texto);
  if (monto === null || !dentroDeLaBase(monto)) {
    contexto.addIssue({ code: 'custom', message: 'El monto debe venir en centavos, como texto de dígitos con signo opcional.' });
    return z.NEVER;
  }
  const valor: bigint = monto;
  return centavos(negativo ? -valor : valor);
});

export const id = z.string().min(1);
export const fecha = z.string();
export const fechaDelMovimiento = z
  .string()
  .nullish()
  .transform((texto) => texto ?? null);
export const descripcion = z.string().trim().min(1);
export const LARGO_MAXIMO_DE_NOTAS = 2000;
export const notas = z
  .string()
  .trim()
  .max(LARGO_MAXIMO_DE_NOTAS)
  .nullish()
  .transform((texto) => (texto === undefined || texto === null || texto === '' ? null : texto));
export const diaDelMes = z.number().int();
export const colorDeCategoria = z
  .enum(COLORES_DE_CATEGORIA)
  .nullish()
  .transform((color) => color ?? null);
export const iconoDeCategoria = z
  .string()
  .refine(esIconoDeCategoria, { error: 'El ícono debe ser un solo emoji.' })
  .nullish()
  .transform((icono) => icono ?? null);
export const nombre = z.string().trim().min(1).max(80);

export function claveDeIdempotencia(peticion: Request): string | null {
  return peticion.header('idempotency-key') ?? null;
}

export function parametro(peticion: Request, nombreDelParametro: string): string {
  return z.string().min(1).parse(peticion.params[nombreDelParametro]);
}
