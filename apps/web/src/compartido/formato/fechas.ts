const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'] as const;

function diaAnterior(dia: string): string {
  const fecha = new Date(`${dia}T12:00:00Z`);
  fecha.setUTCDate(fecha.getUTCDate() - 1);
  return fecha.toISOString().slice(0, 10);
}

export function fechaCorta(dia: string): string {
  const fecha = new Date(`${dia}T12:00:00Z`);
  return `${String(fecha.getUTCDate())} ${MESES[fecha.getUTCMonth()] ?? ''}`;
}

export function fechaRelativa(dia: string, hoy: string): string {
  if (dia === hoy) {
    return 'hoy';
  }
  return dia === diaAnterior(hoy) ? 'ayer' : fechaCorta(dia);
}

export function fechaLarga(dia: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dia)) {
    return '';
  }
  return `${fechaCorta(dia)} ${dia.slice(0, 4)}`;
}
