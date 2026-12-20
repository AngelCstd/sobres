import { type Centavos, centavosDesdeTexto } from '@presupuestos/dominio/dinero';
import { z } from 'zod';

const monto = z.string().transform((texto, contexto): Centavos => {
  const leido = centavosDesdeTexto(texto);
  if (leido === null) {
    contexto.addIssue({ code: 'custom', message: 'Monto inválido' });
    return z.NEVER;
  }
  return leido;
});

const opcional = z
  .string()
  .nullish()
  .transform((valor) => valor ?? null);

const bandera = z
  .boolean()
  .nullish()
  .transform((valor) => valor ?? false);

const sobreDeLaFila = z.object({ id: z.string(), nombre: z.string() });

const parte = z
  .number()
  .int()
  .nullish()
  .transform((valor) => valor ?? null);

const filaDeTransaccion = z.object({
  origen: z.literal('transaccion'),
  id: z.string(),
  fecha: z.string(),
  descripcion: z.string(),
  notas: opcional,
  clase: z.string(),
  monto,
  cuenta: z.object({ id: z.string(), nombre: z.string(), tipo: z.string() }).nullable(),
  categoria: z
    .object({
      id: z.string(),
      nombre: z.string(),
      color: opcional,
      icono: opcional,
    })
    .nullable(),
  sobres: z.array(sobreDeLaFila),
  deshecha: bandera,
  corrigeId: opcional,
  corregidaPorId: opcional,
});

const filaDeSobres = z.object({
  origen: z.literal('sobres'),
  id: z.string(),
  fecha: z.string(),
  clase: z.string(),
  monto,
  desde: sobreDeLaFila.nullable(),
  hacia: sobreDeLaFila.nullable(),
  deshecha: bandera,
});

export const esquemaDePagina = z.object({
  movimientos: z.array(z.discriminatedUnion('origen', [filaDeTransaccion, filaDeSobres])),
  siguiente: opcional,
});

export type FilaLeida = z.infer<typeof esquemaDePagina>['movimientos'][number];
export type FilaDeTransaccionLeida = z.infer<typeof filaDeTransaccion>;
export type FilaDeSobresLeida = z.infer<typeof filaDeSobres>;

const lineaDeSobre = z.object({
  sobreId: z.string(),
  nombre: z.string(),
  tipo: z.string(),
  monto,
  parte,
});

const parteDelMovimiento = z.object({
  parte: z.number().int(),
  cuenta: z.object({
    id: z.string(),
    nombre: z.string(),
    tipo: z.string(),
    color: opcional,
    icono: opcional,
  }),
  sobre: z.object({ id: z.string(), nombre: z.string() }).nullable(),
  monto,
  notas: opcional,
});

export const esquemaDeTransaccion = z.object({
  origen: z.literal('transaccion'),
  id: z.string(),
  fecha: z.string(),
  descripcion: z.string(),
  notas: opcional,
  clase: z.string(),
  periodoId: z.string(),
  deshecha: bandera,
  deshechaEn: opcional,
  revierteId: opcional,
  relacionadaId: opcional,
  corrigeId: opcional,
  corregidaPorId: opcional,
  cuentas: z.array(
    z.object({
      cuentaId: z.string(),
      nombre: z.string(),
      tipo: z.string(),
      esSistema: bandera,
      color: opcional,
      icono: opcional,
      monto,
      notas: opcional,
      parte,
    }),
  ),
  sobres: z.array(lineaDeSobre),
  partes: z.array(parteDelMovimiento).default([]),
});

export type TransaccionLeida = z.infer<typeof esquemaDeTransaccion>;

export const esquemaDeGrupoDeSobres = z.object({
  origen: z.literal('sobres'),
  id: z.string(),
  fecha: z.string(),
  clase: z.string(),
  periodoId: z.string(),
  deshecha: bandera,
  deshechaEn: opcional,
  sobres: z.array(lineaDeSobre),
});

export type GrupoDeSobresLeido = z.infer<typeof esquemaDeGrupoDeSobres>;

export const TIPOS_DE_FILTRO = ['gasto', 'ingreso', 'prestamo', 'entre_cuentas', 'sobres'] as const;

export type TipoDeFiltro = (typeof TIPOS_DE_FILTRO)[number];
