'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Alerta } from '@/compartido/ui/atomos/alerta';
import { Boton } from '@/compartido/ui/atomos/boton';
import { CampoDeFecha } from '@/compartido/ui/moleculas/campo-de-fecha';
import { CampoDeTexto } from '@/compartido/ui/moleculas/campo-de-texto';
import type { ResultadoDeEditarPeriodo } from '../acciones/editar-periodo';
import type { PeriodoLeido } from '../esquemas/periodos';
import { pedidoDeEdicion } from '../servicios/editar-periodo';
import { fechaCorta } from '@/compartido/formato/fechas';

type PropiedadesDeEditar = {
  readonly periodo: PeriodoLeido;
  readonly volverA: string;
  readonly editar: (periodoId: string, cuerpo: unknown) => Promise<ResultadoDeEditarPeriodo>;
};

export function EditarPeriodo({ periodo, volverA, editar }: PropiedadesDeEditar) {
  const router = useRouter();
  const [nombre, setNombre] = useState(periodo.nombre);
  const [termina, setTermina] = useState(periodo.termina);
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<{ readonly campo: 'nombre' | 'termina' | null; readonly mensaje: string } | null>(null);
  const cerrado = periodo.estado === 'cerrado';

  function guardar() {
    if (enviando) {
      return;
    }
    const pedido = pedidoDeEdicion(periodo, { nombre, termina });
    if (pedido.tipo === 'error') {
      setError(pedido);
      return;
    }
    setEnviando(true);
    setError(null);
    void editar(periodo.id, pedido.cuerpo).then((resultado) => {
      setEnviando(false);
      if (resultado.tipo === 'listo') {
        router.replace(volverA);
        return;
      }
      setError({ campo: null, mensaje: resultado.mensaje });
    });
  }

  return (
    <div className="flex flex-1 flex-col gap-4">
      <CampoDeTexto
        etiqueta="Nombre"
        value={nombre}
        maxLength={60}
        mensajeDeError={error?.campo === 'nombre' ? error.mensaje : undefined}
        onChange={(evento) => {
          setNombre(evento.target.value);
        }}
      />
      {cerrado ? (
        <p className="m-0 px-1 text-[13px] text-tenue">Este periodo ya está cerrado: solo puedes cambiarle el nombre.</p>
      ) : (
        <>
          <CampoDeFecha
            etiqueta="¿Cuándo termina?"
            defaultValue={periodo.termina}
            min={periodo.inicia}
            mensajeDeError={error?.campo === 'termina' ? error.mensaje : undefined}
            onChange={(evento) => {
              setTermina(evento.target.value);
            }}
          />
          <p className="m-0 px-1 text-[13px] leading-relaxed text-tenue">
            Empieza el {fechaCorta(periodo.inicia)}. Si te pagan unos días después, alarga el periodo para seguir registrando sin cerrarlo.
          </p>
        </>
      )}
      <div className="mt-auto flex flex-col gap-3">
        {error === null || error.campo !== null ? null : <Alerta>{error.mensaje}</Alerta>}
        <Boton disabled={enviando} onClick={guardar}>
          {enviando ? 'Guardando…' : 'Guardar cambios'}
        </Boton>
      </div>
    </div>
  );
}
