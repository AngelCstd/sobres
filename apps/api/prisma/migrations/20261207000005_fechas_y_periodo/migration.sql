ALTER TABLE "movimientos_presupuesto" ADD COLUMN "fecha" DATE;
ALTER TABLE "movimientos_presupuesto" DISABLE TRIGGER "trg_movimientos_presupuesto_inmutables";
UPDATE "movimientos_presupuesto" AS mp
   SET "fecha" = COALESCE((SELECT t."fecha" FROM "transacciones" AS t WHERE t."id" = mp."transaccion_id"), mp."creado_en"::date);
ALTER TABLE "movimientos_presupuesto" ENABLE TRIGGER "trg_movimientos_presupuesto_inmutables";
ALTER TABLE "movimientos_presupuesto" ALTER COLUMN "fecha" SET NOT NULL;
CREATE INDEX "movimientos_presupuesto_usuario_id_sobre_id_fecha_idx" ON "movimientos_presupuesto"("usuario_id", "sobre_id", "fecha");

ALTER TABLE "transacciones" ADD COLUMN "periodo_id" UUID;
UPDATE "transacciones" AS t
   SET "periodo_id" = (SELECT mp."periodo_id" FROM "movimientos_presupuesto" AS mp WHERE mp."transaccion_id" = t."id" LIMIT 1);
ALTER TABLE "transacciones" ADD CONSTRAINT "transacciones_periodo_id_fkey" FOREIGN KEY ("periodo_id") REFERENCES "periodos"("id") ON DELETE RESTRICT;
CREATE INDEX "transacciones_periodo_id_idx" ON "transacciones"("periodo_id");

CREATE OR REPLACE FUNCTION fn_transacciones_inmutables() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'DELETE'
     OR NEW.fecha IS DISTINCT FROM OLD.fecha
     OR NEW.usuario_id IS DISTINCT FROM OLD.usuario_id
     OR NEW.clase IS DISTINCT FROM OLD.clase
     OR NEW.clave_idempotencia IS DISTINCT FROM OLD.clave_idempotencia
     OR NEW.revierte_id IS DISTINCT FROM OLD.revierte_id
     OR NEW.periodo_id IS DISTINCT FROM OLD.periodo_id THEN
    RAISE EXCEPTION 'De una transacción solo se puede cambiar la descripción' USING ERRCODE = 'P0106';
  END IF;
  RETURN NEW;
END;
$$;
