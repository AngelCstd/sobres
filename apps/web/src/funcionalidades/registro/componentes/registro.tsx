'use client';

import { PastillaDeFecha } from '@/compartido/ui/atomos/pastilla-de-fecha';
import { useFechaDeCaptura } from '../hooks/use-fecha-de-captura';
import type { CatalogoDeRegistro } from '../servicios/catalogo-de-registro';
import type { InicialDelRegistro } from '../servicios/inicial-del-registro';
import { FormularioDeGasto } from './formulario-de-gasto';
import { FormularioDeIngreso } from './formulario-de-ingreso';
import { FormularioDePrestamo } from './formulario-de-prestamo';
import { FormularioDeTransferencia } from './formulario-de-transferencia';
import { MarcoDeCaptura } from './marco-de-captura';
import { type Captura, PantallaDelRegistro } from './pantalla-del-registro';

export type FormularioDelRegistro = 'gasto' | 'ingreso' | 'transferencia' | 'prestamo';

export const TITULOS_DE_CAPTURA: Readonly<Record<FormularioDelRegistro, string>> = {
  gasto: 'Gasto',
  ingreso: 'Ingreso',
  transferencia: 'Pasar entre cuentas',
  prestamo: 'Préstamo',
};

const FORMULARIOS = {
  gasto: FormularioDeGasto,
  ingreso: FormularioDeIngreso,
  transferencia: FormularioDeTransferencia,
  prestamo: FormularioDePrestamo,
} as const;

type PropiedadesDelRegistro = {
  readonly formulario: FormularioDelRegistro;
  readonly catalogo: CatalogoDeRegistro;
  readonly inicial?: InicialDelRegistro;
  readonly titulo?: string;
  readonly alCorregir?: (transaccionId: string) => void;
};

function Formulario({ formulario, catalogo, captura, fecha, inicial }: PropiedadesDelRegistro & { readonly captura: Captura; readonly fecha: string }) {
  if (inicial === undefined) {
    const Elegido = FORMULARIOS[formulario];
    return <Elegido catalogo={catalogo} captura={captura} fecha={fecha} />;
  }
  switch (inicial.formulario) {
    case 'gasto':
      return <FormularioDeGasto catalogo={catalogo} captura={captura} fecha={fecha} inicial={inicial} />;
    case 'ingreso':
      return <FormularioDeIngreso catalogo={catalogo} captura={captura} fecha={fecha} inicial={inicial} />;
    case 'transferencia':
      return <FormularioDeTransferencia catalogo={catalogo} captura={captura} fecha={fecha} inicial={inicial} />;
    case 'prestamo':
      return <FormularioDePrestamo catalogo={catalogo} captura={captura} fecha={fecha} inicial={inicial} />;
  }
}

export function Registro({ formulario, catalogo, inicial, titulo, alCorregir }: PropiedadesDelRegistro) {
  const fecha = useFechaDeCaptura(catalogo.periodo, inicial?.fecha ?? null);
  return (
    <MarcoDeCaptura
      titulo={titulo ?? TITULOS_DE_CAPTURA[formulario]}
      accesorio={
        <PastillaDeFecha
          etiqueta="Fecha"
          texto={fecha.texto}
          value={fecha.fecha}
          min={catalogo.periodo.inicia}
          max={catalogo.periodo.termina}
          onChange={(evento) => {
            fecha.cambiar(evento.target.value);
          }}
        />
      }
    >
      <PantallaDelRegistro periodo={catalogo.periodo.nombre} {...(alCorregir === undefined ? {} : { alCorregir })}>{(captura) => <Formulario formulario={formulario} catalogo={catalogo} captura={captura} fecha={fecha.fecha} {...(inicial === undefined ? {} : { inicial })} />}</PantallaDelRegistro>
    </MarcoDeCaptura>
  );
}
