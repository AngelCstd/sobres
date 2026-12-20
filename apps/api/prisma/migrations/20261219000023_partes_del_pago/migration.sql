ALTER TABLE "movimientos" ADD COLUMN "parte" SMALLINT;
ALTER TABLE "movimientos" ADD CONSTRAINT "movimientos_parte_no_negativa" CHECK ("parte" IS NULL OR "parte" >= 0);
ALTER TABLE "movimientos_presupuesto" ADD COLUMN "parte" SMALLINT;
ALTER TABLE "movimientos_presupuesto" ADD CONSTRAINT "movimientos_presupuesto_parte_no_negativa" CHECK ("parte" IS NULL OR "parte" >= 0);
