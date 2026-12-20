'use client';

import { type ReactNode, useState } from 'react';
import { Alerta } from '@/compartido/ui/atomos/alerta';
import { useAvisoDeListo } from '../hooks/aviso-de-listo';
import { useEnvioDelRegistro } from '../hooks/use-envio-del-registro';
import { useVolver } from '../hooks/use-volver';
import type { PedidoDeRegistro } from '../servicios/pedidos-de-registro';
import { HojaDeIngresoGuardado, type IngresoGuardado } from './hoja-de-ingreso-guardado';
import { PeriodoTerminado } from './periodo-terminado';

export type Despues = { readonly texto: string; readonly ingreso?: IngresoGuardado };

export type Captura = {
  readonly guardar: (pedido: PedidoDeRegistro, despues: Despues) => void;
  readonly guardando: boolean;
  readonly fallo: boolean;
};

type PropiedadesDePantalla = {
  readonly periodo: string;
  readonly alCorregir?: (transaccionId: string) => void;
  readonly children: (captura: Captura) => ReactNode;
};

export function PantallaDelRegistro({ periodo, alCorregir, children }: PropiedadesDePantalla) {
  const { avisar } = useAvisoDeListo();
  const volver = useVolver();
  const [pendiente, setPendiente] = useState<(Despues & { readonly transaccionId: string }) | null>(null);
  const envio = useEnvioDelRegistro();
  const { estado } = envio;

  function terminar(despues: Despues, transaccionId: string) {
    if (alCorregir !== undefined) {
      avisar('Listo, quedó corregido', null);
      alCorregir(transaccionId);
      return;
    }
    if (despues.ingreso !== undefined) {
      setPendiente({ ...despues, transaccionId });
      return;
    }
    avisar(despues.texto, transaccionId);
    volver();
  }

  if (estado.fase === 'periodo_terminado') {
    return <PeriodoTerminado nombre={periodo} />;
  }
  const error = estado.fase === 'editando' ? estado.error : null;
  return (
    <>
      {error === null ? null : <Alerta>{error}</Alerta>}
      {children({
        guardar: (pedido, despues) => {
          void envio.guardar(pedido).then((transaccionId) => {
            if (transaccionId !== null) {
              terminar(despues, transaccionId);
            }
          });
        },
        guardando: estado.fase === 'guardando',
        fallo: error !== null,
      })}
      {pendiente?.ingreso === undefined ? null : (
        <HojaDeIngresoGuardado
          ingreso={pendiente.ingreso}
          alTerminar={() => {
            avisar(pendiente.texto, pendiente.transaccionId);
            volver();
          }}
        />
      )}
    </>
  );
}
