'use client';

import { leerMonto } from '@presupuestos/dominio/dinero';
import { useState } from 'react';
import { Alerta } from '@/compartido/ui/atomos/alerta';
import { Boton } from '@/compartido/ui/atomos/boton';
import { HojaInferior } from '@/compartido/ui/moleculas/hoja-inferior';
import { MontoGrande } from '@/compartido/ui/moleculas/monto-grande';
import { SelectorEnHoja } from '@/compartido/ui/moleculas/selector-en-hoja';
import { montoCorto } from '@/compartido/formato/montos';
import { useAvisoDeListo } from '@/funcionalidades/registro/hooks/aviso-de-listo';
import { useEnvioDelRegistro } from '@/funcionalidades/registro/hooks/use-envio-del-registro';
import { pedidoDeCobro } from '@/funcionalidades/registro/servicios/pedidos-de-registro';
import { nombreYDetalle } from '@/funcionalidades/registro/servicios/textos-del-registro';
import type { Cobro, OpcionDeCuenta } from '../servicios/pantalla-del-inicio';

const SIN_CONEXION = 'No pudimos registrar el pago. Revisa tu conexión e inténtalo otra vez.';

type PropiedadesDelCobro = { readonly cobro: Cobro; readonly cuentas: readonly OpcionDeCuenta[]; readonly alCerrar: () => void };

export function HojaDeCobro({ cobro, cuentas, alCerrar }: PropiedadesDelCobro) {
  const { estado, guardar } = useEnvioDelRegistro();
  const { avisar } = useAvisoDeListo();
  const [texto, setTexto] = useState(montoCorto(cobro.debe).replace('$', ''));
  const [cuentaId, setCuentaId] = useState('');
  const [intentado, setIntentado] = useState(false);
  const monto = leerMonto(texto.trim());
  const errorDelMonto = monto === null || monto <= 0n ? 'Escribe cuánto te pagó.' : monto > cobro.debe ? `Solo te debía ${montoCorto(cobro.debe)}.` : undefined;
  const errorDeCuenta = cuentaId === '' ? 'Elige a qué cuenta entró.' : undefined;
  const guardando = estado.fase === 'guardando';
  const error = estado.fase === 'editando' ? estado.error : null;

  function enviar() {
    setIntentado(true);
    if (monto === null || errorDelMonto !== undefined || errorDeCuenta !== undefined) {
      return;
    }
    void guardar(pedidoDeCobro({ personaId: cobro.personaId, nombre: cobro.nombre, cuentaId, monto })).then((transaccionId) => {
      if (transaccionId !== null) {
        avisar(`Listo, ${cobro.nombre} te pagó ${montoCorto(monto)}`, transaccionId);
        alCerrar();
      }
    });
  }

  return (
    <HojaInferior titulo={`${cobro.nombre} te pagó`} alCerrar={alCerrar}>
      <MontoGrande
        etiqueta="¿Cuánto te pagó?"
        valor={texto}
        alCambiar={setTexto}
        ayuda={`Te debía ${montoCorto(cobro.debe)}`}
        mensajeDeError={intentado ? errorDelMonto : undefined}
      />
      <SelectorEnHoja
        etiqueta="¿A qué cuenta entró?"
        opciones={cuentas}
        valor={cuentaId}
        alCambiar={setCuentaId}
        mostrar={nombreYDetalle}
        mensajeDeError={intentado ? errorDeCuenta : undefined}
      />
      {error === null ? null : <Alerta>{error.startsWith('No pudimos conectar') ? SIN_CONEXION : error}</Alerta>}
      <Boton disabled={guardando} aria-busy={guardando || undefined} onClick={enviar}>
        {guardando ? 'Guardando…' : error === null ? 'Registrar pago' : 'Intentar otra vez'}
      </Boton>
    </HojaInferior>
  );
}
