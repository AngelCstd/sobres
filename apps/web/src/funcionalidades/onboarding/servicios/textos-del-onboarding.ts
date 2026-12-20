import type { TipoDeCuenta } from './onboarding';

type TextoDeTipo = { readonly valor: TipoDeCuenta; readonly texto: string; readonly queEs: string; readonly ejemplo: string };

const EFECTIVO: TextoDeTipo = { valor: 'efectivo', texto: 'Efectivo o débito', queEs: 'Dinero que ya es tuyo y puedes usar.', ejemplo: 'Ej.: tu cartera, tu cuenta BBVA, Mercado Pago.' };

export const TIPOS_DE_CUENTA: readonly TextoDeTipo[] = [
  EFECTIVO,
  {
    valor: 'tarjeta',
    texto: 'Tarjeta de crédito',
    queEs: 'Lo que gastas aquí lo debes. La app lo aparta en su sobre de Pago de tarjeta.',
    ejemplo: 'Ej.: BBVA Azul, Nu, Amex.',
  },
  { valor: 'persona', texto: 'Persona', queEs: 'Alguien con quien hay dinero de por medio: le prestas o te presta.', ejemplo: 'Ej.: Ian, tu hermana, tu roomie.' },
  {
    valor: 'ingreso',
    texto: 'Fuente de ingreso',
    queEs: 'De dónde te llega dinero. No guarda saldo: solo dice de dónde vino.',
    ejemplo: 'Ej.: tu sueldo, ventas, freelance.',
  },
];

export function textoDelTipo(tipo: TipoDeCuenta): TextoDeTipo {
  return TIPOS_DE_CUENTA.find((opcion) => opcion.valor === tipo) ?? EFECTIVO;
}

export const TIPOS_DE_SOBRE = [
  {
    valor: 'gasto',
    titulo: 'Para gastar',
    texto: 'Lo llenas cada periodo y gastas de ahí. Si te sobra, al cerrar vuelve a Por repartir. Ej.: el súper, la gasolina, salidas.',
  },
  {
    valor: 'ahorro',
    titulo: 'Para ahorrar',
    texto: 'Lo que pones se queda y crece periodo tras periodo. Ej.: un fondo para el veterinario de tus gatos, tus vacaciones.',
  },
] as const;

