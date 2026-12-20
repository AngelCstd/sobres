# Pendientes del back que salen del diseño (lotes 4 a 10)

Fuente: canvas "Diseño de la app de presupuestos", lotes 4 a 10, revisados por Angel el 16 dic 2026. Cada página del canvas trae una nota azul con sus botones y el endpoint que usa cada uno.

Reglas de siempre: montos en centavos como texto (`"12550"`), errores con código (`ErrorDominio` → `errores-http.ts`), un caso de uso por servicio, contrato de repositorios para Prisma y memoria.

Lo que ya existe y el diseño usa tal cual: `GET /sobres`, `GET /cuentas`, `GET /tarjetas`, `GET /categorias`, `GET /periodos`, `GET /cuentas/:id/movimientos`, `GET /sobres/:id/movimientos`, `POST /asignaciones`, `POST /movimientos-entre-sobres`, `POST /gastos`, `POST /pagos`, `POST /ingresos`, `POST /transferencias`, `POST /prestamos`, `POST /deudas`, `POST /cobros`, `POST /pagos-de-deuda`, `POST /devoluciones`, `POST /transacciones/:id/reversa`, `POST /periodos`, `POST /periodos/:id/cierre`, `PUT /tarjetas/:id/dias`, `GET /resumen` (contrato aparte en `resumen-de-inicio.md`).

## 1. Historial (lote 7)

### `GET /transacciones`

Query: `periodoId?`, `tipo?` (`gasto | ingreso | prestamo | entre_cuentas | sobres`), `buscar?` (descripción o nombre de categoría, sin acentos ni mayúsculas), `cursor?`, `limite?` (20 por defecto).

```json
{
  "transacciones": [
    {
      "id": "uuid",
      "fecha": "2026-12-16",
      "tipo": "gasto",
      "descripcion": "Súper Chedraui",
      "monto": "180000",
      "cuenta": { "id": "uuid", "nombre": "BBVA débito" },
      "cuentaDestino": null,
      "partes": 3,
      "categoria": { "nombre": "Despensa", "icono": "🥦", "color": "salvia" },
      "deshecha": false
    }
  ],
  "siguienteCursor": "opaco | null"
}
```

- La fila se pinta como "categoría · cuenta". Si `partes > 1`, la fila dice "3 partes · cuenta" y `categoria` es la de la primera parte (solo para el ícono).
- `tipo = sobres` devuelve asignaciones y movimientos entre sobres (no mueven cuentas).
- Orden: fecha descendente, luego creación descendente.

### `GET /transacciones/:id`

El detalle: descripción, fecha, tipo, monto, cuenta (y destino si es entre cuentas), notas, `deshecha` + `deshechaEl`, y `partes[]` con `{ tipo: "gasto" | "prestamo", monto, sobre {id, nombre, icono}, categoria {…} | null, persona {id, nombre, icono} | null }`.

## 2. Edición

- `PATCH /sobres/:id`: nombre, meta, ícono, color, archivar.
- `PATCH /cuentas/:id`: nombre, ícono, archivar.
- `PATCH /categorias/:id`: nombre, ícono, color, archivar.
- Editar un movimiento: **decidido por Angel (16 dic)**: reversa + movimiento nuevo en una sola operación del back, `POST /transacciones/:id/reemplazo` con el mismo cuerpo que la creación de ese tipo. La original queda como deshecha y enlazada a la nueva (`reemplazadaPor`). Así la partida doble y el historial quedan limpios.

## 3. Ajustar saldo de una cuenta (lote 8)

`POST /ajustes` con `{ cuentaId, saldoReal, sobreId?, fecha }`.

- El saldo nunca se edita directo. El servicio calcula `diferencia = saldoReal − saldoActual`.
- Si la diferencia es menor que 0: crea un gasto "Ajuste" desde `sobreId` (obligatorio en este caso; error con código si falta).
- Si es mayor que 0: crea un ingreso "Ajuste" que entra a Por repartir (contra la cuenta de sistema `capital` o una fuente "Ajustes"; a decidir).
- Si es 0: error con código `AJUSTE_SIN_DIFERENCIA`.
- Se puede deshacer con la reversa normal.

## 4. Cierre de periodo (lote 9)

- `POST /periodos/:id/cierre` debe aceptar qué hacer con cada sobre en negativo: `negativos: [{ sobreId, accion: "cubrir" | "arrastrar" }]`. "cubrir" lo tapa con lo que regresó a Por repartir; "arrastrar" lo deja como negativo inicial en el siguiente periodo.
- Ideal: el mismo endpoint recibe `siguiente: { inicio, fin, nombre? }` y crea el periodo nuevo en la misma transacción, para no dejar al usuario sin periodo abierto si falla a medias.
- Mientras no se cierre, el periodo sigue abierto aunque haya pasado su fecha. Los movimientos con fecha posterior cuentan en él.
- **Decidido por Angel (16 dic):** el borrador del cierre (paso en que vas y lo que elegiste) vive en localStorage del teléfono. Puedes salir, volver al mismo paso, y regresar con "Atrás" a cambiar lo elegido hasta el último botón. El back no guarda nada hasta el POST; al continuar, el front vuelve a pedir los datos y recalcula.
- Hace falta saber si hay un periodo terminado sin cerrar: puede ir en `GET /resumen` como aviso `periodo_terminado` (ya está en el contrato del inicio).

## 5. Periodos anteriores (lote 9)

`GET /periodos/historial`:

```json
{ "periodos": [ { "id": "uuid", "nombre": "Noviembre 2026", "inicio": "2026-11-01", "fin": "2026-11-30", "entro": "3000000", "gastaste": "2460000", "ahorroDelPeriodo": "150000", "ahorroAcumulado": "840000" } ] }
```

Solo periodos cerrados, del más viejo al más nuevo (para las gráficas). `ahorroAcumulado` = saldo de todos los sobres de ahorro al cerrar.

## 6. Fuentes de ingreso con lo de este periodo (lote 8)

`GET /cuentas` o una ruta nueva debe dar, por cada cuenta de tipo `ingreso`, `entroEstePeriodo` y `cuantosIngresos` del periodo abierto. El front puede sumarlo de los movimientos, pero es mejor que venga del back.

## 7. Personas con emoji (lote 10)

- Las cuentas tipo `persona` necesitan `icono` (mismo validador que categorías: `esIconoDeCategoria`). Hoy la cuenta no tiene ícono.
- `POST /cuentas` acepta `icono` para personas; `PATCH /cuentas/:id` lo cambia.

## 8. Perfil y preferencias (lote 10)

- Tabla `perfiles` (`usuario_id`, `nombre`, `foto_url`) o metadatos de Supabase. `GET /perfil` y `PATCH /perfil`.
- Foto de perfil: Supabase Storage, bucket privado por usuario (`avatares/<usuarioId>/…`), máximo 2 MB, jpg/png/webp. El front sube con una acción del servidor; el back guarda la ruta.
- Tabla `preferencias` (una fila por usuario, con valores por defecto). `GET /preferencias` y `PUT /preferencias`:
  - `diasAvisoTarjeta`: 3, 5, 7 o 10; por defecto 5.
  - `porcentajeAvisoSobre`: 5, 10 o 20; por defecto 10.
  - `zonaHoraria`: IANA, por defecto `America/Mexico_City`.
- `GET /resumen` debe usar estas preferencias para los avisos de tarjeta y de sobre por acabarse.

## 9. Opcional

- `POST /asignaciones/lote` con `[{ sobreId, monto }]`: Repartir manda todo junto y atómico. Si alguna falla, no se aplica ninguna.

## 10. Aclaraciones de comportamiento (ya funciona así, solo para que todos lo sepan)

- **Gasto con tarjeta:** el dominio ya mueve el monto del sobre elegido al sobre "Pago de <tarjeta>" (`presupuesto.ts`). Los sobres de pago de tarjeta no se ofrecen al elegir sobre en un gasto.
- **Apartar para tarjeta:** es una asignación desde Por repartir al sobre de pago (`POST /asignaciones`), o un movimiento entre sobres si el usuario elige otro sobre de origen. Solo hace falta para deuda anterior a la app o si quedó corto.
- **Categorías:** no pertenecen a un sobre. Cada parte de un gasto lleva su sobre y su categoría por separado.

## 11. Para el back: cuestiona esto

Angel pidió que el back revise estas decisiones y diga si la base las aguanta o si hay una mejor forma. En particular:

1. **Reemplazo de movimiento** (sección 2): ¿reversa + nuevo en una transacción es viable con los triggers actuales? ¿Conviene un campo `reemplazada_por` o basta con la reversa?
2. **Ajuste de saldo** (sección 3): ¿el sobrante entra contra `capital` o contra una fuente de ingreso "Ajustes"? ¿Rompe alguna regla de partida doble o de RLS?
3. **Cierre con negativos "arrastrar"** (sección 4): ¿cómo se representa un negativo inicial en el periodo nuevo sin romper la regla de que un sobre no puede quedar negativo (si la hay en triggers)?
4. **Cierre + periodo nuevo atómicos** (sección 4): ¿un solo endpoint o dos con compensación?
5. **Periodo vencido sin cerrar** (sección 4): ¿la base acepta movimientos con fecha fuera del rango del periodo abierto?
6. **Historial de periodos** (sección 5): ¿se calcula al vuelo o se guarda una foto al cerrar?
7. **Búsqueda sin acentos** (sección 1): ¿`unaccent` + índice, o algo más simple?
8. **Preferencias y perfil** (sección 8): ¿tablas propias o metadatos de Supabase?

Respuestas y objeciones a Angel por el orquestador antes de implementar.
