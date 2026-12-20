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

export const esquemaDeTarjetasConCiclo = z.array(
  z.object({
    id: z.string(),
    nombre: z.string(),
    saldo: monto,
    ciclo: z
      .object({ fechaLimite: z.string(), diasParaLaFechaLimite: z.number(), porPagarDelCorte: monto, gastadoDesdeElCorte: monto })
      .nullable(),
  }),
);

export type TarjetaConCiclo = z.infer<typeof esquemaDeTarjetasConCiclo>[number];

export const esquemaDeRespuestaRapida = z.object({ transaccionId: z.string().optional(), grupoId: z.string().optional() });

export const TIPOS_RAPIDOS = ['pago_deuda', 'cobro', 'pago_tarjeta', 'apartar', 'ajuste', 'inversion'] as const;

export type TipoRapido = (typeof TIPOS_RAPIDOS)[number];
