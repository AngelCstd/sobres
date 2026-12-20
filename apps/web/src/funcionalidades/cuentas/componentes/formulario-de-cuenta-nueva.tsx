'use client';

import { useRouter } from 'next/navigation';
import { type SubmitEvent, useState } from 'react';
import { datosDe, type ErroresDeCampos, leerFormulario } from '@/compartido/formularios/leer-formulario';
import { Alerta } from '@/compartido/ui/atomos/alerta';
import { Aviso } from '@/compartido/ui/atomos/aviso';
import { Boton } from '@/compartido/ui/atomos/boton';
import { CampoOculto } from '@/compartido/ui/atomos/campo-oculto';
import { Casilla } from '@/compartido/ui/atomos/casilla';
import { Enlace } from '@/compartido/ui/atomos/enlace';
import { Formulario } from '@/compartido/ui/atomos/formulario';
import { CampoDeTexto } from '@/compartido/ui/moleculas/campo-de-texto';
import { GrupoDePastillas } from '@/compartido/ui/moleculas/grupo-de-pastillas';
import { RUTAS } from '@/funcionalidades/navegacion/servicios/rutas';
import type { TipoDeCuentaPropia } from '../esquemas/cuentas';
import { esquemaDeCuentaNueva } from '../esquemas/cuenta-nueva';
import { useAccionesDeCuentas } from '../hooks/acciones-de-cuentas';
import { useGuardado } from '@/compartido/ui/hooks/use-guardado';
import { TIPOS_QUE_SE_OCULTAN } from '../esquemas/cuentas';
import { EJEMPLO_DE_NOMBRE, TIPOS_PARA_CREAR, textoDelTipoDeCuenta } from '../servicios/textos-de-cuentas';
import { ElegirIcono } from './elegir-icono';

type Relacion = 'meDebe' | 'leDebo' | 'aMano';

const RELACIONES: readonly { readonly valor: Relacion; readonly texto: string }[] = [
  { valor: 'meDebe', texto: 'Me debe' },
  { valor: 'leDebo', texto: 'Le debo' },
  { valor: 'aMano', texto: 'A mano' },
];


function CamposDelTipo({ tipo, errores }: { readonly tipo: TipoDeCuentaPropia; readonly errores: ErroresDeCampos }) {
  const [relacion, setRelacion] = useState<Relacion | null>(null);
  switch (tipo) {
    case 'efectivo':
      return <CampoDeTexto etiqueta="Cuánto tiene hoy" name="saldo" inputMode="decimal" placeholder="12,500.00" ayuda="Entra a Por repartir para que lo asignes a tus sobres." mensajeDeError={errores.saldo} />;
    case 'tarjeta':
      return (
        <>
          <div className="grid grid-cols-2 gap-2.5">
            <CampoDeTexto etiqueta="Día de corte" name="diaDeCorte" inputMode="numeric" placeholder="3" mensajeDeError={errores.diaDeCorte} />
            <CampoDeTexto etiqueta="Día límite de pago" name="diaLimite" inputMode="numeric" placeholder="23" mensajeDeError={errores.diaLimite} />
          </div>
          <CampoDeTexto etiqueta="Lo que debes hoy (opcional)" name="deuda" inputMode="decimal" placeholder="4,200.00" mensajeDeError={errores.deuda} />
        </>
      );
    case 'persona':
      return (
        <>
          {relacion === null ? null : <CampoOculto name="relacion" value={relacion} />}
          <GrupoDePastillas leyenda="Hoy, entre ustedes (opcional)" nombre="relacion-visible" opciones={RELACIONES} valor={relacion} alCambiar={setRelacion} columnas={3} />
          {relacion === 'meDebe' || relacion === 'leDebo' ? (
            <CampoDeTexto etiqueta="Cuánto" name="monto" inputMode="decimal" placeholder="500.00" mensajeDeError={errores.monto} />
          ) : null}
        </>
      );
    case 'inversion':
      return (
        <CampoDeTexto
          etiqueta="Cuánto tiene hoy"
          name="saldo"
          inputMode="decimal"
          placeholder="10,000.00"
          ayuda="Entra a Por repartir; luego pásalo a tu sobre de ahorro."
          mensajeDeError={errores.saldo}
        />
      );
    case 'ingreso':
      return <p className="m-0 px-1 text-[13px] leading-relaxed text-tenue">Cuando te paguen, registras un ingreso desde aquí y entra a Por repartir.</p>;
  }
}

export function FormularioDeCuentaNueva({ tipoInicial = null }: { readonly tipoInicial?: TipoDeCuentaPropia | null }) {
  const acciones = useAccionesDeCuentas();
  const router = useRouter();
  const [clave] = useState(() => acciones.nuevaClave());
  const [tipo, setTipo] = useState<TipoDeCuentaPropia | null>(tipoInicial);
  const [icono, setIcono] = useState<string | null>(null);
  const [errores, setErrores] = useState<ErroresDeCampos>({});
  const [creada, setCreada] = useState<{ readonly id: string; readonly aviso: string } | null>(null);
  const { ocupado, error, guardar } = useGuardado();
  const texto = tipo === null ? null : textoDelTipoDeCuenta(tipo);

  function enviar(evento: SubmitEvent<HTMLFormElement>) {
    evento.preventDefault();
    const lectura = leerFormulario(esquemaDeCuentaNueva, datosDe(new FormData(evento.currentTarget)));
    if (!lectura.ok) {
      setErrores(lectura.errores);
      return;
    }
    setErrores({});
    void guardar(() => acciones.crear(lectura.datos, clave)).then((resultado) => {
      if (resultado?.tipo !== 'listo') {
        return;
      }
      if (resultado.avisoDelSaldo === null) {
        router.replace(RUTAS.cuenta(resultado.id));
      } else {
        setCreada({ id: resultado.id, aviso: resultado.avisoDelSaldo });
      }
    });
  }

  if (creada !== null) {
    return (
      <section className="flex flex-col gap-4">
        <Alerta>{creada.aviso}</Alerta>
        <Enlace href={RUTAS.cuenta(creada.id)} variante="principal">
          Ver la cuenta
        </Enlace>
      </section>
    );
  }

  return (
    <Formulario onSubmit={enviar} className="flex flex-col gap-3.5">
      <p className="m-0 px-1 text-[15px] leading-relaxed text-tenue">Una cuenta es dónde está tu dinero o tu deuda. Los sobres dicen para qué es.</p>
      {tipo === null ? null : <CampoOculto name="tipo" value={tipo} />}
      <GrupoDePastillas
        leyenda="¿Qué tipo es?"
        nombre="tipo-visible"
        opciones={TIPOS_PARA_CREAR}
        valor={tipo}
        alCambiar={(nuevo) => {
          setTipo(nuevo);
          setErrores({});
        }}
      />
      {errores.tipo === undefined ? null : <Alerta>{errores.tipo}</Alerta>}
      {texto === null || tipo === null ? null : (
        <>
          <Aviso titulo={texto.queEs}>{texto.ejemplo}</Aviso>
          <CampoDeTexto etiqueta="Nombre" name="nombre" placeholder={EJEMPLO_DE_NOMBRE[tipo]} autoComplete="off" mensajeDeError={errores.nombre} />
          <CamposDelTipo key={tipo} tipo={tipo} errores={errores} />
          {TIPOS_QUE_SE_OCULTAN.has(tipo) ? (
        <div className="overflow-hidden rounded-tarjeta border border-borde bg-superficie">
          <Casilla name="oculta" value="si" titulo="Ocultar en inicio" detalle="Sigue contando en tus sobres, pero no se suma en lo que tienes en el inicio." />
        </div>
          ) : null}
          <ElegirIcono tipo={tipo} valor={icono} alCambiar={setIcono} />
        </>
      )}
      {error === null ? null : <Alerta>{error}</Alerta>}
      <Boton type="submit" disabled={ocupado} aria-busy={ocupado || undefined}>
        {ocupado ? 'Guardando…' : 'Crear cuenta'}
      </Boton>
    </Formulario>
  );
}
