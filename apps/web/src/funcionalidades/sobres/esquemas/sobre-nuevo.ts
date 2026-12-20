import { centavosDesdeTexto } from '@presupuestos/dominio/dinero';
import { esIconoDeCategoria } from '@presupuestos/dominio/categorias';
import { z } from 'zod';
import { montoNoNegativo, nombre } from '@/compartido/formularios/campos';

const metaEnTexto = z.string().transform((texto, contexto) => {
  const monto = centavosDesdeTexto(texto);
  if (monto === null || monto < 0n) {
    contexto.addIssue({ code: 'custom', message: 'Monto inválido' });
    return z.NEVER;
  }
  return monto;
});

const iconoEnviado = z.string().refine(esIconoDeCategoria).nullable();

export const LARGO_DE_LA_DESCRIPCION = 500;

const descripcionCapturada = z
  .string()
  .optional()
  .transform((valor) => valor?.trim() ?? '')
  .pipe(z.string().max(LARGO_DE_LA_DESCRIPCION, `Usa máximo ${String(LARGO_DE_LA_DESCRIPCION)} letras.`))
  .transform((valor) => (valor === '' ? null : valor));

const descripcionEnviada = z.string().max(LARGO_DE_LA_DESCRIPCION).nullable().optional();

const iconoCapturado = z
  .string()
  .optional()
  .transform((valor) => (valor === undefined || valor === '' ? null : valor));

export const esquemaDeSobreEnviado = z.object({ tipo: z.enum(['gasto', 'ahorro']), nombre: z.string().trim().min(1).max(60), metaCentavos: metaEnTexto, icono: iconoEnviado, descripcion: descripcionEnviada });

export type SobreEnviado = z.input<typeof esquemaDeSobreEnviado>;

export const esquemaDeCambiosDeSobreEnviados = z.object({ nombre: z.string().trim().min(1).max(60), metaCentavos: metaEnTexto, icono: iconoEnviado, descripcion: descripcionEnviada });

export type CambiosDeSobreEnviados = z.input<typeof esquemaDeCambiosDeSobreEnviados>;

export const esquemaDeSobreNuevo = z
  .object({ tipo: z.enum(['gasto', 'ahorro'], { error: 'Elige cómo funciona.' }), nombre, meta: montoNoNegativo, icono: iconoCapturado, descripcion: descripcionCapturada })
  .transform(({ tipo, nombre: elegido, meta, icono, descripcion }): SobreEnviado => ({ tipo, nombre: elegido, metaCentavos: String(meta), icono, ...(descripcion === null ? {} : { descripcion }) }));

export const esquemaDeCambiosDeSobre = z
  .object({ nombre, meta: montoNoNegativo, icono: iconoCapturado, descripcion: descripcionCapturada })
  .transform(({ nombre: elegido, meta, icono, descripcion }): CambiosDeSobreEnviados => ({ nombre: elegido, metaCentavos: String(meta), icono, descripcion }));

export const esquemaDeSobreCreado = z.object({ id: z.string() });
