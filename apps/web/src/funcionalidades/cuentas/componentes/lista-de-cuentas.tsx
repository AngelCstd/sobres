import { Enlace } from '@/compartido/ui/atomos/enlace';
import { IconoCuentas } from '@/compartido/ui/atomos/iconos';
import { BotonDePerfil } from '@/funcionalidades/navegacion/componentes/boton-de-perfil';
import { RUTAS } from '@/funcionalidades/navegacion/servicios/rutas';
import { ListaBlanca, Seccion } from '@/funcionalidades/sobres/componentes/seccion';
import type { FilaDeCuenta, GrupoDeCuentas, PantallaDeCuentas, Tinte } from '../servicios/pantalla-de-cuentas';

const COLOR_DEL_TINTE: Readonly<Record<Tinte, string>> = { normal: '', entra: 'text-exito', debe: 'text-peligro-texto' };

export function MarcoDeCuentas({ children }: { readonly children: React.ReactNode }) {
  return (
    <main className="flex min-h-dvh flex-col gap-6 px-5 pt-5 pb-28">
      <header className="flex min-h-11 items-center justify-between gap-3">
        <h1 className="m-0 text-[28px] font-bold tracking-tight">Cuentas</h1>
        <BotonDePerfil />
      </header>
      {children}
    </main>
  );
}

function Fila({ fila }: { readonly fila: FilaDeCuenta }) {
  return (
    <li className="border-t border-fondo first:border-t-0">
      <Enlace href={RUTAS.cuenta(fila.id)} variante="simple" className="flex min-h-16 items-center gap-3 px-4 py-3">
        <span aria-hidden="true" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-pastilla bg-fondo text-lg">
          {fila.icono}
        </span>
        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
          <b className="truncate text-[15px] font-semibold">{fila.nombre}</b>
          <span className="text-[13px] text-tenue">{fila.detalle}</span>
        </span>
        <span className={`text-[15px] font-semibold whitespace-nowrap ${COLOR_DEL_TINTE[fila.tinte]}`}>{fila.monto}</span>
      </Enlace>
    </li>
  );
}

function Grupo({ grupo }: { readonly grupo: GrupoDeCuentas }) {
  return (
    <Seccion
      titulo={grupo.titulo}
      accion={
        <Enlace href={RUTAS.nuevaCuenta(grupo.tipo)} aria-label={`Nueva cuenta en ${grupo.titulo}`} className="text-sm">
          + Nueva
        </Enlace>
      }
    >
      {grupo.ayuda === null ? null : <p className="m-0 px-1 text-[13px] leading-relaxed text-tenue">{grupo.ayuda}</p>}
      {grupo.filas.length === 0 ? (
        <p className="m-0 rounded-tarjeta border border-dashed border-borde px-4 py-3.5 text-sm leading-relaxed text-tenue">{grupo.vacio}</p>
      ) : (
        <ListaBlanca>
          {grupo.filas.map((fila) => (
            <Fila key={fila.id} fila={fila} />
          ))}
        </ListaBlanca>
      )}
    </Seccion>
  );
}

export function ListaDeCuentas({ pantalla }: { readonly pantalla: PantallaDeCuentas }) {
  if (pantalla.vacia) {
    return (
      <section className="flex flex-col items-center gap-3 rounded-tarjeta border border-borde bg-superficie px-6 py-10 text-center">
        <span aria-hidden="true" className="flex h-14 w-14 items-center justify-center rounded-pastilla bg-fondo">
          <IconoCuentas tamano={24} />
        </span>
        <h2 className="m-0 text-[17px] font-bold">Aún no tienes cuentas</h2>
        <p className="m-0 text-sm leading-relaxed text-tenue">Una cuenta es dónde está tu dinero o tu deuda: tu cartera, tu banco, tu tarjeta o alguien que te debe.</p>
        <Enlace href={RUTAS.nuevaCuenta()} variante="principal" className="mt-2">
          + Agregar mi primera cuenta
        </Enlace>
      </section>
    );
  }
  return (
    <>
      <section aria-label="Tienes hoy" className="flex flex-col gap-1">
        <span className="text-sm text-tenue">Tienes hoy</span>
        <span className="text-[40px] leading-none font-bold tracking-tight">{pantalla.tienesHoy}</span>
        <span className="text-[13px] text-tenue">Efectivo y débito menos lo que debes en tarjetas.</span>
      </section>
      {pantalla.grupos.map((grupo) => (
        <Grupo key={grupo.tipo} grupo={grupo} />
      ))}
      <Enlace href={RUTAS.cuentasArchivadas} className="self-center text-sm">
        Ver cuentas archivadas
      </Enlace>
    </>
  );
}
