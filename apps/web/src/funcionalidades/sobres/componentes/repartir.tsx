'use client';

import { centavos, negar } from '@presupuestos/dominio/dinero';
import { Alerta } from '@/compartido/ui/atomos/alerta';
import { Boton } from '@/compartido/ui/atomos/boton';
import { Entrada } from '@/compartido/ui/atomos/entrada';
import { IconoCheck } from '@/compartido/ui/atomos/iconos';
import { montoCorto } from '@/compartido/formato/montos';
import { BarraDeCaptura } from '@/funcionalidades/registro/componentes/barra-de-captura';
import { useAvisoDeListo } from '@/funcionalidades/registro/hooks/aviso-de-listo';
import { useVolver } from '@/funcionalidades/registro/hooks/use-volver';
import type { SobreLeido } from '../esquemas/sobres';
import { useEnvioDeSobres } from '../hooks/use-envio-de-sobres';
import { useReparto } from '../hooks/use-reparto';
import { asignacionesDe, hayMontosInvalidos, quedaPorRepartir, type Reparto, repartido, type SobreARepartir, textoDelSobreARepartir } from '../servicios/reparto';
import { ListaBlanca, Seccion } from './seccion';

function Resumen({ reparto }: { readonly reparto: Reparto }) {
  const queda = quedaPorRepartir(reparto);
  if (queda < 0n) {
    return (
      <section aria-live="polite" className="flex flex-col gap-1 rounded-3xl bg-peligro-suave px-5 py-4 text-peligro-texto">
        <span className="text-sm">Te pasaste por</span>
        <span className="text-[40px] leading-none font-bold tracking-tight">{montoCorto(negar(queda))}</span>
        <span className="text-sm">Solo tienes {montoCorto(reparto.sinSobre)} sin sobre. Baja algún sobre.</span>
      </section>
    );
  }
  return (
    <section aria-live="polite" className="flex flex-col gap-1 rounded-3xl bg-tinta px-5 py-4 text-superficie">
      <span className="text-sm text-casilla">Te quedan por repartir</span>
      <span className="text-[40px] leading-none font-bold tracking-tight">{montoCorto(queda)}</span>
      <span className="text-sm text-casilla">
        De {montoCorto(reparto.sinSobre)} · ya repartiste {montoCorto(repartido(reparto))}
      </span>
    </section>
  );
}

function FilaDeReparto({ sobre, texto, alEscribir }: { readonly sobre: SobreARepartir; readonly texto: string; readonly alEscribir: (texto: string) => void }) {
  return (
    <li className="flex min-h-16 items-center gap-3 border-t border-fondo px-4 py-3 first:border-t-0">
      <span aria-hidden="true" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-pastilla bg-fondo text-lg">
        {sobre.icono}
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <b className="truncate text-[15px] font-semibold">{sobre.nombre}</b>
        <span className="text-[13px] text-tenue">{textoDelSobreARepartir(sobre)}</span>
      </span>
      <Entrada
        variante="caja"
        aria-label={`Cuánto le pones a ${sobre.nombre}`}
        inputMode="decimal"
        autoComplete="off"
        placeholder="$0"
        value={texto}
        onChange={(evento) => {
          alEscribir(evento.target.value);
        }}
      />
    </li>
  );
}

export function Repartir({ sobres }: { readonly sobres: readonly SobreLeido[] }) {
  const { reparto, escribir, llenarEnOrden } = useReparto(sobres);
  const { acciones, enviando, error, enviar } = useEnvioDeSobres();
  const { avisar } = useAvisoDeListo();
  const volver = useVolver();
  const total = repartido(reparto);
  const tePasaste = quedaPorRepartir(reparto) < 0n;
  const invalidos = hayMontosInvalidos(reparto);
  const puede = total > 0n && !tePasaste && !invalidos && !enviando;
  const grupos = [
    { titulo: 'Para gastar', sobres: reparto.sobres.filter((sobre) => sobre.tipo === 'gasto') },
    { titulo: 'Para ahorrar', sobres: reparto.sobres.filter((sobre) => sobre.tipo === 'ahorro') },
  ];

  function guardar() {
    if (!puede) {
      return;
    }
    const asignaciones = asignacionesDe(reparto).map((asignacion) => ({ sobreId: asignacion.sobreId, montoCentavos: String(asignacion.monto) }));
    void enviar((clave) => acciones.asignar(asignaciones, clave)).then((salio) => {
      if (salio) {
        avisar(`Listo, repartiste ${montoCorto(total)}`, null);
        volver();
      }
    });
  }

  return (
    <main className="flex min-h-dvh flex-col gap-5 px-5 pt-4 pb-8">
      <BarraDeCaptura titulo="Repartir" />
      <Resumen reparto={reparto} />
      {reparto.sinSobre > 0n ? (
        <Boton variante="chip" tamano="mini" className="w-fit" onClick={llenarEnOrden}>
          <IconoCheck tamano={16} />
          Llenar lo que falta en orden
        </Boton>
      ) : null}
      {grupos.map((grupo) =>
        grupo.sobres.length === 0 ? null : (
          <Seccion key={grupo.titulo} titulo={grupo.titulo}>
            <ListaBlanca>
              {grupo.sobres.map((sobre) => (
                <FilaDeReparto
                  key={sobre.id}
                  sobre={sobre}
                  texto={reparto.montos[sobre.id] ?? ''}
                  alEscribir={(texto) => {
                    escribir(sobre.id, texto);
                  }}
                />
              ))}
            </ListaBlanca>
          </Seccion>
        ),
      )}
      {invalidos ? <Alerta>Escribe cantidades como 1,250.50</Alerta> : null}
      {error === null ? null : <Alerta>{error}</Alerta>}
      <Boton disabled={!puede} onClick={guardar} className="mt-auto">
        {enviando ? 'Repartiendo…' : total > 0n ? `Listo, repartir ${montoCorto(total)}` : `Repartir ${montoCorto(centavos(0n))}`}
      </Boton>
    </main>
  );
}
