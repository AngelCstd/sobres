'use client';

import { useRouter } from 'next/navigation';
import { type SubmitEvent, useState } from 'react';
import { datosDe, type ErroresDeCampos, leerFormulario } from '@/compartido/formularios/leer-formulario';
import { Alerta } from '@/compartido/ui/atomos/alerta';
import { Boton } from '@/compartido/ui/atomos/boton';
import { Casilla } from '@/compartido/ui/atomos/casilla';
import { Formulario } from '@/compartido/ui/atomos/formulario';
import { CampoDeTexto } from '@/compartido/ui/moleculas/campo-de-texto';
import { ZonaDeBaja } from '@/compartido/ui/moleculas/zona-de-baja';
import { RUTAS } from '@/funcionalidades/navegacion/servicios/rutas';
import { TIPOS_QUE_SE_OCULTAN, type TipoDeCuentaPropia } from '../esquemas/cuentas';
import { esquemaDeCambiosDeCuenta } from '../esquemas/cuenta-nueva';
import { useAccionesDeCuentas } from '../hooks/acciones-de-cuentas';
import { useGuardado } from '@/compartido/ui/hooks/use-guardado';
import { textoDeLaBaja } from '../servicios/baja-de-cuenta';
import { ElegirIcono } from './elegir-icono';

export type CuentaParaEditar = {
  readonly id: string;
  readonly tipo: TipoDeCuentaPropia;
  readonly nombre: string;
  readonly icono: string | null;
  readonly diaDeCorte: number | null;
  readonly diaLimite: number | null;
  readonly oculta?: boolean;
};

export function EditarCuenta({ cuenta }: { readonly cuenta: CuentaParaEditar }) {
  const acciones = useAccionesDeCuentas();
  const router = useRouter();
  const [icono, setIcono] = useState<string | null>(cuenta.icono);
  const [errores, setErrores] = useState<ErroresDeCampos>({});
  const { ocupado, error, guardar } = useGuardado();
  const esTarjeta = cuenta.tipo === 'tarjeta';
  const seOculta = TIPOS_QUE_SE_OCULTAN.has(cuenta.tipo);

  function enviar(evento: SubmitEvent<HTMLFormElement>) {
    evento.preventDefault();
    const lectura = leerFormulario(esquemaDeCambiosDeCuenta, datosDe(new FormData(evento.currentTarget)));
    if (!lectura.ok) {
      setErrores(lectura.errores);
      return;
    }
    const { nombre, diaDeCorte, diaLimite, oculta } = lectura.datos;
    if (esTarjeta && (diaDeCorte === undefined || diaLimite === undefined)) {
      setErrores({ ...(diaDeCorte === undefined ? { diaDeCorte: 'Escribe un día del 1 al 31.' } : {}), ...(diaLimite === undefined ? { diaLimite: 'Escribe un día del 1 al 31.' } : {}) });
      return;
    }
    setErrores({});
    const dias = esTarjeta && diaDeCorte !== undefined && diaLimite !== undefined ? { diaDeCorte, diaLimite } : null;
    void guardar(() => acciones.guardar(cuenta.id, { nombre, icono, dias, ...(seOculta && oculta !== (cuenta.oculta === true) ? { oculta } : {}) })).then((resultado) => {
      if (resultado?.tipo === 'listo') {
        router.replace(RUTAS.cuenta(cuenta.id));
      }
    });
  }

  return (
    <>
      <Formulario onSubmit={enviar}>
        <CampoDeTexto etiqueta="Nombre" name="nombre" defaultValue={cuenta.nombre} autoComplete="off" mensajeDeError={errores.nombre} />
        {esTarjeta ? (
          <div className="grid grid-cols-2 gap-2.5">
            <CampoDeTexto etiqueta="Día de corte" name="diaDeCorte" inputMode="numeric" defaultValue={cuenta.diaDeCorte ?? ''} mensajeDeError={errores.diaDeCorte} />
            <CampoDeTexto etiqueta="Día límite de pago" name="diaLimite" inputMode="numeric" defaultValue={cuenta.diaLimite ?? ''} mensajeDeError={errores.diaLimite} />
          </div>
        ) : null}
        <ElegirIcono tipo={cuenta.tipo} valor={icono} alCambiar={setIcono} />
        {seOculta ? (
        <div className="overflow-hidden rounded-tarjeta border border-borde bg-superficie">
          <Casilla name="oculta" value="si" titulo="Ocultar en inicio" detalle="Sigue contando en tus sobres, pero no se suma en lo que tienes en el inicio." defaultChecked={cuenta.oculta === true} />
        </div>
        ) : null}
        {error === null ? null : <Alerta>{error}</Alerta>}
        <Boton type="submit" disabled={ocupado} aria-busy={ocupado || undefined}>
          {ocupado ? 'Guardando…' : 'Guardar cambios'}
        </Boton>
      </Formulario>
      <ZonaDeBaja
        archivarTexto="Archivar cuenta"
        eliminarTexto="Eliminar cuenta"
        textoDe={(hoja) => textoDeLaBaja(hoja, cuenta.nombre)}
        eliminar={() => acciones.eliminar(cuenta.id)}
        archivar={() => acciones.archivar(cuenta.id)}
        alTerminar={() => {
          router.replace(RUTAS.cuentas);
        }}
      />
    </>
  );
}
