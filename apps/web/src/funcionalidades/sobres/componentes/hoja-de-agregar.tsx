'use client';

import { type Centavos, leerMonto } from '@presupuestos/dominio/dinero';
import { useState } from 'react';
import { Alerta } from '@/compartido/ui/atomos/alerta';
import { Boton } from '@/compartido/ui/atomos/boton';
import { GrupoDePastillas } from '@/compartido/ui/moleculas/grupo-de-pastillas';
import { HojaInferior } from '@/compartido/ui/moleculas/hoja-inferior';
import { MontoGrande } from '@/compartido/ui/moleculas/monto-grande';
import { montoCorto } from '@/compartido/formato/montos';
import { useEnvioDeSobres } from '../hooks/use-envio-de-sobres';

type Modo = 'falta' | 'otra';

const MODOS: readonly { readonly valor: Modo; readonly texto: string }[] = [
  { valor: 'falta', texto: 'Lo que falta' },
  { valor: 'otra', texto: 'Otra cantidad' },
];

type PropiedadesDeAgregar = {
  readonly sobreId: string;
  readonly nombre: string;
  readonly falta: Centavos;
  readonly sinSobre: Centavos;
  readonly alTerminar: (texto: string | null, grupoId?: string | null) => void;
};

export function HojaDeAgregar({ sobreId, nombre, falta, sinSobre, alTerminar }: PropiedadesDeAgregar) {
  const { acciones, enviando, error, enviar } = useEnvioDeSobres();
  const [modo, setModo] = useState<Modo>(falta > 0n ? 'falta' : 'otra');
  const [texto, setTexto] = useState('');
  const monto = modo === 'falta' ? falta : leerMonto(texto.trim());
  const valido = monto !== null && monto > 0n;

  return (
    <HojaInferior
      titulo={`Agregar a ${nombre}`}
      alCerrar={() => {
        alTerminar(null);
      }}
    >
      {modo === 'falta' ? (
        <div className="flex flex-col items-center gap-1.5 py-1 text-center">
          <span className="text-5xl leading-none font-bold tracking-tight">{montoCorto(falta)}</span>
          <span className="text-[13px] text-tenue">Le faltan {montoCorto(falta)} para la meta</span>
        </div>
      ) : (
        <MontoGrande etiqueta="¿Cuánto le agregas?" valor={texto} alCambiar={setTexto} {...(falta > 0n ? { ayuda: `Le faltan ${montoCorto(falta)} para la meta` } : {})} />
      )}
      {falta > 0n ? <GrupoDePastillas leyenda="¿Cuánto?" nombre="modo-de-agregar" opciones={MODOS} valor={modo} alCambiar={setModo} /> : null}
      <p className="m-0 rounded-control bg-aviso px-3.5 py-3 text-sm text-aviso-texto">
        Sale de lo que tienes sin sobre: <b>{montoCorto(sinSobre)}</b>.
      </p>
      {error === null ? null : <Alerta>{error}</Alerta>}
      <Boton
        disabled={!valido || enviando}
        onClick={() => {
          if (!valido) {
            return;
          }
          void enviar((clave) => acciones.asignar([{ sobreId, montoCentavos: String(monto) }], clave)).then((salio) => {
            if (salio !== false) {
              alTerminar(`Listo, agregaste ${montoCorto(monto)} a ${nombre}`, salio.grupoId);
            }
          });
        }}
      >
        {enviando ? 'Agregando…' : valido ? `Agregar ${montoCorto(monto)}` : 'Agregar dinero'}
      </Boton>
    </HojaInferior>
  );
}
