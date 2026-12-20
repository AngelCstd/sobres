'use client';

import { useState } from 'react';
import { Alerta } from '@/compartido/ui/atomos/alerta';
import { Boton } from '@/compartido/ui/atomos/boton';
import { useGuardado } from '@/compartido/ui/hooks/use-guardado';
import { ListaBlanca } from '@/funcionalidades/sobres/componentes/seccion';
import { useAccionesDeCuentas } from '../hooks/acciones-de-cuentas';
import { TITULO_POR_TIPO, ICONO_POR_TIPO } from '../servicios/textos-de-cuentas';
import type { CuentaPropia } from '../servicios/leer-cuentas';

export function CuentasArchivadas({ cuentas }: { readonly cuentas: readonly CuentaPropia[] }) {
  const acciones = useAccionesDeCuentas();
  const { ocupado, error, guardar } = useGuardado();
  const [enCurso, setEnCurso] = useState<string | null>(null);

  if (cuentas.length === 0) {
    return <p className="m-0 rounded-tarjeta border border-dashed border-borde px-4 py-3.5 text-sm leading-relaxed text-tenue">No tienes cuentas archivadas.</p>;
  }

  function reactivar(cuentaId: string) {
    setEnCurso(cuentaId);
    void guardar(() => acciones.reactivar(cuentaId)).then(() => {
      setEnCurso(null);
    });
  }

  return (
    <>
      {error === null ? null : <Alerta>{error}</Alerta>}
      <ListaBlanca>
        {cuentas.map((cuenta) => (
          <li key={cuenta.id} className="flex min-h-16 items-center gap-3 border-t border-fondo px-4 py-3 first:border-t-0">
            <span aria-hidden="true" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-pastilla bg-fondo text-lg">
              {cuenta.icono ?? ICONO_POR_TIPO[cuenta.tipo]}
            </span>
            <span className="flex min-w-0 flex-1 flex-col gap-0.5">
              <b className="truncate text-[15px] font-semibold">{cuenta.nombre}</b>
              <span className="text-[13px] text-tenue">{TITULO_POR_TIPO[cuenta.tipo]}</span>
            </span>
            <Boton
              variante="chip"
              tamano="mini"
              className="w-auto"
              aria-label={`Reactivar ${cuenta.nombre}`}
              disabled={ocupado}
              onClick={() => {
                reactivar(cuenta.id);
              }}
            >
              {enCurso === cuenta.id ? 'Un momento…' : 'Reactivar'}
            </Boton>
          </li>
        ))}
      </ListaBlanca>
    </>
  );
}
