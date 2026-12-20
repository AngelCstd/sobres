'use client';

import { Formulario } from '@/compartido/ui/atomos/formulario';
import { CampoOculto } from '@/compartido/ui/atomos/campo-oculto';
import { type Centavos, formatearMonto } from '@presupuestos/dominio/dinero';
import { type ReactNode, type SubmitEvent, useState } from 'react';
import { Boton } from '@/compartido/ui/atomos/boton';
import { AreaDeTexto } from '@/compartido/ui/moleculas/area-de-texto';
import { CampoDeTexto } from '@/compartido/ui/moleculas/campo-de-texto';
import { GrupoDePastillas } from '@/compartido/ui/moleculas/grupo-de-pastillas';
import { HojaInferior } from '@/compartido/ui/moleculas/hoja-inferior';
import { ListaDeOpciones } from '@/compartido/ui/moleculas/lista-de-opciones';
import { datosDe, type ErroresDeCampos, leerFormulario } from '@/compartido/formularios/leer-formulario';
import { esquemaDeParte, esquemaDePrestamoSinSobre } from '../esquemas/parte';
import { AYUDA_DEL_PRESTAMO_CON_TARJETA, errorDelMontoDeParte, type ParteBorrador, RESTO } from '../servicios/borrador-de-pago';
import type { CatalogoDelPago } from '../servicios/catalogo-del-pago';
import { usePersonaElegida } from '../hooks/use-persona-elegida';
import { EleccionDePersona } from './eleccion-de-persona';
import { HojaDeNuevaPersona } from './hoja-de-nueva-persona';
import { SelectorDeCategoria } from './selector-de-categoria';

type TipoDeParte = ParteBorrador['tipo'];

const TEXTOS = {
  practica: {
    tipos: [
      { valor: 'gasto', texto: 'Es mío' },
      { valor: 'prestamo', texto: 'Me lo deben' },
    ],
    nueva: 'Nueva parte',
    quien: '¿Quién te debe?',
    sobre: 'De qué sobre sale',
    listo: 'Listo',
  },
  real: {
    tipos: [
      { valor: 'gasto', texto: 'Es mía' },
      { valor: 'prestamo', texto: 'Me la deben' },
    ],
    nueva: 'Agregar parte',
    quien: '¿Quién te la debe?',
    sobre: '¿De qué sobre sale?',
    listo: 'Agregar parte',
  },
} as const satisfies Record<string, { readonly tipos: readonly { readonly valor: TipoDeParte; readonly texto: string }[] } & Record<string, unknown>>;

type PropiedadesDeHoja = {
  readonly parte: ParteBorrador | null;
  readonly catalogo: CatalogoDelPago;
  readonly loQueFalta: Centavos;
  readonly puedeLlevarseElResto: boolean;
  readonly puedeQuitarse: boolean;
  readonly nombresUsados: readonly string[];
  readonly alAgregarPersona: (nombre: string) => void;
  readonly alGuardar: (parte: ParteBorrador) => void;
  readonly alQuitar: () => void;
  readonly alCerrar: () => void;
  readonly modo?: keyof typeof TEXTOS;
  readonly conTarjeta?: boolean;
  readonly nuevaCategoria?: ((alCrear: (categoriaId: string) => void, alCerrar: () => void) => ReactNode) | undefined;
};

function textoDelMonto(parte: ParteBorrador | null): string {
  return parte === null || parte.monto === RESTO ? '' : formatearMonto(parte.monto).replace('$', '');
}

export function HojaDeParte(propiedades: PropiedadesDeHoja) {
  const { parte, catalogo, loQueFalta, puedeLlevarseElResto, puedeQuitarse, modo = 'practica' } = propiedades;
  const textos = TEXTOS[modo];
  const [tipo, setTipo] = useState<TipoDeParte>(parte?.tipo ?? 'gasto');
  const [monto, setMonto] = useState(textoDelMonto(parte));
  const [sobreId, setSobreId] = useState(parte?.sobreId ?? '');
  const [categoriaId, setCategoriaId] = useState(parte?.tipo === 'gasto' ? (parte.categoriaId ?? '') : '');
  const persona = usePersonaElegida(catalogo.personas, parte?.tipo === 'prestamo' ? parte.personaId : '', propiedades.alAgregarPersona);
  const { personaId } = persona;
  const [errores, setErrores] = useState<ErroresDeCampos>({});
  const [pidiendoCategoria, setPidiendoCategoria] = useState(false);
  const { nuevaCategoria } = propiedades;
  const sobres = tipo === 'gasto' ? catalogo.sobresParaGastar : catalogo.sobresParaPrestar;
  const sinSobre = tipo === 'prestamo' && propiedades.conTarjeta === true;

  function enviar(evento: SubmitEvent<HTMLFormElement>) {
    evento.preventDefault();
    const lectura = leerFormulario(sinSobre ? esquemaDePrestamoSinSobre : esquemaDeParte, datosDe(new FormData(evento.currentTarget)));
    if (!lectura.ok) {
      setErrores(lectura.errores);
      return;
    }
    if (lectura.datos.monto === null && !puedeLlevarseElResto) {
      setErrores({ monto: 'Escribe cuánto.' });
      return;
    }
    const excedido = errorDelMontoDeParte(lectura.datos.monto, loQueFalta);
    if (excedido !== null) {
      setErrores({ monto: excedido });
      return;
    }
    propiedades.alGuardar({ ...lectura.datos, monto: lectura.datos.monto ?? RESTO });
  }

  return (
    <HojaInferior titulo={parte === null ? textos.nueva : 'Editar parte'} alCerrar={propiedades.alCerrar}>
      <Formulario onSubmit={enviar} className="flex flex-col gap-3.5">
        <CampoOculto name="tipo" value={tipo} />
        <CampoOculto name="sobreId" value={!sinSobre && sobres.some((sobre) => sobre.valor === sobreId) ? sobreId : ''} />
        {tipo === 'gasto' ? (
          <CampoOculto name="categoriaId" value={categoriaId} />
        ) : (
          <CampoOculto name="personaId" value={personaId} />
        )}
        <GrupoDePastillas leyenda="¿De quién es esta parte?" nombre="tipo-de-parte" opciones={textos.tipos} valor={tipo} alCambiar={setTipo} />
        {tipo === 'prestamo' && (
          <EleccionDePersona
            leyenda={textos.quien}
            personas={catalogo.personas}
            valor={personaId}
            mensajeDeError={errores.personaId}
            alCambiar={persona.elegir}
            alPedirNueva={persona.pedirNueva}
          />
        )}
        <div className="flex flex-col gap-2">
          <CampoDeTexto
            etiqueta={tipo === 'gasto' ? '¿Cuánto?' : '¿Cuánto te debe de esto?'}
            name="monto"
            inputMode="decimal"
            placeholder={puedeLlevarseElResto ? `Lo que queda: ${formatearMonto(loQueFalta)}` : '0.00'}
            value={monto}
            onChange={(evento) => {
              setMonto(evento.target.value);
            }}
            mensajeDeError={errores.monto}
          />
          {modo === 'real' && loQueFalta > 0n && <span className="px-1 text-[13px] text-tenue">Faltan {formatearMonto(loQueFalta)} por repartir del total</span>}
          {puedeLlevarseElResto && loQueFalta > 0n && (
            <Boton
              variante="secundario"
              tamano="chico"
              className="w-fit"
              onClick={() => {
                setMonto(formatearMonto(loQueFalta).replace('$', ''));
              }}
            >
              {modo === 'real' ? 'Usar lo que falta' : `Usar lo que falta: ${formatearMonto(loQueFalta)}`}
            </Boton>
          )}
        </div>
        {sinSobre ? (
          <p className="m-0 px-1 text-[13px] leading-snug text-tenue">{AYUDA_DEL_PRESTAMO_CON_TARJETA}</p>
        ) : (
          <ListaDeOpciones leyenda={textos.sobre} nombre="sobre-visible" opciones={sobres} valor={sobreId} alCambiar={setSobreId} mensajeDeError={errores.sobreId} />
        )}
        {tipo === 'gasto' && (
          <SelectorDeCategoria
            categorias={catalogo.categorias}
            valor={categoriaId}
            alCambiar={setCategoriaId}
            alPedirNueva={
              nuevaCategoria === undefined
                ? undefined
                : () => {
                    setPidiendoCategoria(true);
                  }
            }
          />
        )}
        <AreaDeTexto
          etiqueta="Nota (opcional)"
          name="nota"
          placeholder={tipo === 'gasto' ? 'Arena y croquetas' : 'Me paga el viernes'}
          defaultValue={parte?.nota ?? ''}
          mensajeDeError={errores.nota}
        />
        <Boton type="submit">{parte === null ? textos.listo : 'Listo'}</Boton>
        {puedeQuitarse && (
          <Boton variante="peligro" tamano="mediano" onClick={propiedades.alQuitar}>
            Quitar esta parte
          </Boton>
        )}
      </Formulario>
      {pidiendoCategoria && nuevaCategoria !== undefined
        ? nuevaCategoria(
            (creada) => {
              setCategoriaId(creada);
              setPidiendoCategoria(false);
            },
            () => {
              setPidiendoCategoria(false);
            },
          )
        : null}
      {persona.pidiendo && (
        <HojaDeNuevaPersona nombresUsados={propiedades.nombresUsados} alAgregar={persona.agregarNueva} alCerrar={persona.cancelarNueva} />
      )}
    </HojaInferior>
  );
}
