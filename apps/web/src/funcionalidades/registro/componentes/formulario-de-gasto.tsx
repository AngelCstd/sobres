'use client';

import { centavos } from '@presupuestos/dominio/dinero';
import { useState } from 'react';
import { Alerta } from '@/compartido/ui/atomos/alerta';
import { montoCorto } from '@/compartido/formato/montos';
import { HojaDeNuevaCategoria } from '@/funcionalidades/categorias/componentes/hoja-de-nueva-categoria';
import type { CategoriaDemo } from '@/funcionalidades/onboarding/servicios/onboarding';
import { CapturaDePago } from '@/funcionalidades/onboarding/componentes/captura-de-pago';
import { type BorradorDePago, borradorNuevo, RESTO } from '@/funcionalidades/onboarding/servicios/borrador-de-pago';
import { useAccionesDelRegistro } from '../hooks/acciones-del-registro';
import { useCuentasNuevas } from '../hooks/use-cuentas-nuevas';
import type { CatalogoDeRegistro } from '../servicios/catalogo-de-registro';
import { problemasDelGasto } from '../servicios/problemas-del-gasto';
import { descripcionODefecto, pedidoDeGasto } from '../servicios/pedidos-de-registro';
import { nombreDe } from '../servicios/textos-del-registro';
import type { InicialDe } from '../servicios/inicial-del-registro';
import type { Captura } from './pantalla-del-registro';

function borradorVacio(fecha: string): BorradorDePago {
  return borradorNuevo(
    { total: centavos(0n), cuentaId: '', fecha, descripcion: '' },
    { tipo: 'gasto', monto: RESTO, sobreId: '', categoriaId: null, nota: '' },
  );
}

type PropiedadesDelGasto = { readonly catalogo: CatalogoDeRegistro; readonly captura: Captura; readonly fecha: string; readonly inicial?: InicialDe<'gasto'> };

export function FormularioDeGasto({ catalogo, captura, fecha, inicial }: PropiedadesDelGasto) {
  const personas = useCuentasNuevas(catalogo.personas, 'persona', 'Están a mano');
  const { crearCategoria } = useAccionesDelRegistro();
  const [nuevas, setNuevas] = useState<readonly CategoriaDemo[]>([]);
  return (
    <>
      {personas.error === null ? null : <Alerta>{personas.error}</Alerta>}
      <CapturaDePago
        inicial={inicial?.borrador ?? borradorVacio(fecha)}
        catalogo={{ ...catalogo, personas: personas.opciones, categorias: [...nuevas, ...catalogo.categorias] }}
        periodo={catalogo.periodo}
        nombresUsados={personas.nombres}
        alAgregarPersona={personas.agregar}
        validar={(borrador) => problemasDelGasto(borrador, catalogo.tarjetas)}
        textoDeGuardar={captura.fallo ? 'Intentar otra vez' : 'Guardar gasto'}
        alGuardar={(borrador) => {
          const primerSobre = nombreDe(catalogo.sobresParaGastar, borrador.partes[0]?.sobreId ?? '');
          const descripcion = descripcionODefecto(borrador.descripcion, primerSobre === '' ? 'Gasto' : primerSobre);
          captura.guardar(pedidoDeGasto({ ...borrador, fecha, descripcion }, catalogo.tarjetas), { texto: `Listo, gasto de ${montoCorto(borrador.total)} guardado` });
        }}
        nuevaCategoria={
          crearCategoria === undefined
            ? undefined
            : (alCrear, alCerrar) => (
                <HojaDeNuevaCategoria
                  crear={crearCategoria}
                  alCerrar={alCerrar}
                  alCrear={(categoria) => {
                    setNuevas((previas) => [categoria, ...previas]);
                    alCrear(categoria.id);
                  }}
                />
              )
        }
        conGuia={false}
        guardando={captura.guardando}
      />
    </>
  );
}
