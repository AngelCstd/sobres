'use client';

import type { Centavos } from '@presupuestos/dominio/dinero';
import { type ReactNode, useState } from 'react';
import { montoCorto } from '@/compartido/formato/montos';
import { idAleatorio } from '@/compartido/ids';
import { useSesion } from '@/compartido/sesion/contexto-de-sesion';
import { Alerta } from '@/compartido/ui/atomos/alerta';
import { BarraDeProgreso } from '@/compartido/ui/atomos/barra-de-progreso';
import { Boton } from '@/compartido/ui/atomos/boton';
import { BotonRedondo } from '@/compartido/ui/atomos/boton-redondo';
import { Enlace } from '@/compartido/ui/atomos/enlace';
import { IconoAtras, IconoCerrar } from '@/compartido/ui/atomos/iconos';
import { CampoDeFecha } from '@/compartido/ui/moleculas/campo-de-fecha';
import { CampoDeTexto } from '@/compartido/ui/moleculas/campo-de-texto';
import { GrupoDePastillas } from '@/compartido/ui/moleculas/grupo-de-pastillas';
import { RUTAS } from '@/funcionalidades/navegacion/servicios/rutas';
import { useEnCliente } from '@/funcionalidades/onboarding/hooks/use-onboarding-guardado';
import { ListaBlanca } from '@/funcionalidades/sobres/componentes/seccion';
import type { ResultadoDelCierre } from '../acciones/cerrar-periodo';
import type { AvanceDelCierre, Decision, VistaPrevia } from '../esquemas/periodos';
import { borrarAvance, useAvanceDelCierre } from '../hooks/use-avance-del-cierre';
import {
  type AccionDelCierre,
  cuerpoDelCierre,
  nombreDelMes,
  PASOS_DEL_CIERRE,
  type PasosDelCierre,
  quedaPorRepartir,
  siguienteElegido,
  textoDeLasFechas,
} from '../servicios/cierre';
import { Cifras, FilaDeSobre } from './encabezado';

export type CerrarPeriodo = (periodoId: string, cuerpo: unknown, clave: string) => Promise<ResultadoDelCierre>;

type PropiedadesDelCierre = { readonly pasos: PasosDelCierre; readonly vista: VistaPrevia; readonly cerrar: CerrarPeriodo };

type Despachar = (accion: AccionDelCierre) => void;

type Terminado = { readonly nombre: string; readonly porRepartir: Centavos };

function Lista({ filas }: { readonly filas: PasosDelCierre['regresan'] }) {
  return (
    <ListaBlanca>
      {filas.map((fila) => (
        <FilaDeSobre key={fila.id} fila={fila} />
      ))}
    </ListaBlanca>
  );
}

function Subtitulo({ children }: { readonly children: ReactNode }) {
  return <h3 className="m-0 px-1 text-[13px] font-semibold text-tenue">{children}</h3>;
}

function PasoSobrante({ pasos }: { readonly pasos: PasosDelCierre }) {
  return (
    <>
      {pasos.regresan.length === 0 ? (
        <p className="m-0 text-[15px] leading-relaxed text-tenue">
          <b className="text-tinta">No te sobró nada este periodo.</b> Usaste todo lo que metiste en tus sobres para gastar. No pasa nada: seguimos.
        </p>
      ) : (
        <>
          <p className="m-0 text-[15px] leading-relaxed text-tenue">
            Lo que sobró de los sobres <b className="text-tinta">para gastar</b> regresa a <b className="text-tinta">sin sobre</b>. Los de <b className="text-tinta">ahorro</b> se quedan como están.
          </p>
          <Subtitulo>Regresa a sin sobre</Subtitulo>
          <Lista filas={pasos.regresan} />
        </>
      )}
      {pasos.seQuedan.length === 0 ? null : (
        <>
          <Subtitulo>Se quedan</Subtitulo>
          <Lista filas={pasos.seQuedan} />
        </>
      )}
    </>
  );
}

function PasoNegativos({ pasos, vista, avance, despachar }: { readonly pasos: PasosDelCierre; readonly vista: VistaPrevia; readonly avance: AvanceDelCierre; readonly despachar: Despachar }) {
  const siguienteMes = nombreDelMes(pasos.inicia);
  const quedan = <b className="text-tinta">{montoCorto(quedaPorRepartir(avance, vista))}</b>;
  if (pasos.negativos.length === 0) {
    return (
      <>
        <p className="m-0 text-[17px] font-semibold">Ningún sobre quedó en negativo ✓</p>
        <p className="m-0 text-[15px] leading-relaxed text-tenue">
          No gastaste más de lo que metiste en ningún sobre. Te quedan {quedan} para repartir en {siguienteMes}.
        </p>
      </>
    );
  }
  return (
    <>
      {pasos.negativos.map((fila) => (
        <div key={fila.id} className="flex flex-col gap-3">
          <ListaBlanca>
            <FilaDeSobre fila={fila} />
          </ListaBlanca>
          <GrupoDePastillas<Decision>
            leyenda={`¿Qué hacemos con ${fila.nombre}?`}
            nombre={`decision-${fila.id}`}
            opciones={[
              { valor: 'cubrir', texto: 'Cubrirlo con lo que sobró' },
              { valor: 'arrastrar', texto: `Pasarlo a ${siguienteMes}` },
            ]}
            valor={avance.decisiones[fila.id] ?? null}
            alCambiar={(decision) => {
              despachar({ tipo: 'decidir', sobreId: fila.id, decision });
            }}
          />
        </div>
      ))}
      <p className="m-0 text-[15px] leading-relaxed text-tenue">
        Te quedan {quedan} para repartir en {siguienteMes}.
      </p>
    </>
  );
}

function PasoSiguiente({ pasos, vista, avance, despachar }: { readonly pasos: PasosDelCierre; readonly vista: VistaPrevia; readonly avance: AvanceDelCierre; readonly despachar: Despachar }) {
  const elegido = siguienteElegido(avance, vista);
  return (
    <>
      <GrupoDePastillas
        leyenda="¿Y el siguiente periodo?"
        nombre="siguiente"
        opciones={pasos.siguiente.map((opcion) => ({ valor: opcion.valor, texto: opcion.texto }))}
        valor={avance.siguiente}
        alCambiar={(siguiente) => {
          despachar({ tipo: 'elegirSiguiente', siguiente });
        }}
      />
      {avance.siguiente === 'otras' ? (
        <>
          <CampoDeFecha
            etiqueta="¿Cuándo termina?"
            defaultValue={avance.termina}
            min={pasos.inicia}
            onChange={(evento) => {
              despachar({ tipo: 'escribir', termina: evento.target.value });
            }}
          />
          <CampoDeTexto
            etiqueta="Nombre (opcional)"
            defaultValue={avance.nombre}
            maxLength={60}
            onChange={(evento) => {
              despachar({ tipo: 'escribir', nombre: evento.target.value });
            }}
          />
        </>
      ) : null}
      {elegido === null ? null : (
        <p className="m-0 text-[15px] leading-relaxed text-tenue">
          <b className="text-tinta">{textoDeLasFechas(pasos.inicia, elegido.termina)}</b>. Tus sobres conservan su meta; los de gasto empiezan en $0.
        </p>
      )}
    </>
  );
}

const TITULOS: Readonly<Record<number, string>> = { 2: 'Lo que sobró', 3: 'Sobres en negativo', 4: '¿Y el siguiente periodo?' };

function tituloDelPaso(paso: number, pasos: PasosDelCierre): string {
  if (paso === 1) {
    return `Así te fue en ${pasos.mes}`;
  }
  if (paso === 3 && pasos.negativos.length > 0) {
    return pasos.negativos.length === 1 ? 'Te pasaste en un sobre' : `Te pasaste en ${String(pasos.negativos.length)} sobres`;
  }
  return TITULOS[paso] ?? '';
}

function Listo({ terminado }: { readonly terminado: Terminado }) {
  return (
    <main className="flex min-h-dvh flex-col justify-center gap-4 px-6 pt-5 pb-8 text-center">
      <h1 className="m-0 text-[30px] leading-tight font-bold tracking-tight">Empezó {terminado.nombre}</h1>
      <p className="m-0 text-[15px] leading-relaxed text-tenue">
        {terminado.porRepartir > 0n ? (
          <>
            Tienes <b className="text-tinta">{montoCorto(terminado.porRepartir)}</b> sin sobre. Reparte para llenar tus sobres.
          </>
        ) : (
          'Tus sobres de gasto empiezan en $0. Cuando te entre dinero, repártelo.'
        )}
      </p>
      <div className="mt-4 flex flex-col gap-3">
        {terminado.porRepartir > 0n ? (
          <Enlace href={RUTAS.repartir} variante="principal">
            Repartir ahora
          </Enlace>
        ) : null}
        <Enlace href={RUTAS.inicio} variante={terminado.porRepartir > 0n ? 'secundario' : 'principal'}>
          Ir al inicio
        </Enlace>
      </div>
    </main>
  );
}

function Pasos({ pasos, vista, cerrar, usuarioId }: PropiedadesDelCierre & { readonly usuarioId: string }) {
  const { avance, despachar } = useAvanceDelCierre(usuarioId, vista.periodoId);
  const [clave] = useState(() => idAleatorio());
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [terminado, setTerminado] = useState<Terminado | null>(null);
  if (terminado !== null) {
    return <Listo terminado={terminado} />;
  }
  const cuerpo = cuerpoDelCierre(avance, vista);
  const siguienteMes = nombreDelMes(pasos.inicia);
  const ultimo = avance.paso === PASOS_DEL_CIERRE;
  const bloqueado = avance.paso === 3 && pasos.negativos.length > 0 && vista.negativos.some((negativo) => avance.decisiones[negativo.sobreId] === undefined);

  function enviar() {
    if (cuerpo === null || enviando) {
      return;
    }
    setEnviando(true);
    setError(null);
    const porRepartir = quedaPorRepartir(avance, vista);
    const nombre = siguienteElegido(avance, vista)?.nombre ?? siguienteMes;
    void cerrar(vista.periodoId, cuerpo, clave).then((resultado) => {
      setEnviando(false);
      if (resultado.tipo === 'listo') {
        borrarAvance(usuarioId);
        setTerminado({ nombre, porRepartir });
        return;
      }
      setError(resultado.mensaje);
      if (resultado.paso !== null) {
        despachar({ tipo: 'ir', paso: resultado.paso });
      }
    });
  }

  return (
    <main className="flex min-h-dvh flex-col px-5 pt-5 pb-8">
      <header className="flex h-11 items-center gap-3">
        {avance.paso === 1 ? (
          <Enlace href={RUTAS.inicio} variante="simple" aria-label="Salir del cierre" className="flex h-11 w-11 items-center justify-center rounded-pastilla border border-borde bg-superficie">
            <IconoCerrar tamano={18} />
          </Enlace>
        ) : (
          <BotonRedondo
            etiqueta="Atrás"
            onClick={() => {
              despachar({ tipo: 'atras' });
            }}
          >
            <IconoAtras />
          </BotonRedondo>
        )}
        <span className="flex-1 text-center text-[15px] font-semibold">{pasos.titulo}</span>
        <span aria-hidden="true" className="w-11" />
      </header>
      <div className="mt-5 flex flex-col gap-2">
        <BarraDeProgreso actual={avance.paso} total={PASOS_DEL_CIERRE} etiqueta="Avance del cierre" />
        <span className="text-[13px] font-semibold text-tenue">
          Paso {avance.paso} de {PASOS_DEL_CIERRE}
        </span>
      </div>
      <h1 className="mt-4 mb-0 text-[28px] leading-tight font-bold tracking-tight">{tituloDelPaso(avance.paso, pasos)}</h1>
      <div className="mt-5 flex flex-1 flex-col gap-3.5">
        {avance.paso === 1 ? <Cifras cifras={pasos.comoTeFue} /> : null}
        {avance.paso === 2 ? <PasoSobrante pasos={pasos} /> : null}
        {avance.paso === 3 ? <PasoNegativos pasos={pasos} vista={vista} avance={avance} despachar={despachar} /> : null}
        {avance.paso === 4 ? <PasoSiguiente pasos={pasos} vista={vista} avance={avance} despachar={despachar} /> : null}
      </div>
      <footer className="mt-6 flex flex-col gap-3">
        {error === null ? null : <Alerta>{error}</Alerta>}
        {ultimo ? (
          <Boton disabled={cuerpo === null || enviando} onClick={enviar}>
            {enviando ? 'Cerrando…' : `Cerrar ${pasos.mes} y empezar ${siguienteMes}`}
          </Boton>
        ) : (
          <Boton
            disabled={bloqueado}
            onClick={() => {
              despachar({ tipo: 'avanzar' });
            }}
          >
            Siguiente
          </Boton>
        )}
      </footer>
    </main>
  );
}

function ConSesion(propiedades: PropiedadesDelCierre) {
  const { usuarioId } = useSesion();
  return <Pasos {...propiedades} usuarioId={usuarioId} />;
}

export function Cierre(propiedades: PropiedadesDelCierre) {
  return useEnCliente() ? <ConSesion {...propiedades} /> : null;
}
