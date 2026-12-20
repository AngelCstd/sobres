'use client';

import { centavos } from '@presupuestos/dominio/dinero';
import { Alerta } from '@/compartido/ui/atomos/alerta';
import { montoCorto } from '@/compartido/formato/montos';
import { CapturaDePago } from '@/funcionalidades/onboarding/componentes/captura-de-pago';
import { type BorradorDePago, borradorNuevo, RESTO } from '@/funcionalidades/onboarding/servicios/borrador-de-pago';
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
  return (
    <>
      {personas.error === null ? null : <Alerta>{personas.error}</Alerta>}
      <CapturaDePago
        inicial={inicial?.borrador ?? borradorVacio(fecha)}
        catalogo={{ ...catalogo, personas: personas.opciones }}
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
        conGuia={false}
        guardando={captura.guardando}
      />
    </>
  );
}
