import type { SVGProps } from 'react';

type PropiedadesDeIcono = SVGProps<SVGSVGElement> & { readonly tamano?: number };

function Icono({ tamano = 20, children, ...resto }: PropiedadesDeIcono) {
  return (
    <svg
      width={tamano}
      height={tamano}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...resto}
    >
      {children}
    </svg>
  );
}

export function IconoBilletera(propiedades: PropiedadesDeIcono) {
  return (
    <Icono {...propiedades}>
      <rect x="3" y="6" width="18" height="13" rx="3" />
      <path d="M3 10h18" />
      <path d="M7 15h4" />
    </Icono>
  );
}

export function IconoOjo(propiedades: PropiedadesDeIcono) {
  return (
    <Icono {...propiedades}>
      <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" />
      <circle cx="12" cy="12" r="3" />
    </Icono>
  );
}

export function IconoOjoTachado(propiedades: PropiedadesDeIcono) {
  return (
    <Icono {...propiedades}>
      <path d="M2 12s3.5-7 10-7c2 0 3.7.6 5.1 1.5M22 12s-3.5 7-10 7c-2 0-3.7-.6-5.1-1.5" />
      <path d="M4 4l16 16" />
    </Icono>
  );
}

export function IconoAlerta(propiedades: PropiedadesDeIcono) {
  return (
    <Icono strokeWidth={2} {...propiedades}>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 8v5" />
      <path d="M12 16.5v.01" />
    </Icono>
  );
}

export function IconoTelefono(propiedades: PropiedadesDeIcono) {
  return (
    <Icono {...propiedades}>
      <rect x="7" y="2.5" width="10" height="19" rx="2.5" />
      <path d="M11 18.5h2" />
    </Icono>
  );
}

export function IconoLapiz(propiedades: PropiedadesDeIcono) {
  return (
    <Icono {...propiedades}>
      <path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16v4z" />
      <path d="M13.5 6.5l4 4" />
    </Icono>
  );
}

export function IconoAtras(propiedades: PropiedadesDeIcono) {
  return (
    <Icono {...propiedades}>
      <path d="M15 5l-7 7 7 7" />
    </Icono>
  );
}

export function IconoCasa(propiedades: PropiedadesDeIcono) {
  return (
    <Icono {...propiedades}>
      <path d="M4 11l8-7 8 7v9H4z" />
      <path d="M10 20v-5h4v5" />
    </Icono>
  );
}

export function IconoSobre(propiedades: PropiedadesDeIcono) {
  return (
    <Icono {...propiedades}>
      <rect x="3" y="6" width="18" height="13" rx="2" />
      <path d="M3 8l9 6 9-6" />
    </Icono>
  );
}

export function IconoReloj(propiedades: PropiedadesDeIcono) {
  return (
    <Icono {...propiedades}>
      <circle cx="12" cy="12" r="8" />
      <path d="M12 8v4l3 2" />
    </Icono>
  );
}

export function IconoCuentas(propiedades: PropiedadesDeIcono) {
  return (
    <Icono {...propiedades}>
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <path d="M16 12h2" />
    </Icono>
  );
}

export function IconoMas(propiedades: PropiedadesDeIcono) {
  return (
    <Icono {...propiedades}>
      <path d="M12 5v14M5 12h14" />
    </Icono>
  );
}

export function IconoFlecha(propiedades: PropiedadesDeIcono) {
  return (
    <Icono {...propiedades}>
      <path d="M9 6l6 6-6 6" />
    </Icono>
  );
}

export function IconoTarjeta(propiedades: PropiedadesDeIcono) {
  return (
    <Icono {...propiedades}>
      <rect x="3" y="6" width="18" height="13" rx="2" />
      <path d="M3 10h18" />
    </Icono>
  );
}

export function IconoPersona(propiedades: PropiedadesDeIcono) {
  return (
    <Icono {...propiedades}>
      <circle cx="12" cy="8" r="4" />
      <path d="M4 20c1.5-4 4.5-6 8-6s6.5 2 8 6" />
    </Icono>
  );
}

export function IconoCheck(propiedades: PropiedadesDeIcono) {
  return (
    <Icono {...propiedades}>
      <path d="M5 12l5 5 9-10" />
    </Icono>
  );
}

export function IconoGasto(propiedades: PropiedadesDeIcono) {
  return (
    <Icono {...propiedades}>
      <path d="M12 5v14M5 12l7 7 7-7" />
    </Icono>
  );
}

export function IconoIngreso(propiedades: PropiedadesDeIcono) {
  return (
    <Icono {...propiedades}>
      <path d="M12 19V5M5 12l7-7 7 7" />
    </Icono>
  );
}

export function IconoEntreCuentas(propiedades: PropiedadesDeIcono) {
  return (
    <Icono {...propiedades}>
      <path d="M7 7h11l-3-3M17 17H6l3 3" />
    </Icono>
  );
}

export function IconoPrestamo(propiedades: PropiedadesDeIcono) {
  return (
    <Icono {...propiedades}>
      <circle cx="9" cy="8" r="3.5" />
      <path d="M2.5 20c1-3.5 3.5-5.5 6.5-5.5s5.5 2 6.5 5.5" />
      <path d="M17 8h5M19.5 5.5v5" />
    </Icono>
  );
}

export function IconoCerrar(propiedades: PropiedadesDeIcono) {
  return (
    <Icono {...propiedades}>
      <path d="M6 6l12 12M18 6L6 18" />
    </Icono>
  );
}

export function IconoEtiqueta(propiedades: PropiedadesDeIcono) {
  return (
    <Icono {...propiedades}>
      <path d="M3 12V4h8l10 10-8 8z" />
      <circle cx="7.5" cy="8.5" r="1.5" />
    </Icono>
  );
}

export function IconoEngrane(propiedades: PropiedadesDeIcono) {
  return (
    <Icono {...propiedades}>
      <circle cx="12" cy="12" r="3" />
      <path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M5.6 18.4L7 17M17 7l1.4-1.4" />
    </Icono>
  );
}
