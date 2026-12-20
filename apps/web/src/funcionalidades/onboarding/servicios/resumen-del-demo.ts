import { type Centavos, centavos, formatearMonto, negar } from '@presupuestos/dominio/dinero';
import { type CuentaDemo, type EstadoDeOnboarding, type PagoDemo, POR_REPARTIR } from './onboarding';

export type Seleccion = ReadonlySet<string>;

export type ElementoDelResumen = {
  readonly clave: string;
  readonly titulo: string;
  readonly detalle: string;
  readonly bloqueado: boolean;
};

export type GrupoDelResumen = {
  readonly titulo: string;
  readonly nota?: string;
  readonly elementos: readonly ElementoDelResumen[];
};

const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];

const NUMEROS_DE_MES = ['01', '02', '03', '04', '05', '06', '07', '08', '09', '10', '11', '12'];

function diaYMes(fecha: string): string {
  const [, mes = '', dia = ''] = fecha.split('-');
  return `${dia.replace(/^0/, '')} de ${MESES[NUMEROS_DE_MES.indexOf(mes)] ?? ''}`;
}

function detalleDeCuenta(cuenta: CuentaDemo): string {
  switch (cuenta.tipo) {
    case 'efectivo':
      return `Efectivo o débito · ${formatearMonto(cuenta.saldo)}`;
    case 'tarjeta':
      return `Tarjeta · corte ${String(cuenta.diaDeCorte)}, límite ${String(cuenta.diaLimite)}`;
    case 'persona':
      if (cuenta.meDebe > 0n) {
        return `Persona · te debe ${formatearMonto(cuenta.meDebe)}`;
      }
      return cuenta.meDebe < 0n ? `Persona · le debes ${formatearMonto(negar(cuenta.meDebe))}` : 'Persona · a mano';
    case 'ingreso':
      return 'Fuente de ingreso';
  }
}

function totalDe(pago: PagoDemo): Centavos {
  return centavos(pago.partes.reduce<bigint>((suma, parte) => suma + parte.monto, 0n));
}

export function dependenciasDe(pago: PagoDemo): readonly string[] {
  const claves = new Set<string>([pago.cuentaId]);
  for (const parte of pago.partes) {
    if (parte.sobreId !== POR_REPARTIR) {
      claves.add(parte.sobreId);
    }
    if (parte.tipo === 'gasto' && parte.categoriaId !== null) {
      claves.add(parte.categoriaId);
    }
    if (parte.tipo === 'prestamo') {
      claves.add(parte.personaId);
    }
  }
  return [...claves];
}

export function gruposDelResumen(estado: EstadoDeOnboarding): readonly GrupoDelResumen[] {
  const grupos: GrupoDelResumen[] = [];
  if (estado.periodo !== null) {
    grupos.push({
      titulo: 'Periodo',
      nota: 'El periodo siempre se pasa: todo lo demás vive dentro de él.',
      elementos: [
        {
          clave: 'periodo',
          titulo: estado.periodo.nombre,
          detalle: `${diaYMes(estado.periodo.inicia)} al ${diaYMes(estado.periodo.termina)}`,
          bloqueado: true,
        },
      ],
    });
  }
  grupos.push({
    titulo: 'Cuentas',
    elementos: estado.cuentas.map((cuenta) => ({ clave: cuenta.id, titulo: cuenta.nombre, detalle: detalleDeCuenta(cuenta), bloqueado: false })),
  });
  grupos.push({
    titulo: 'Sobres y categorías',
    elementos: [
      ...estado.sobres.map((sobre) => ({
        clave: sobre.id,
        titulo: sobre.nombre,
        detalle: `${sobre.tipo === 'gasto' ? 'Sobre para gastar' : 'Sobre para ahorrar'} · le pones ${formatearMonto(sobre.asignado)}`,
        bloqueado: false,
      })),
      ...estado.categorias.map((categoria) => ({
        clave: categoria.id,
        titulo: `${categoria.icono} ${categoria.nombre}`,
        detalle: 'Categoría',
        bloqueado: false,
      })),
    ],
  });
  if (estado.pagos.length > 0) {
    grupos.push({
      titulo: 'Movimientos de práctica',
      nota: 'Los dejamos fuera porque eran de práctica. Márcalos si de verdad pasaron.',
      elementos: estado.pagos.map((pago) => ({
        clave: pago.id,
        titulo: pago.descripcion,
        detalle: `${formatearMonto(totalDe(pago))} · ${pago.partes.length === 1 ? '1 parte' : `${String(pago.partes.length)} partes`}`,
        bloqueado: false,
      })),
    });
  }
  return grupos.filter((grupo) => grupo.elementos.length > 0);
}

export function seleccionInicial(estado: EstadoDeOnboarding): Seleccion {
  const claves = gruposDelResumen(estado).flatMap((grupo) => grupo.elementos.map((elemento) => elemento.clave));
  const practica = new Set(estado.pagos.map((pago) => pago.id));
  return new Set(claves.filter((clave) => !practica.has(clave)));
}

export function alternar(estado: EstadoDeOnboarding, seleccion: Seleccion, clave: string): Seleccion {
  if (clave === 'periodo') {
    return seleccion;
  }
  const nueva = new Set(seleccion);
  const pago = estado.pagos.find((candidato) => candidato.id === clave);
  if (nueva.has(clave)) {
    nueva.delete(clave);
    for (const dependiente of estado.pagos) {
      if (dependenciasDe(dependiente).includes(clave)) {
        nueva.delete(dependiente.id);
      }
    }
    return nueva;
  }
  nueva.add(clave);
  if (pago !== undefined) {
    for (const necesaria of dependenciasDe(pago)) {
      nueva.add(necesaria);
    }
  }
  return nueva;
}

export function cuantasCosas(seleccion: Seleccion): number {
  return seleccion.size;
}
