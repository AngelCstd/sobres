import { negar } from '@presupuestos/dominio/dinero';
import type { DemoParaPasar } from '../esquemas/demo-para-pasar';
import type { CuentaDemo, EstadoDeOnboarding } from './onboarding';
import type { Seleccion } from './resumen-del-demo';

function saldoInicialDe(cuenta: CuentaDemo): bigint {
  switch (cuenta.tipo) {
    case 'efectivo':
      return cuenta.saldo;
    case 'tarjeta':
      return negar(cuenta.deuda);
    case 'persona':
      return cuenta.meDebe;
    case 'ingreso':
      return 0n;
  }
}

export function demoParaPasar(estado: EstadoDeOnboarding, seleccion: Seleccion): DemoParaPasar | null {
  if (estado.periodo === null) {
    return null;
  }
  const elegido = ({ id }: { readonly id: string }) => seleccion.has(id);
  return {
    periodo: estado.periodo,
    cuentas: estado.cuentas.filter(elegido).map((cuenta) => ({
      id: cuenta.id,
      tipo: cuenta.tipo,
      nombre: cuenta.nombre,
      diaDeCorte: cuenta.tipo === 'tarjeta' ? cuenta.diaDeCorte : null,
      diaLimite: cuenta.tipo === 'tarjeta' ? cuenta.diaLimite : null,
      saldoInicial: String(saldoInicialDe(cuenta)),
    })),
    categorias: estado.categorias.filter(elegido).map((categoria) => ({
      id: categoria.id,
      nombre: categoria.nombre,
      color: categoria.tono,
      icono: categoria.icono,
    })),
    sobres: estado.sobres.filter(elegido).map((sobre) => ({
      id: sobre.id,
      nombre: sobre.nombre,
      tipo: sobre.tipo,
      meta: String(sobre.meta),
      asignado: String(sobre.asignado),
    })),
    pagos: estado.pagos.filter(elegido).map((pago) => ({
      ...pago,
      partes: pago.partes.map((parte) => ({ ...parte, monto: String(parte.monto) })),
    })),
  };
}
