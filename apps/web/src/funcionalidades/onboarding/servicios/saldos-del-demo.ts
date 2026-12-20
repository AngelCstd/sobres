import { type Centavos, centavos } from '@presupuestos/dominio/dinero';
import { type EstadoDeOnboarding, POR_REPARTIR, type ParteDemo } from './onboarding';

function sumar(montos: readonly Centavos[]): Centavos {
  return centavos(montos.reduce<bigint>((total, monto) => total + monto, 0n));
}

function partesDe(estado: EstadoDeOnboarding): readonly ParteDemo[] {
  return estado.pagos.flatMap((pago) => pago.partes);
}

function salidasDelSobre(estado: EstadoDeOnboarding, sobreId: string): Centavos {
  return sumar(partesDe(estado).filter((parte) => parte.sobreId === sobreId).map((parte) => parte.monto));
}

export function porRepartir(estado: EstadoDeOnboarding): Centavos {
  const entradas = sumar(estado.cuentas.flatMap((cuenta) => (cuenta.tipo === 'efectivo' ? [cuenta.saldo] : [])));
  const asignado = sumar(estado.sobres.map((sobre) => sobre.asignado));
  return centavos(entradas - asignado - salidasDelSobre(estado, POR_REPARTIR));
}

export function disponibleDelSobre(estado: EstadoDeOnboarding, sobreId: string): Centavos {
  if (sobreId === POR_REPARTIR) {
    return porRepartir(estado);
  }
  const sobre = estado.sobres.find((candidato) => candidato.id === sobreId);
  return sobre === undefined ? centavos(0n) : centavos(sobre.asignado - salidasDelSobre(estado, sobreId));
}

export function loQueTeDebe(estado: EstadoDeOnboarding, personaId: string): Centavos {
  const persona = estado.cuentas.find((cuenta) => cuenta.id === personaId);
  const inicial = persona?.tipo === 'persona' ? persona.meDebe : centavos(0n);
  const prestado = sumar(
    partesDe(estado).flatMap((parte) => (parte.tipo === 'prestamo' && parte.personaId === personaId ? [parte.monto] : [])),
  );
  return centavos(inicial + prestado);
}

export function faltaPorRepartir(total: Centavos, partes: readonly ParteDemo[]): Centavos {
  return centavos(total - sumar(partes.map((parte) => parte.monto)));
}
