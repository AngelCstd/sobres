# Cuentas de inversión (GBM) y detalle del historial — contrato del back

Fecha: 19 dic 2026. Migraciones nuevas: 22 (`cuentas_de_inversion`) y 23 (`partes_del_pago`).
Montos en JSON como texto en centavos, como siempre.

## Parte 1 · Cuentas de inversión

### Cómo se modela (decisión del back)
- Una cuenta de inversión se guarda como dinero propio (tipo `efectivo` por dentro) con la marca `esInversion: true`.
  Así sigue contando en el cuadre de sobres: lo que hay en GBM tiene que estar en algún sobre (normalmente el de ahorro).
  Un tipo nuevo aparte habría roto el invariante "suma de sobres = dinero en cuentas".
- "Ocultar en inicio" es la marca `oculta`. La cuenta sigue en los saldos y en el cuadre; solo no se suma en "Tienes" del inicio.
- Solo se pueden ocultar cuentas de dinero: efectivo/débito, tarjeta e inversión.
- Una cuenta no puede pasar de normal a inversión ni al revés.

### POST /cuentas
Cuerpo nuevo aceptado:
```json
{ "nombre": "GBM", "tipo": "inversion", "icono": "📈", "oculta": true }
```
- `tipo: "inversion"` crea la cuenta de inversión.
- `oculta` es opcional (por defecto `false`). Vale para `efectivo`, `tarjeta` e `inversion`.
- `oculta: true` en una persona, fuente o categoría responde **422 `CUENTA_NO_SE_OCULTA`**.

### PATCH /cuentas/:id
- Acepta `{ "oculta": true | false }`, junto con lo que ya aceptaba. Mismo 422 si la cuenta no es de dinero.

### GET /cuentas
- Cada cuenta trae dos campos nuevos: `esInversion` (boolean) y `oculta` (boolean).
- Una inversión sale con `tipo: "efectivo"` y `esInversion: true`. El front la muestra como "Inversión".
- Las ocultas también se listan; el front decide dónde esconderlas (en Cuentas se pueden mostrar en una sección aparte).

### GET /resumen (inicio)
- `dinero.tienes` y `dinero.efectivoYDebito` ya NO suman las cuentas ocultas.
- Campo nuevo `dinero.enCuentasOcultas`: el neto de las cuentas ocultas, por si el front quiere un "+ $X en cuentas ocultas".

### Meter dinero a GBM la primera vez
No hace falta un endpoint nuevo:
1. `POST /transferencias` de débito a GBM: mueve el dinero entre cuentas sin tocar sobres.
2. Si ese dinero no estaba ya en el sobre de ahorro, `POST /asignaciones` hacia el sobre de ahorro.

Si se crea la cuenta con saldo inicial, ese saldo entra a Por repartir como cualquier otra cuenta, y luego se reparte al sobre.

### POST /cuentas/:cuentaId/saldo-de-inversion (pantalla "Actualizar saldo")
Cuerpo:
```json
{ "saldoRealCentavos": "1053000", "sobreId": "<sobre de ahorro>", "notas": "Cierre de diciembre" }
```
- `saldoRealCentavos` es lo que GBM dice hoy (0 o más). `notas` es opcional. Admite `Idempotency-Key`.
- El back compara con el saldo que conoce y registra la diferencia con fecha de hoy, directo en el sobre elegido. No pasa por Por repartir.
  - **Ganancia** (saldo real mayor): un ingreso desde la fuente **"Rendimientos &lt;nombre de la cuenta&gt;"** (ej. "Rendimientos GBM"). La fuente se crea sola la primera vez y luego se reutiliza. Cuenta en "Entró" del periodo.
  - **Pérdida** (saldo real menor): un gasto en la categoría **"Pérdida de inversión"**, también creada sola. Sale en gastado y en las categorías del periodo.
- Respuesta **201**, como cualquier registro: `{ "transaccionId", "periodoId", "capturaTardia" }`. Se deshace y se corrige como cualquier otro movimiento.

Errores:
| Código | HTTP | Cuándo |
|---|---|---|
| `CUENTA_NO_ES_DE_INVERSION` | 422 | La cuenta no es de inversión |
| `SIN_DIFERENCIA` | 422 | El saldo real es igual al que ya tiene (el front puede decir "Ya está al día") |
| `SOBRE_NO_PUEDE_DAR_DINERO` | 422 | El sobre no es de gasto, ahorro ni Por repartir (ej. un Pago de tarjeta) |
| `PERIODO_VENCIDO` | 409 | Como en todo registro: hay que cerrar el periodo primero |
| — | 400 | Falta `sobreId`, saldo negativo o un campo de más |
| — | 404 | La cuenta no existe |

## Parte 2 · Pedidos del Historial

### GET /transacciones/:id → `partes` (emparejadas)
Campo nuevo `partes`, en orden:
```json
"partes": [
  { "parte": 0, "cuenta": { "id": "...", "nombre": "Ian", "tipo": "persona", "color": null, "icono": "🧑" },
    "sobre": { "id": "...", "nombre": "Gustos" }, "monto": "25000", "notas": "Su mitad" },
  { "parte": 1, "cuenta": { "id": "...", "nombre": "Restaurantes", "tipo": "gasto", "color": "durazno", "icono": "🍝" },
    "sobre": { "id": "...", "nombre": "Comida" }, "monto": "25000", "notas": null }
]
```
- `cuenta.tipo` dice qué es la parte: `gasto` = categoría, `persona` = préstamo a esa persona.
- El emparejamiento ya no depende del monto: cada línea guarda su número de parte (migración 23).
- Vale para gastos, préstamos y pagos divididos registrados desde ahora (un gasto simple trae una sola parte).
- No incluye la cuenta que pagó ni el Pago de tarjeta.
- Movimientos guardados ANTES de la migración 23 traen `partes: []`; para esos el front puede seguir usando `cuentas`/`sobres`. Como la base de Angel se vació el 19 de diciembre, serán muy pocos.
- `cuentas[]` y `sobres[]` traen además `parte` (número o `null`).

### GET /transacciones/:id → `deshechaEn`
- Es la fecha (`YYYY-MM-DD`) de la reversa, o `null` si no se ha deshecho.
- Una corrección también deja el original deshecho; ahí `deshechaEn` es la fecha de la corrección.

### Total del filtro en GET /movimientos
**No se hizo por ahora** (era opcional). Para dar "3 gastos · $3,050" bien, el back tendría que leer todas las filas del filtro, no solo la página.
Si el Historial lo necesita, se hace como una ruta aparte de conteo (ej. `GET /movimientos/total` con los mismos filtros). Avisar.

### Corregir "Me prestaron"
`POST /transacciones/:id/correccion` acepta el tipo `deuda`. Los datos son los mismos de `POST /deudas`:
```json
{ "tipo": "deuda", "datos": { "cuentaEfectivoId": "...", "cuentaPersonaId": "...", "montoCentavos": "150000", "fecha": "2025-06-18", "descripcion": "Me prestó Ana", "notas": null } }
```
- "Me prestaron" solo se corrige a "Me prestaron". Cualquier otro tipo responde 422 `CORRECCION_DE_OTRO_TIPO`.
- Aplican las mismas reglas que a las otras correcciones: solo en el periodo abierto (409 `SOLO_SE_CORRIGE_EL_PERIODO_ABIERTO`) y sin deshacer antes.

## Parte 3 · Pedidos de la pantalla de Periodo (20 dic)

Migración nueva: 24 (`editar_periodo_y_deshacer_sobres`). Crea la tabla `reversas_de_grupo` y revisa en la base que un periodo editado siga pegado al anterior.

### PATCH /periodos/:id ("Editar fechas o nombre")
Cuerpo, con al menos un campo:
```json
{ "nombre": "Diciembre", "inicia": "2026-12-01", "termina": "2027-01-14" }
```
Responde **200** con el periodo: `{ id, nombre, inicia, termina, cerrado }`.

Reglas:
- El nombre se puede cambiar siempre. Las fechas, solo en el periodo abierto.
- `inicia` solo se puede mover en el primer periodo. En los demás tiene que ser el día después de que terminó el anterior.
- No se puede acortar el periodo si deja fuera algo ya registrado. Las capturas tardías (fechas antes del inicio) no cuentan.
- Alargar `termina` es la forma de seguir registrando sin cerrar, por ejemplo si te pagan unos días después.

| Código | HTTP | Cuándo |
|---|---|---|
| `PERIODO_YA_CERRADO` | 409 | Cambiar fechas de un periodo cerrado |
| `PERIODO_NO_CONTIGUO` | 409 | El inicio ya no sigue al periodo anterior |
| `MOVIMIENTOS_FUERA_DEL_PERIODO` | 409 | Las fechas dejarían fuera movimientos ya registrados |
| `RANGO_DE_PERIODO_INVALIDO` | 422 | `termina` antes de `inicia` |
| `FECHA_INVALIDA` | 422 | Una fecha que no existe |
| `PERIODO_NO_ENCONTRADO` | 404 | No existe |
| — | 400 | Cuerpo vacío o un campo de más |

### GET /periodos/ahorro (gráfica "Ahorro acumulado")
Todos los periodos, del más antiguo al más reciente:
```json
[
  { "id": "...", "nombre": "Noviembre 2026", "inicia": "2026-11-01", "termina": "2026-11-30", "cerrado": true, "ahorrado": "150000", "acumulado": "150000" },
  { "id": "...", "nombre": "Diciembre 2026", "inicia": "2026-12-01", "termina": "2026-12-31", "cerrado": false, "ahorrado": "-20000", "acumulado": "130000" }
]
```
- `ahorrado` es el cambio neto de los sobres de ahorro en ese periodo: lo que se les metió, menos lo que se gastó o se sacó de ellos. Incluye las ganancias y pérdidas de inversión, porque esas van directo al sobre de ahorro. Puede ser negativo.
- `acumulado` es lo que había en todos los sobres de ahorro al terminar ese periodo, contando el periodo abierto hasta hoy.
- Se eligió una ruta aparte y no `GET /periodos/:id/resumen`, para que la gráfica salga con una sola llamada.

### "ahorraste" en GET /periodos/:id/cierre/vista-previa
- Campo nuevo `ahorraste`: el mismo `ahorrado` de ese periodo, calculado antes de cerrar.

### POST /movimientos-entre-sobres/:grupoId/reversa (Deshacer en Apartar, Mover y Agregar)
- Sin cuerpo. Admite `Idempotency-Key`. Responde **201** con `{ "grupoId": "<id de la reversa>" }`.
- Registra el movimiento contrario con fecha de hoy. Si el periodo ya venció, usa su último día.
- En `GET /movimientos`, la fila original sale con `deshecha: true` y la reversa no aparece como fila.
- `GET /movimientos-entre-sobres/:grupoId` trae ahora `deshecha` y `deshechaEn`.

| Código | HTTP | Cuándo |
|---|---|---|
| `MOVIMIENTO_ENTRE_SOBRES_YA_DESHECHO` | 409 | Ya se deshizo, o es la reversa de otro |
| `SOLO_SE_CORRIGE_EL_PERIODO_ABIERTO` | 409 | Es de un periodo cerrado; ahí se arregla con otro movimiento |
| `MOVIMIENTO_ENTRE_SOBRES_NO_ENCONTRADO` | 404 | No existe |

## Parte 4 · Descripción en los sobres (20 dic)

Migración nueva: 25 (`descripcion_de_sobres`). Agrega la columna `descripcion` a `sobres`, opcional, de 1 a 500 letras.

Sirve para que un sobre agrupe varias cosas. Ejemplo: sobre "IA", con la descripción "Claude y Antigravity".

- **POST /sobres** acepta `descripcion` (texto o `null`, opcional). Se le quitan los espacios de los lados; un texto vacío se guarda como `null`.
  ```json
  { "nombre": "IA", "tipo": "gasto", "metaCentavos": "80000", "icono": "🤖", "descripcion": "Claude y Antigravity" }
  ```
- **PATCH /sobres/:id** acepta `descripcion`. Para quitarla, se manda `null` o `""`.
- **GET /sobres**: cada `sobre` trae `descripcion` (texto o `null`).
- Más de 500 letras responde **400**.
- Por repartir y los Pago de tarjeta siguen sin poder editarse: PATCH responde 422 `SOBRE_DE_SISTEMA`, como antes.

---

## Parte 5 · Prestar con tarjeta de crédito ya no aparta de ningún sobre (dic 20)

Pedido de Angel: prestarle a alguien con la tarjeta de crédito no debe mover dinero de sus sobres.

- `POST /prestamos`: `sobreOrigenId` ahora es **opcional** (puede omitirse o ir `null`).
  - Con **tarjeta**: no se elige sobre. Si llega uno, se ignora. La deuda de la tarjeta sube, la persona te debe, y **ningún sobre se mueve** (ni el de origen ni el Pago de tarjeta). La deuda queda como "falta por cubrir" en el Pago de esa tarjeta, igual que cualquier deuda sin apartar.
  - Con **efectivo/débito**: el sobre sigue siendo obligatorio. Sin él → `422 PRESTAMO_SIN_SOBRE`.
- `POST /pagos`, parte `tipo: 'prestamo'`: `sobreId` también es opcional, con la misma regla. En un pago con tarjeta, las partes de gasto siguen moviéndose de su sobre al Pago de tarjeta; a Pago de tarjeta entra **solo la suma de los gastos**, no la de los préstamos.
- `POST /transacciones/:id/correccion` con `tipo: 'prestamo'` o `'pago'` sigue la misma regla.
- Cobro (`POST /cobros`): sin cambio, entra a Por repartir.
- Deshacer un préstamo con tarjeta funciona igual (no hay líneas de sobres que revertir).
- Préstamos con tarjeta ya guardados antes de este cambio conservan su movimiento al Pago de tarjeta; no se tocan.

Front: en "Yo presté" (y en las partes de préstamo del gasto dividido) ocultar el selector de sobre cuando la cuenta es tarjeta y no mandar `sobreId`; con débito sigue siendo obligatorio.
