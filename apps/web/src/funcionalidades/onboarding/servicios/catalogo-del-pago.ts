import { formatearMonto, negar } from '@presupuestos/dominio/dinero';
import { type CategoriaDemo, type EstadoDeOnboarding, POR_REPARTIR } from './onboarding';
import { disponibleDelSobre, loQueTeDebe } from './saldos-del-demo';

export type OpcionDelCatalogo = {
  readonly valor: string;
  readonly titulo: string;
  readonly detalle: string;
  readonly nota?: string | undefined;
  readonly icono?: string | undefined;
  readonly saldo?: string | undefined;
};

export type CatalogoDelPago = {
  readonly tarjetas?: readonly string[];
  readonly cuentas: readonly OpcionDelCatalogo[];
  readonly sobresParaGastar: readonly OpcionDelCatalogo[];
  readonly sobresParaPrestar: readonly OpcionDelCatalogo[];
  readonly personas: readonly OpcionDelCatalogo[];
  readonly categorias: readonly CategoriaDemo[];
};

function textoDeDeuda(estado: EstadoDeOnboarding, personaId: string): string {
  const meDebe = loQueTeDebe(estado, personaId);
  if (meDebe > 0n) {
    return `Ya te debe ${formatearMonto(meDebe)}`;
  }
  return meDebe < 0n ? `Le debes ${formatearMonto(negar(meDebe))}` : 'Hoy están a mano';
}

function quedan(estado: EstadoDeOnboarding, sobreId: string): string {
  return `Quedan ${formatearMonto(disponibleDelSobre(estado, sobreId))}`;
}

export function catalogoDelPago(estado: EstadoDeOnboarding): CatalogoDelPago {
  const sobresParaGastar = estado.sobres.map((sobre) => ({ valor: sobre.id, titulo: sobre.nombre, detalle: quedan(estado, sobre.id) }));
  return {
    cuentas: estado.cuentas.flatMap((cuenta) => {
      if (cuenta.tipo === 'efectivo') {
        return [{ valor: cuenta.id, titulo: cuenta.nombre, detalle: 'Efectivo o débito' }];
      }
      return cuenta.tipo === 'tarjeta' ? [{ valor: cuenta.id, titulo: cuenta.nombre, detalle: 'Tarjeta de crédito' }] : [];
    }),
    sobresParaGastar,
    sobresParaPrestar: [{ valor: POR_REPARTIR, titulo: 'Por repartir', detalle: `Hay ${formatearMonto(disponibleDelSobre(estado, POR_REPARTIR))}` }, ...sobresParaGastar],
    personas: estado.cuentas.flatMap((cuenta) =>
      cuenta.tipo === 'persona' ? [{ valor: cuenta.id, titulo: cuenta.nombre, detalle: textoDeDeuda(estado, cuenta.id) }] : [],
    ),
    categorias: estado.categorias,
  };
}

export function nombreEnElCatalogo(opciones: readonly OpcionDelCatalogo[], valor: string): string {
  return opciones.find((opcion) => opcion.valor === valor)?.titulo ?? '';
}

export function idDeLaPersona(personas: readonly OpcionDelCatalogo[], nombre: string | null): string {
  return nombre === null ? '' : (personas.find((persona) => persona.titulo === nombre)?.valor ?? '');
}
