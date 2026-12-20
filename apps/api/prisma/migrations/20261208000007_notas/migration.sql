ALTER TABLE "transacciones" ADD COLUMN "notas" TEXT;

ALTER TABLE "transacciones"
  ADD CONSTRAINT "transacciones_notas_largo" CHECK ("notas" IS NULL OR char_length("notas") BETWEEN 1 AND 2000);
