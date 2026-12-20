'use client';

import { type Centavos, leerMonto, negar } from '@presupuestos/dominio/dinero';
import { useState } from 'react';
import { montoCorto } from '@/compartido/formato/montos';
import { GrupoDePastillas } from '@/compartido/ui/moleculas/grupo-de-pastillas';
import { SelectorEnHoja } from '@/compartido/ui/moleculas/selector-en-hoja';
import { nombreYDetalle } from '@/funcionalidades/registro/servicios/textos-del-registro';
import { montoParaEditar } from '@/funcionalidades/sobres/servicios/guardar-sobres';
import { errorDelOrigen } from '@/funcionalidades/sobres/servicios/opciones-de-sobres';
import { useEnvioRapido } from '../hooks/use-envio-rapido';
import { pedidoDeLePague, pedidoDeMePago } from '../servicios/hojas-rapidas';
import type { DatosRapidos } from '../servicios/leer-datos-rapidos';
import { HojaRapida } from './hoja-rapida';

type Cuanto = 'todo' | 'parte';

type PropiedadesDePersona = {
  readonly persona: { readonly id: string; readonly nombre: string };
  readonly saldo: Centavos;
  readonly datos: DatosRapidos;
  readonly alCerrar: () => void;
};

function useCuanto(total: Centavos) {
  const [cuanto, setCuanto] = useState<Cuanto>('todo');
  const [texto, setTexto] = useState(montoParaEditar(total));
  const monto = leerMonto(texto.trim());
  const pasado = monto !== null && monto > total;
  return {
    cuanto,
    texto,
    monto: monto !== null && monto > 0n && !pasado ? monto : null,
    errorDelMonto: pasado ? `Es más de los ${montoCorto(total)} pendientes.` : undefined,
    elegir: (valor: Cuanto) => {
      setCuanto(valor);
      setTexto(valor === 'todo' ? montoParaEditar(total) : '');
    },
    escribir: (valor: string) => {
      setTexto(valor);
      setCuanto(leerMonto(valor.trim()) === total ? 'todo' : 'parte');
    },
  };
}

export function HojaLePague({ persona, saldo, datos, alCerrar }: PropiedadesDePersona) {
  const debes = saldo < 0n ? negar(saldo) : saldo;
  const cuanto = useCuanto(debes);
  const envio = useEnvioRapido(alCerrar);
  const [cuentaId, setCuentaId] = useState('');
  const [sobreId, setSobreId] = useState('');
  const errorDelSobre = errorDelOrigen(datos.sobres.find((opcion) => opcion.valor === sobreId), cuanto.monto);
  const listo = cuanto.monto !== null && cuentaId !== '' && sobreId !== '' && errorDelSobre === undefined;
  return (
    <HojaRapida
      titulo={`Le pagaste a ${persona.nombre}`}
      etiquetaDelMonto="¿Cuánto le pagaste?"
      monto={cuanto.texto}
      alCambiarMonto={cuanto.escribir}
      ayuda={cuanto.errorDelMonto ?? `Le debes ${montoCorto(debes)}`}
      error={envio.error}
      enviando={envio.enviando}
      listo={listo}
      boton="Registrar pago"
      alCerrar={alCerrar}
      alEnviar={() => {
        if (cuanto.monto === null || !listo) {
          return;
        }
        envio.enviar(pedidoDeLePague({ persona, cuentaId, sobreId, monto: cuanto.monto }), `Listo, le pagaste ${montoCorto(cuanto.monto)} a ${persona.nombre}`);
      }}
    >
      <GrupoDePastillas<Cuanto> leyenda="¿Cuánto?" nombre="cuanto" opciones={[{ valor: 'todo', texto: 'Le pagué todo' }, { valor: 'parte', texto: 'Una parte' }]} valor={cuanto.cuanto} alCambiar={cuanto.elegir} />
      <SelectorEnHoja etiqueta="¿De qué cuenta salió?" opciones={datos.cuentas} valor={cuentaId} alCambiar={setCuentaId} mostrar={nombreYDetalle} />
      <SelectorEnHoja etiqueta="¿De qué sobre?" opciones={datos.sobres} valor={sobreId} alCambiar={setSobreId} mostrar={nombreYDetalle} mensajeDeError={errorDelSobre} />
    </HojaRapida>
  );
}

export function HojaMePago({ persona, saldo, datos, alCerrar }: PropiedadesDePersona) {
  const cuanto = useCuanto(saldo);
  const envio = useEnvioRapido(alCerrar);
  const [cuentaId, setCuentaId] = useState('');
  const listo = cuanto.monto !== null && cuentaId !== '';
  return (
    <HojaRapida
      titulo={`${persona.nombre} te pagó`}
      etiquetaDelMonto="¿Cuánto te pagó?"
      monto={cuanto.texto}
      alCambiarMonto={cuanto.escribir}
      ayuda={cuanto.errorDelMonto ?? `Te debía ${montoCorto(saldo)}`}
      error={envio.error}
      enviando={envio.enviando}
      listo={listo}
      boton="Registrar pago"
      alCerrar={alCerrar}
      alEnviar={() => {
        if (cuanto.monto === null || !listo) {
          return;
        }
        envio.enviar(pedidoDeMePago({ persona, cuentaId, monto: cuanto.monto }), `Listo, ${persona.nombre} te pagó ${montoCorto(cuanto.monto)}`);
      }}
    >
      <GrupoDePastillas<Cuanto> leyenda="¿Cuánto?" nombre="cuanto" opciones={[{ valor: 'todo', texto: 'Todo' }, { valor: 'parte', texto: 'Una parte' }]} valor={cuanto.cuanto} alCambiar={cuanto.elegir} />
      <SelectorEnHoja etiqueta="¿A qué cuenta entró?" opciones={datos.cuentas} valor={cuentaId} alCambiar={setCuentaId} mostrar={nombreYDetalle} />
    </HojaRapida>
  );
}
