import { centavos, negar } from '@presupuestos/dominio/dinero';
import type { EnviarALaApi } from '@/compartido/api/contrato';
import { montoCorto } from '@/compartido/formato/montos';
import type { OpcionEnHoja } from '@/compartido/ui/moleculas/selector-en-hoja';
import { leerCuentas } from '@/funcionalidades/cuentas/servicios/leer-cuentas';
import { leerSobres } from '@/funcionalidades/sobres/servicios/leer-sobres';
import { type OpcionDeSobre, opcionesParaMover } from '@/funcionalidades/sobres/servicios/opciones-de-sobres';
import { esquemaDeTarjetasConCiclo } from '../esquemas/hojas-rapidas';
import type { DatosDeTarjeta } from './hojas-rapidas';

export type DatosRapidos = {
  readonly cuentas: readonly OpcionEnHoja[];
  readonly sobres: readonly OpcionDeSobre[];
  readonly ahorros?: readonly OpcionDeSobre[];
  readonly tarjetas: Readonly<Record<string, DatosDeTarjeta & { readonly pagoId: string | null }>>;
};

export async function leerDatosRapidos(enviar: EnviarALaApi): Promise<DatosRapidos | null> {
  const [sobres, cuentas, tarjetas] = await Promise.all([leerSobres(enviar), leerCuentas(enviar), enviar({ metodo: 'GET', ruta: '/tarjetas' })]);
  if (sobres.tipo !== 'listo' || cuentas.tipo !== 'listo' || !tarjetas.ok) {
    return null;
  }
  const conCiclo = esquemaDeTarjetasConCiclo.safeParse(tarjetas.datos);
  if (!conCiclo.success) {
    return null;
  }
  const pagos = sobres.datos.sobres.filter((fila) => fila.sobre.tipo === 'pago_tarjeta');
  return {
    cuentas: cuentas.datos.filter((cuenta) => cuenta.tipo === 'efectivo').map((cuenta) => ({ valor: cuenta.id, titulo: cuenta.nombre, detalle: montoCorto(cuenta.saldo) })),
    sobres: opcionesParaMover(sobres.datos.sobres),
    ahorros: opcionesParaMover(sobres.datos.sobres.filter((fila) => fila.sobre.tipo === 'ahorro')),
    tarjetas: Object.fromEntries(
      conCiclo.data.map((tarjeta) => {
        const pago = pagos.find((fila) => fila.sobre.cuentaTarjetaId === tarjeta.id);
        return [
          tarjeta.id,
          {
            debes: tarjeta.saldo < 0n ? negar(tarjeta.saldo) : centavos(0n),
            delCorte: tarjeta.ciclo?.porPagarDelCorte ?? null,
            fechaLimite: tarjeta.ciclo?.fechaLimite ?? null,
            apartado: pago?.estado.saldo ?? centavos(0n),
            pagoId: pago?.sobre.id ?? null,
          },
        ];
      }),
    ),
  };
}
