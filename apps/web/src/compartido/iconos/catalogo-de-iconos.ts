export interface GrupoDeIconos {
  readonly nombre: string;
  readonly iconos: readonly string[];
}

export const GRUPOS_DE_ICONOS: readonly GrupoDeIconos[] = [
  { nombre: 'Comida', iconos: ['🍜', '🥦', '🍎', '🍞', '🥩', '🍗', '🌮', '🍕', '🍔', '🍣', '🥗', '🍳', '☕', '🍺', '🍷', '🧃', '🍰', '🍦', '🛒', '🥑'] },
  { nombre: 'Casa', iconos: ['🏠', '🔑', '🛋️', '🛏️', '🧹', '🧺', '🧼', '🪴', '🔧', '🪛', '🧯', '🚿'] },
  { nombre: 'Servicios', iconos: ['💡', '💧', '🔥', '📶', '📱', '💻', '📺', '🧾', '📦', '✉️'] },
  { nombre: 'Transporte', iconos: ['🚌', '⛽', '🚗', '🚕', '🚲', '🛵', '🚇', '✈️', '🅿️', '🛞', '🚆', '⛴️'] },
  { nombre: 'Salud', iconos: ['💊', '🩺', '🦷', '👓', '🏥', '🧴', '🩹', '💉', '🧘', '🏋️'] },
  { nombre: 'Mascotas', iconos: ['🐱', '🐶', '🐾', '🐟', '🐦', '🐰', '🦴', '🐹'] },
  { nombre: 'Ocio', iconos: ['🎬', '🎮', '🎵', '📚', '🎨', '🎟️', '⚽', '🏖️', '🎤', '🎲', '🧩', '🏕️'] },
  { nombre: 'Compras', iconos: ['👕', '👟', '👜', '💄', '💍', '⌚', '🛍️', '🧸', '🎁', '💐'] },
  { nombre: 'Educación y trabajo', iconos: ['🎓', '✏️', '💼', '🖥️', '📈', '🧮', '🏢', '📝'] },
  { nombre: 'Dinero', iconos: ['💰', '💵', '💳', '🏦', '🐷', '📊', '🪙', '🎯', '🏆', '🔒'] },
  { nombre: 'Personas', iconos: ['🙂', '😎', '🤓', '🥳', '👩', '👨', '🧑', '👧', '👦', '👵', '👴', '👶', '👫', '👪', '💑', '🤝'] },
  { nombre: 'Otros', iconos: ['⭐', '❤️', '🌱', '🌎', '🎄', '🎂', '⚙️', '📌', '🧳', '🚨'] },
];

export const ICONOS: readonly string[] = GRUPOS_DE_ICONOS.flatMap((grupo) => grupo.iconos);
