ALTER TABLE "sobres" ADD COLUMN "descripcion" TEXT;
ALTER TABLE "sobres" ADD CONSTRAINT "sobres_descripcion_valida" CHECK ("descripcion" IS NULL OR char_length("descripcion") BETWEEN 1 AND 500);
