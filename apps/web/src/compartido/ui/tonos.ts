import { type ColorDeCategoria, COLORES_DE_CATEGORIA } from '@presupuestos/dominio/categorias';

export const TONOS = COLORES_DE_CATEGORIA;

export type Tono = ColorDeCategoria;

export const FONDO_DEL_TONO: Readonly<Record<Tono, string>> = {
  durazno: 'bg-tono-durazno',
  cielo: 'bg-tono-cielo',
  rosa: 'bg-tono-rosa',
  salvia: 'bg-tono-salvia',
  vainilla: 'bg-tono-vainilla',
  lavanda: 'bg-tono-lavanda',
  terracota: 'bg-tono-terracota',
};

export const NOMBRE_DEL_TONO: Readonly<Record<Tono, string>> = {
  durazno: 'Durazno',
  cielo: 'Cielo',
  rosa: 'Rosa',
  salvia: 'Salvia',
  vainilla: 'Vainilla',
  lavanda: 'Lavanda',
  terracota: 'Terracota',
};
