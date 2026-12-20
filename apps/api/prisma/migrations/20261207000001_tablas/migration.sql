CREATE TYPE "tipo_cuenta" AS ENUM ('efectivo', 'tarjeta', 'persona', 'ingreso', 'gasto', 'capital');

CREATE TYPE "clase_transaccion" AS ENUM ('ingreso', 'gasto', 'transferencia', 'prestamo', 'cobro', 'deuda', 'pago_deuda', 'saldo_inicial', 'reversa');

CREATE TYPE "tipo_sobre" AS ENUM ('gasto', 'ahorro', 'por_repartir', 'pago_tarjeta');

CREATE TYPE "clase_presupuesto" AS ENUM ('saldo_inicial', 'ingreso', 'asignacion', 'mover', 'gasto', 'tarjeta', 'pago_tarjeta', 'prestamo', 'cobro', 'deuda', 'pago_deuda', 'cierre', 'cobertura');

CREATE TABLE "perfiles" (
    "id" UUID NOT NULL,
    "zona_horaria" TEXT NOT NULL DEFAULT 'America/Mexico_City',
    "dia_de_pago" SMALLINT NOT NULL DEFAULT 1,
    "creado_en" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "perfiles_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "cuentas" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "usuario_id" UUID NOT NULL,
    "nombre" TEXT NOT NULL,
    "tipo" "tipo_cuenta" NOT NULL,
    "moneda" CHAR(3) NOT NULL DEFAULT 'MXN',
    "es_sistema" BOOLEAN NOT NULL DEFAULT false,
    "icono" TEXT,
    "color" TEXT,
    "archivada_en" TIMESTAMPTZ(6),
    "creada_en" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "cuentas_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "transacciones" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "usuario_id" UUID NOT NULL,
    "fecha" DATE NOT NULL,
    "descripcion" TEXT NOT NULL,
    "clase" "clase_transaccion" NOT NULL,
    "clave_idempotencia" TEXT,
    "revierte_id" UUID,
    "creada_en" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "transacciones_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "movimientos" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "usuario_id" UUID NOT NULL,
    "transaccion_id" UUID NOT NULL,
    "cuenta_id" UUID NOT NULL,
    "monto_centavos" BIGINT NOT NULL,

    CONSTRAINT "movimientos_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "sobres" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "usuario_id" UUID NOT NULL,
    "nombre" TEXT NOT NULL,
    "tipo" "tipo_sobre" NOT NULL,
    "monto_objetivo_centavos" BIGINT NOT NULL DEFAULT 0,
    "cuenta_tarjeta_id" UUID,
    "icono" TEXT,
    "color" TEXT,
    "archivado_en" TIMESTAMPTZ(6),
    "creado_en" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "sobres_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "periodos" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "usuario_id" UUID NOT NULL,
    "nombre" TEXT NOT NULL,
    "inicia" DATE NOT NULL,
    "termina" DATE NOT NULL,
    "cerrado_en" TIMESTAMPTZ(6),
    "creado_en" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "periodos_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "movimientos_presupuesto" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "usuario_id" UUID NOT NULL,
    "periodo_id" UUID NOT NULL,
    "sobre_id" UUID NOT NULL,
    "transaccion_id" UUID,
    "grupo_id" UUID NOT NULL,
    "monto_centavos" BIGINT NOT NULL,
    "clase" "clase_presupuesto" NOT NULL,
    "nota" TEXT,
    "creado_en" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "movimientos_presupuesto_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "cuentas_usuario_id_nombre_key" ON "cuentas"("usuario_id", "nombre");

CREATE UNIQUE INDEX "transacciones_revierte_id_key" ON "transacciones"("revierte_id");

CREATE INDEX "transacciones_usuario_id_fecha_idx" ON "transacciones"("usuario_id", "fecha");

CREATE UNIQUE INDEX "transacciones_usuario_id_clave_idempotencia_key" ON "transacciones"("usuario_id", "clave_idempotencia");

CREATE INDEX "movimientos_transaccion_id_idx" ON "movimientos"("transaccion_id");

CREATE INDEX "movimientos_usuario_id_cuenta_id_idx" ON "movimientos"("usuario_id", "cuenta_id");

CREATE UNIQUE INDEX "sobres_cuenta_tarjeta_id_key" ON "sobres"("cuenta_tarjeta_id");

CREATE UNIQUE INDEX "sobres_usuario_id_nombre_key" ON "sobres"("usuario_id", "nombre");

CREATE INDEX "periodos_usuario_id_inicia_idx" ON "periodos"("usuario_id", "inicia");

CREATE INDEX "movimientos_presupuesto_usuario_id_sobre_id_idx" ON "movimientos_presupuesto"("usuario_id", "sobre_id");

CREATE INDEX "movimientos_presupuesto_periodo_id_idx" ON "movimientos_presupuesto"("periodo_id");

CREATE INDEX "movimientos_presupuesto_transaccion_id_idx" ON "movimientos_presupuesto"("transaccion_id");

ALTER TABLE "transacciones" ADD CONSTRAINT "transacciones_revierte_id_fkey" FOREIGN KEY ("revierte_id") REFERENCES "transacciones"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "movimientos" ADD CONSTRAINT "movimientos_transaccion_id_fkey" FOREIGN KEY ("transaccion_id") REFERENCES "transacciones"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "movimientos" ADD CONSTRAINT "movimientos_cuenta_id_fkey" FOREIGN KEY ("cuenta_id") REFERENCES "cuentas"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "sobres" ADD CONSTRAINT "sobres_cuenta_tarjeta_id_fkey" FOREIGN KEY ("cuenta_tarjeta_id") REFERENCES "cuentas"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "movimientos_presupuesto" ADD CONSTRAINT "movimientos_presupuesto_periodo_id_fkey" FOREIGN KEY ("periodo_id") REFERENCES "periodos"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "movimientos_presupuesto" ADD CONSTRAINT "movimientos_presupuesto_sobre_id_fkey" FOREIGN KEY ("sobre_id") REFERENCES "sobres"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "movimientos_presupuesto" ADD CONSTRAINT "movimientos_presupuesto_transaccion_id_fkey" FOREIGN KEY ("transaccion_id") REFERENCES "transacciones"("id") ON DELETE RESTRICT ON UPDATE CASCADE;


ALTER TABLE "perfiles" ADD CONSTRAINT "perfiles_id_fkey" FOREIGN KEY ("id") REFERENCES auth.users("id") ON DELETE CASCADE;
ALTER TABLE "cuentas" ADD CONSTRAINT "cuentas_usuario_id_fkey" FOREIGN KEY ("usuario_id") REFERENCES "perfiles"("id") ON DELETE RESTRICT;
ALTER TABLE "transacciones" ADD CONSTRAINT "transacciones_usuario_id_fkey" FOREIGN KEY ("usuario_id") REFERENCES "perfiles"("id") ON DELETE RESTRICT;
ALTER TABLE "movimientos" ADD CONSTRAINT "movimientos_usuario_id_fkey" FOREIGN KEY ("usuario_id") REFERENCES "perfiles"("id") ON DELETE RESTRICT;
ALTER TABLE "sobres" ADD CONSTRAINT "sobres_usuario_id_fkey" FOREIGN KEY ("usuario_id") REFERENCES "perfiles"("id") ON DELETE RESTRICT;
ALTER TABLE "periodos" ADD CONSTRAINT "periodos_usuario_id_fkey" FOREIGN KEY ("usuario_id") REFERENCES "perfiles"("id") ON DELETE RESTRICT;
ALTER TABLE "movimientos_presupuesto" ADD CONSTRAINT "movimientos_presupuesto_usuario_id_fkey" FOREIGN KEY ("usuario_id") REFERENCES "perfiles"("id") ON DELETE RESTRICT;
