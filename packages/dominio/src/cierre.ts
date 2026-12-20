import { type Centavos, centavos, negar } from './dinero.js';
import { FaltaDecisionDeNegativo } from './errores.js';
import type { MovimientoPresupuestoBorrador } from './presupuesto.js';

export type DecisionDeNegativo = 'cubrir_con_por_repartir' | 'pasar_al_siguiente_periodo';

export interface SobreAlCierre {
  readonly sobreId: string;
  readonly tipo: 'gasto' | 'ahorro' | 'por_repartir' | 'pago_tarjeta';
  readonly saldo: Centavos;
}

function regresarSobrante(sobre: SobreAlCierre, porRepartirId: string): MovimientoPresupuestoBorrador[] {
  return [
    { sobreId: sobre.sobreId, monto: negar(sobre.saldo), clase: 'cierre' },
    { sobreId: porRepartirId, monto: sobre.saldo, clase: 'cierre' },
  ];
}

function cubrirNegativo(sobre: SobreAlCierre, porRepartirId: string): MovimientoPresupuestoBorrador[] {
  return [
    { sobreId: porRepartirId, monto: sobre.saldo, clase: 'cobertura' },
    { sobreId: sobre.sobreId, monto: negar(sobre.saldo), clase: 'cobertura' },
  ];
}

const TIPOS_QUE_PIDEN_DECISION_SI_QUEDAN_NEGATIVOS: readonly SobreAlCierre['tipo'][] = ['gasto', 'ahorro', 'pago_tarjeta'];

function pideDecision(sobre: SobreAlCierre): boolean {
  return sobre.saldo < 0n && TIPOS_QUE_PIDEN_DECISION_SI_QUEDAN_NEGATIVOS.includes(sobre.tipo);
}

function seVaciaAlCerrar(sobre: SobreAlCierre): boolean {
  return sobre.tipo === 'gasto' && sobre.saldo > 0n;
}

export function sobresEnNegativoPorDecidir(sobres: readonly SobreAlCierre[]): string[] {
  return sobres.filter(pideDecision).map((sobre) => sobre.sobreId);
}

export function cerrarPeriodo(datos: {
  sobres: readonly SobreAlCierre[];
  porRepartirId: string;
  decisiones: ReadonlyMap<string, DecisionDeNegativo>;
}): MovimientoPresupuestoBorrador[] {
  const [primero, ...resto] = sobresEnNegativoPorDecidir(datos.sobres).filter((sobreId) => !datos.decisiones.has(sobreId));
  if (primero !== undefined) {
    throw new FaltaDecisionDeNegativo([primero, ...resto]);
  }
  return datos.sobres
    .filter((sobre) => seVaciaAlCerrar(sobre) || pideDecision(sobre))
    .flatMap((sobre) => {
      if (seVaciaAlCerrar(sobre)) {
        return regresarSobrante(sobre, datos.porRepartirId);
      }
      return datos.decisiones.get(sobre.sobreId) === 'cubrir_con_por_repartir' ? cubrirNegativo(sobre, datos.porRepartirId) : [];
    });
}

export const ALIAS_DE_DECISION: Readonly<Record<string, DecisionDeNegativo>> = {
  cubrir: 'cubrir_con_por_repartir',
  arrastrar: 'pasar_al_siguiente_periodo',
  cubrir_con_por_repartir: 'cubrir_con_por_repartir',
  pasar_al_siguiente_periodo: 'pasar_al_siguiente_periodo',
};

export interface SaldoDeSobreAlCierre {
  readonly sobreId: string;
  readonly monto: Centavos;
}

export interface VistaPreviaDelCierre {
  readonly sobrantes: readonly SaldoDeSobreAlCierre[];
  readonly negativos: readonly (SaldoDeSobreAlCierre & { readonly tipo: SobreAlCierre['tipo'] })[];
  readonly porRepartir: Centavos;
  readonly porRepartirConSobrantes: Centavos;
}

export function vistaPreviaDelCierre(sobres: readonly SobreAlCierre[]): VistaPreviaDelCierre {
  const sobrantes = sobres.filter(seVaciaAlCerrar).map((sobre) => ({ sobreId: sobre.sobreId, monto: sobre.saldo }));
  const porRepartir = sobres
    .filter((sobre) => sobre.tipo === 'por_repartir')
    .reduce<bigint>((suma, sobre) => suma + sobre.saldo, 0n);
  return {
    sobrantes,
    negativos: sobres.filter(pideDecision).map((sobre) => ({ sobreId: sobre.sobreId, tipo: sobre.tipo, monto: sobre.saldo })),
    porRepartir: centavos(porRepartir),
    porRepartirConSobrantes: centavos(sobrantes.reduce<bigint>((suma, sobrante) => suma + sobrante.monto, porRepartir)),
  };
}
