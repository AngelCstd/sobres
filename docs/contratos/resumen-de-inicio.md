# Contrato de API: Inicio y Detalle del periodo

Pedido por Angel el 16 dic 2026, después de aprobar el diseño "Lote 3 · Inicio por estados" del canvas (https://claude.ai/artifact/PpMXRN8eExBpb32mxu6vGf).
Lo escribe el hilo del front; lo implementa el hilo del back. Todo lo que diga "propuesta" se puede discutir.

Convenciones de siempre: montos como texto de dígitos en centavos (con `-` si es negativo), fechas `AAAA-MM-DD`, errores `{codigo, mensaje}`, Bearer de Supabase, solo lectura (no lleva Idempotency-Key).

## Qué ya existe y qué falta

| Lo que muestra el front | ¿Existe? | De dónde sale hoy |
|---|---|---|
| Periodo activo, fechas, días que quedan | Parcial | `GET /periodos` (sin "activo" ni días que quedan) |
| Tienes (efectivo + débito − tarjetas) | Parcial | `GET /cuentas` (el front tendría que sumar) |
| Por repartir | Parcial | `GET /sobres?periodoId` (buscar el de tipo por_repartir) |
| Sobres por acabarse (≤10%) | No | Hay que calcularlo sobre `GET /sobres` |
| Próximo pago de tarjeta | Parcial | `GET /tarjetas` (ciclo) + sobre Pago de tarjeta |
| Quién te debe | Parcial | `GET /cuentas` tipo persona con saldo > 0 |
| Últimos movimientos de todas las cuentas | **No** | Solo por cuenta o por sobre |
| Entró / Gastaste del periodo | **No** | — |
| En qué se fue (por sobre y por categoría) | **No** | — |

Propuesta: **dos endpoints nuevos de lectura** que junten todo en una sola llamada cada uno, para que el inicio cargue con un solo viaje (importante en el teléfono) y la regla de qué es un aviso viva en el dominio, no en el front.

---

## 1. `GET /resumen`

Todo lo que pinta el inicio. El front decide cómo se ve; el back decide **qué** está pendiente.

Se llama `/resumen` y no `GET /inicio` para no confundirlo con `POST /inicio` (preparar usuario).

### Respuesta 200

```json
{
  "periodo": {
    "id": "uuid",
    "nombre": "Diciembre 2026",
    "inicia": "2026-12-01",
    "termina": "2026-12-31",
    "hoy": "2026-12-19",
    "diasQueQuedan": 12,
    "estado": "en_curso"
  },
  "dinero": {
    "efectivoYDebito": "1330000",
    "deudaDeTarjetas": "420000",
    "tienes": "910000"
  },
  "porRepartir": "185000",
  "avisos": [
    { "tipo": "sobre_por_acabarse", "sobreId": "uuid", "nombre": "Súper", "disponible": "12000", "asignado": "300000" },
    { "tipo": "sobre_en_negativo", "sobreId": "uuid", "nombre": "Comida", "disponible": "-15000" },
    { "tipo": "pago_de_tarjeta", "cuentaId": "uuid", "nombre": "Azul", "fechaLimite": "2026-12-23", "diasQueQuedan": 4, "debes": "420000", "apartado": "380000" },
    { "tipo": "te_deben", "cuentaId": "uuid", "nombre": "Sofi", "monto": "45000" }
  ],
  "ultimosMovimientos": [
    {
      "transaccionId": "uuid",
      "fecha": "2026-12-19",
      "descripcion": "Súper Chedraui",
      "clase": "gasto",
      "monto": "-120000",
      "cuenta": { "id": "uuid", "nombre": "BBVA débito", "tipo": "debito" },
      "categoria": { "id": "uuid", "nombre": "Despensa", "color": "salvia", "icono": "🥦" }
    }
  ]
}
```

### Reglas

- **periodo**: el periodo abierto del usuario (solo hay uno, migración 8). `estado`:
  - `en_curso`: hoy está entre `inicia` y `termina`.
  - `terminado`: hoy es después de `termina` y no se ha cerrado. El front muestra "Tu periodo de diciembre ya terminó · Cerrar diciembre". `diasQueQuedan` = 0.
  - Si no hay periodo abierto: **404 `SIN_PERIODO_ABIERTO`**. El front manda al onboarding (cuenta nueva) o a crear periodo.
- **hoy** sale de `perfiles.hoy(usuarioId)` (zona horaria del usuario), igual que en `/tarjetas`.
- **dinero**:
  - `efectivoYDebito` = suma de saldos de cuentas tipo efectivo y débito.
  - `deudaDeTarjetas` = suma de lo que se debe en tarjetas, **en positivo**.
  - `tienes` = `efectivoYDebito − deudaDeTarjetas` (puede ser negativo).
  - No incluye cuentas tipo persona (lo que te deben va en avisos).
- **porRepartir**: saldo del sobre por_repartir. Puede ser `"0"` o negativo; el front lo oculta en 0 y lo pinta en rojo si es negativo ("Asignaste $X más de lo que tienes").
- **avisos**: lista ya ordenada por urgencia (el front muestra los 3 primeros y "Ver N más"). Orden propuesto:
  1. `sobre_en_negativo`: sobres de gasto con `disponible < 0`.
  2. `pago_de_tarjeta`: tarjetas con días configurados cuya fecha límite está a **7 días o menos** y `apartado < debes`. Si ya está todo apartado, no es aviso. `apartado` = saldo del sobre Pago de tarjeta de esa tarjeta.
  3. `sobre_por_acabarse`: sobres de gasto con `asignado > 0` y `0 ≤ disponible ≤ 10% de asignado`. Propuesta: el 10% y los 7 días como constantes del dominio (`UMBRAL_SOBRE_POR_ACABARSE`, `DIAS_DE_AVISO_DE_TARJETA`) con sus pruebas.
  4. `te_deben`: cuentas tipo persona con saldo > 0 (positivo = me debe). Más grande primero.
  - Lista vacía ⇒ el front muestra "Todo en orden ✓".
  - Los sobres de ahorro nunca generan aviso de "por acabarse".
- **ultimosMovimientos**: las 4 transacciones más recientes del usuario en **todas** sus cuentas (no solo del periodo), por `fecha` desc y luego por creación desc. Excluye las revertidas y sus reversas.
  - `monto` con signo desde el punto de vista del usuario: gasto negativo, ingreso positivo.
  - Una transferencia entre cuentas propias sale una vez con `monto` positivo y `clase: "transferencia"`.
  - Un pago dividido sale una vez con el total; `categoria` es la de la parte mayor, o `null` si no tiene.
  - `categoria: null` = sin categoría (el front pone ícono neutro).
  - Lista vacía ⇒ el front muestra "Aún no hay movimientos".

### Errores

| HTTP | código | cuándo |
|---|---|---|
| 401 | `NO_AUTENTICADO` | sin token o token inválido (ya existe) |
| 404 | `SIN_PERIODO_ABIERTO` | el usuario no tiene periodo abierto |

---

## 2. `GET /periodos/:periodoId/resumen`

Para el tablero "Detalle del periodo" (al tocar la pastilla del periodo). Funciona también con periodos cerrados, para ver meses anteriores después.

### Respuesta 200

```json
{
  "periodo": { "id": "uuid", "nombre": "Diciembre 2026", "inicia": "2026-12-01", "termina": "2026-12-31", "diasQueQuedan": 12, "estado": "en_curso" },
  "entro": "1500000",
  "gastaste": "864000",
  "porSobre": [
    { "sobreId": "uuid", "nombre": "Súper", "gastado": "288000" }
  ],
  "porCategoria": [
    { "categoriaId": "uuid", "nombre": "Despensa", "color": "salvia", "icono": "🥦", "gastado": "386000" },
    { "categoriaId": null, "nombre": "Sin categoría", "color": null, "icono": null, "gastado": "12000" }
  ]
}
```

### Reglas

- `estado` agrega `cerrado` para periodos ya cerrados (`diasQueQuedan` = 0).
- **entro**: suma de ingresos (clase ingreso) con fecha dentro del periodo. No cuenta saldo inicial, transferencias, cobros de préstamo ni dinero pedido prestado. *Pregunta abierta para Angel: ¿un cobro a Sofi cuenta como "entró"? Propuesta: no, porque no es dinero nuevo.*
- **gastaste**: suma de lo gastado del periodo en sobres de gasto y de ahorro (clase presupuesto `gasto`), en positivo, menos devoluciones. No cuenta préstamos a personas ni pagos de tarjeta (pagar la tarjeta no es gastar; el gasto se contó cuando compraste).
- **porSobre** y **porCategoria**: lo gastado del periodo agrupado, mayor primero, sin los que están en 0. Las partes de un pago dividido cuentan en su sobre y categoría.
- 404 `PERIODO_NO_ENCONTRADO` si no es del usuario (ya existe).

---

## Pruebas que esperaría (nombres de una línea)

- resumen: tienes resta la deuda de tarjetas al efectivo y débito
- resumen: por repartir sale en cero cuando todo tiene sobre
- resumen: un sobre al 10% de lo asignado aparece como por acabarse
- resumen: un sobre al 11% no aparece como aviso
- resumen: un sobre de ahorro nunca aparece como por acabarse
- resumen: un sobre en negativo va antes que cualquier otro aviso
- resumen: la tarjeta a 7 días con faltante aparece como aviso
- resumen: la tarjeta con todo apartado no aparece como aviso
- resumen: una persona que te debe aparece como aviso y una a la que le debes no
- resumen: sin pendientes la lista de avisos viene vacía
- resumen: los últimos movimientos son 4, de todas las cuentas, el más nuevo primero
- resumen: una transacción revertida no sale en los últimos movimientos
- resumen: un periodo vencido sin cerrar sale como terminado con cero días
- resumen: sin periodo abierto responde 404 SIN_PERIODO_ABIERTO
- resumen del periodo: entró suma solo ingresos del periodo
- resumen del periodo: gastaste no cuenta pagos de tarjeta ni préstamos
- resumen del periodo: una devolución resta de gastaste
- resumen del periodo: las partes de un pago dividido cuentan en su categoría
- resumen del periodo: un periodo de otro usuario responde 404

---

## Respuestas del back (16 dic 2026, ya implementado)

Los dos endpoints existen tal como están arriba, con estas precisiones:

1. **Ruta:** se queda `GET /resumen`. `POST /inicio` (preparar usuario) no cambia.
2. **Tipo de cuenta del débito:** no hay tipo `debito`. Débito y efectivo son tipo `efectivo`, así que `ultimosMovimientos[].cuenta.tipo` llega como `efectivo` o `tarjeta`. `cuenta` puede ser `null` si la transacción no toca cuentas propias.
3. **Signo del saldo de persona:** positivo = te debe y negativo = le debes. Solo los positivos generan `te_deben`.
4. **Aviso de tarjeta:** aparece si faltan 7 días o menos para la fecha límite (o ya pasó), `debes > 0` y `apartado < debes`. `debes` = lo del último corte que falta pagar (`porPagarDelCorte` de `/tarjetas`), no toda la deuda. Solo salen las tarjetas con días configurados. Constante del dominio: `DIAS_DE_AVISO_DE_TARJETA`.
5. **Estado del periodo:** además de `en_curso`, `terminado` y `cerrado` existe `por_empezar`, para cuando cierras antes de tiempo y el periodo nuevo aún no empieza. `diasQueQuedan` cuenta hasta `termina`. `/resumen` también trae `hoy`, y el detalle del periodo también.
6. **"Del periodo"** = transacciones guardadas en ese periodo (`periodo_id`), no por fecha. Una captura tardía cuenta en el periodo donde quedó.
7. **Entró** = ingresos netos de reversas. No cuenta cobros, préstamos pedidos ni saldo inicial. Para cambiarlo se toca `TIPOS_DE_CUENTA_QUE_CUENTAN_COMO_ENTRADA` en el dominio.
8. **Sobres por acabarse:** el umbral es `PORCENTAJE_SOBRE_POR_ACABARSE` = 10, e incluye el sobre en 0 con algo asignado. Se ordenan del más vacío al menos vacío. Los sobres en negativo se ordenan del más negativo al menos negativo.
9. **Últimos movimientos:** una transferencia entre cuentas propias sale con la cuenta de origen y el monto positivo. Un préstamo sale negativo y un cobro positivo. La categoría de sistema "Gastos" sale como `categoria: null`.
10. **porCategoria:** la de sistema sale como `categoriaId: null, nombre: "Sin categoría"`.

Pruebas: 31 de dominio (`packages/dominio/src/resumen.test.ts`), 20 HTTP (`apps/api/src/resumen.test.ts`) y 2 de contrato de repositorios (memoria y Prisma).
