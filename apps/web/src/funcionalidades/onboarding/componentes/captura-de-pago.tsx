'use client';

import { AreaTocable } from '@/compartido/ui/atomos/area-tocable';
import { formatearMonto, negar } from '@presupuestos/dominio/dinero';
import { type ReactNode, useState } from 'react';
import { Alerta } from '@/compartido/ui/atomos/alerta';
import { Boton } from '@/compartido/ui/atomos/boton';
import { IconoLapiz } from '@/compartido/ui/atomos/iconos';
import { Medidor } from '@/compartido/ui/atomos/medidor';
import { useBorradorDePago } from '../hooks/use-borrador-de-pago';
import {
  type BorradorDePago,
  faltante,
  hayParteConResto,
  loQueQueda,
  montoDeLaParte,
  partesFijas,
  type ParteBorrador,
  prestamoSinSobre,
  problemasDelBorrador,
  RESTO,
  tramosRepartidos,
} from '../servicios/borrador-de-pago';
import { type CatalogoDelPago, nombreEnElCatalogo } from '../servicios/catalogo-del-pago';
import { HojaDeEncabezado } from './hoja-de-encabezado';
import { HojaDeParte } from './hoja-de-parte';
import { TarjetaDeParte } from './tarjeta-de-parte';

const TRAMOS = 20;

type Hoja = { readonly tipo: 'encabezado' } | { readonly tipo: 'parte'; readonly indice: number | null } | null;

type PropiedadesDeCaptura = {
  readonly inicial: BorradorDePago;
  readonly catalogo: CatalogoDelPago;
  readonly periodo: { readonly inicia: string; readonly termina: string };
  readonly nombresUsados: readonly string[];
  readonly alAgregarPersona: (nombre: string) => void;
  readonly alGuardar: (borrador: BorradorDePago) => void;
  readonly conGuia?: boolean;
  readonly guardando?: boolean;
  readonly validar?: (borrador: BorradorDePago) => readonly string[];
  readonly textoDeGuardar?: string;
  readonly nuevaCategoria?: ((alCrear: (categoriaId: string) => void, alCerrar: () => void) => ReactNode) | undefined;
};

function describir(parte: ParteBorrador, catalogo: CatalogoDelPago, sola: boolean, conTarjeta: boolean): { readonly quien: string; readonly detalle: string } {
  const sobre = nombreEnElCatalogo(catalogo.sobresParaPrestar, parte.sobreId);
  if (parte.tipo === 'prestamo' && conTarjeta) {
    return { quien: `🤝 ${nombreEnElCatalogo(catalogo.personas, parte.personaId)} te debe`, detalle: 'Se suma a lo que debes de la tarjeta' };
  }
  const deDonde = sobre === '' ? 'Elige un sobre' : `Sobre ${sobre}`;
  if (parte.tipo === 'prestamo') {
    return { quien: `🤝 ${nombreEnElCatalogo(catalogo.personas, parte.personaId)} te debe`, detalle: sobre === '' ? 'Elige un sobre' : `Sale del sobre ${sobre}` };
  }
  const categoria = catalogo.categorias.find((candidata) => candidata.id === parte.categoriaId);
  const conCategoria = categoria === undefined ? 'Sin categoría' : `${categoria.icono} ${categoria.nombre}`;
  return { quien: sola ? 'Tu parte' : (categoria?.nombre ?? (sobre === '' ? 'Tu parte' : sobre)), detalle: `${deDonde} · ${conCategoria}` };
}

function EstadoDelReparto({ borrador }: { readonly borrador: BorradorDePago }) {
  const falta = faltante(borrador);
  const texto =
    falta === 0n ? (
      <span className="font-semibold text-exito">✓ Todo repartido</span>
    ) : (
      <span className="font-semibold text-peligro-texto">
        {falta > 0n ? `Faltan ${formatearMonto(falta)}` : `Sobran ${formatearMonto(negar(falta))}`}
      </span>
    );
  return (
    <div className="flex flex-col gap-2">
      <Medidor llenos={tramosRepartidos(borrador, TRAMOS)} tramos={TRAMOS} etiqueta="Repartido" />
      <div className="flex justify-between text-sm">
        <span className="text-tenue">{borrador.partes.length} partes</span>
        {texto}
      </div>
    </div>
  );
}

function RepartoReal({ borrador }: { readonly borrador: BorradorDePago }) {
  const falta = faltante(borrador);
  if (falta === 0n) {
    return (
      <p className="m-0 rounded-control bg-tono-salvia px-3.5 py-3 text-sm font-semibold text-exito">
        Repartiste todo: {formatearMonto(borrador.total)} de {formatearMonto(borrador.total)}
      </p>
    );
  }
  return (
    <p className="m-0 px-1 text-sm font-semibold text-peligro-texto">
      {falta > 0n ? `Faltan ${formatearMonto(falta)} por repartir` : `Sobran ${formatearMonto(negar(falta))}`}
    </p>
  );
}

export function CapturaDePago(propiedades: PropiedadesDeCaptura) {
  const { inicial, catalogo, periodo, nombresUsados, alAgregarPersona, alGuardar, conGuia = true, guardando = false } = propiedades;
  const { validar = problemasDelBorrador, textoDeGuardar = 'Guardar gasto' } = propiedades;
  const { borrador, editarEncabezado, guardarParte, quitarParte } = useBorradorDePago(inicial);
  const [hoja, setHoja] = useState<Hoja>(null);
  const [problemas, setProblemas] = useState<readonly string[]>([]);
  const sola = borrador.partes.length === 1;
  const conTarjeta = prestamoSinSobre(borrador.cuentaId, catalogo.tarjetas);
  const cerrar = () => {
    setHoja(null);
  };

  function guardar() {
    const encontrados = validar(borrador);
    setProblemas(encontrados);
    if (encontrados.length === 0) {
      alGuardar(borrador);
    }
  }

  return (
    <div className="flex flex-col gap-3.5">
      <AreaTocable
        onClick={() => {
          setHoja({ tipo: 'encabezado' });
        }}
        aria-label="Editar total, cuenta, fecha y descripción"
        className="flex flex-col items-center gap-1 py-2 text-center"
      >
        <span className="flex items-center gap-2.5">
          <span className="text-[44px] leading-none font-bold tracking-tight">{formatearMonto(borrador.total)}</span>
          <span className="flex h-9 w-9 items-center justify-center rounded-pastilla border border-borde bg-superficie">
            <IconoLapiz tamano={18} />
          </span>
        </span>
        {borrador.total === 0n ? (
          <span className="text-[15px] text-tenue">Toca para escribir cuánto gastaste</span>
        ) : (
          borrador.descripcion !== '' && <span className="text-[15px] font-medium">{borrador.descripcion}</span>
        )}
      </AreaTocable>
      <AreaTocable
        onClick={() => {
          setHoja({ tipo: 'encabezado' });
        }}
        className="flex min-h-14 items-center justify-between gap-3 rounded-[20px] border border-borde bg-superficie px-4 py-2"
      >
        <span className="shrink-0 text-[15px] text-tenue">{conGuia ? 'Con qué pagaste (cuenta)' : 'Pagaste con'}</span>
        {borrador.cuentaId === '' ? (
          <span className="min-w-0 text-right text-base text-tenue">Elegir ›</span>
        ) : (
          <span className="min-w-0 truncate text-right text-base font-medium">{nombreEnElCatalogo(catalogo.cuentas, borrador.cuentaId)} ›</span>
        )}
      </AreaTocable>
      {!sola && conGuia && <EstadoDelReparto borrador={borrador} />}
      <ul aria-label="Partes del gasto" className="m-0 flex list-none flex-col gap-2.5 p-0">
        {borrador.partes.map((parte, indice) => {
          const { quien, detalle } = describir(parte, catalogo, sola, conTarjeta);
          return (
            <li key={`${String(indice)}-${parte.sobreId}`} className="flex flex-col">
              <TarjetaDeParte
                parte={parte}
                monto={montoDeLaParte(borrador, indice)}
                esTodo={sola && parte.monto === RESTO}
                quien={quien}
                detalle={detalle}
                alEditar={() => {
                  setHoja({ tipo: 'parte', indice });
                }}
              />
            </li>
          );
        })}
      </ul>
      {!sola && !conGuia && <RepartoReal borrador={borrador} />}
      <Boton
        variante={conGuia ? 'punteado' : 'secundario'}
        onClick={() => {
          setHoja({ tipo: 'parte', indice: null });
        }}
      >
        {conGuia ? '+ Agregar otra parte' : '+ Agregar parte'}
      </Boton>
      {sola && conGuia && <p className="m-0 px-1 text-[13px] text-marcador">¿No fue solo tuyo, o fue de varios sobres? Agrega otra parte.</p>}
      {problemas.length > 0 && (
        <Alerta>
          <span className="flex flex-col gap-0.5">
            {problemas.map((problema) => (
              <span key={problema}>{problema}</span>
            ))}
          </span>
        </Alerta>
      )}
      <Boton onClick={guardar} disabled={guardando}>
        {guardando ? 'Guardando…' : textoDeGuardar}
      </Boton>
      {hoja?.tipo === 'encabezado' && (
        <HojaDeEncabezado
          titulo="Editar gasto"
          conFecha={conGuia}
          encabezado={borrador}
          cuentas={catalogo.cuentas}
          periodo={periodo}
          partesFijas={partesFijas(borrador)}
          alCerrar={cerrar}
          alGuardar={(encabezado) => {
            editarEncabezado(encabezado);
            setProblemas([]);
            cerrar();
          }}
        />
      )}
      {hoja?.tipo === 'parte' && (
        <HojaDeParte
          modo={conGuia ? 'practica' : 'real'}
          conTarjeta={conTarjeta}
          nuevaCategoria={propiedades.nuevaCategoria}
          parte={hoja.indice === null ? null : (borrador.partes[hoja.indice] ?? null)}
          catalogo={catalogo}
          loQueFalta={loQueQueda(borrador, hoja.indice)}
          puedeLlevarseElResto={!hayParteConResto(borrador, hoja.indice)}
          puedeQuitarse={hoja.indice !== null && !sola}
          nombresUsados={nombresUsados}
          alAgregarPersona={alAgregarPersona}
          alCerrar={cerrar}
          alQuitar={() => {
            if (hoja.indice !== null) {
              quitarParte(hoja.indice);
            }
            cerrar();
          }}
          alGuardar={(parte) => {
            guardarParte(hoja.indice, parte);
            setProblemas([]);
            cerrar();
          }}
        />
      )}
    </div>
  );
}
