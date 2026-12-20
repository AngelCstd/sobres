import { z } from 'zod';

const MESES = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];

const fecha = z.iso.date({ error: 'Elige una fecha.' });

function dosDigitos(valor: number): string {
  return String(valor).padStart(2, '0');
}

export function hoyComoFecha(hoy: Date): string {
  return `${String(hoy.getFullYear())}-${dosDigitos(hoy.getMonth() + 1)}-${dosDigitos(hoy.getDate())}`;
}

export function mesDe(hoy: Date): { readonly nombre: string; readonly inicia: string; readonly termina: string } {
  const anio = hoy.getFullYear();
  const mes = hoy.getMonth();
  const ultimoDia = new Date(anio, mes + 1, 0).getDate();
  return {
    nombre: `${MESES[mes] ?? ''} ${String(anio)}`,
    inicia: `${String(anio)}-${dosDigitos(mes + 1)}-01`,
    termina: `${String(anio)}-${dosDigitos(mes + 1)}-${dosDigitos(ultimoDia)}`,
  };
}

export type OpcionDeFechas = 'mes' | 'quincena' | 'otras';

type Fechas = { readonly inicia: string; readonly termina: string };

export function fechaComoDia(fecha: string): Date {
  return new Date(`${fecha}T12:00:00`);
}

export function quincenaDe(hoy: Date): Fechas {
  const mes = mesDe(hoy);
  const prefijo = mes.inicia.slice(0, 8);
  return hoy.getDate() <= 15 ? { inicia: mes.inicia, termina: `${prefijo}15` } : { inicia: `${prefijo}16`, termina: mes.termina };
}

export function fechasDeLaOpcion(opcion: Exclude<OpcionDeFechas, 'otras'>, hoy: Date): Fechas {
  return opcion === 'mes' ? mesDe(hoy) : quincenaDe(hoy);
}

export function opcionDe(fechas: Fechas, hoy: Date): OpcionDeFechas {
  const mismas = (otras: Fechas) => otras.inicia === fechas.inicia && otras.termina === fechas.termina;
  if (mismas(mesDe(hoy))) {
    return 'mes';
  }
  return mismas(quincenaDe(hoy)) ? 'quincena' : 'otras';
}

export const esquemaDePeriodo = z
  .object({
    nombre: z.string().trim().max(60, { error: 'Usa un nombre de 60 letras o menos.' }),
    inicia: fecha,
    termina: fecha,
  })
  .refine((periodo) => periodo.termina >= periodo.inicia, { error: 'El periodo debe terminar después de empezar.', path: ['termina'] })
  .transform((periodo) => ({
    ...periodo,
    nombre: periodo.nombre === '' ? mesDe(fechaComoDia(periodo.inicia)).nombre : periodo.nombre,
  }));
