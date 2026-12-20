ALTER TABLE "cuentas" ADD COLUMN "dia_de_corte" SMALLINT;
ALTER TABLE "cuentas" ADD COLUMN "dia_limite" SMALLINT;
ALTER TABLE "cuentas" ADD CONSTRAINT "cuentas_dias_de_tarjeta" CHECK (
  ("dia_de_corte" IS NULL AND "dia_limite" IS NULL)
  OR (
    "tipo" = 'tarjeta'
    AND "dia_de_corte" IS NOT NULL AND "dia_de_corte" BETWEEN 1 AND 31
    AND "dia_limite" IS NOT NULL AND "dia_limite" BETWEEN 1 AND 31
  )
);
