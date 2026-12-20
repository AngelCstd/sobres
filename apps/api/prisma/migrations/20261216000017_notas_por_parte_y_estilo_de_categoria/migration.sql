ALTER TABLE "movimientos" ADD COLUMN "notas" TEXT;

ALTER TABLE "movimientos"
  ADD CONSTRAINT "movimientos_notas_largo" CHECK ("notas" IS NULL OR char_length("notas") BETWEEN 1 AND 2000);

ALTER TABLE "cuentas"
  ADD CONSTRAINT "cuentas_color_de_la_paleta" CHECK (
    "color" IS NULL OR "color" IN ('durazno', 'cielo', 'rosa', 'salvia', 'vainilla', 'lavanda', 'terracota')
  ) NOT VALID;

ALTER TABLE "cuentas"
  ADD CONSTRAINT "cuentas_icono_largo" CHECK ("icono" IS NULL OR char_length("icono") BETWEEN 1 AND 16) NOT VALID;

ALTER TABLE "cuentas" VALIDATE CONSTRAINT "cuentas_color_de_la_paleta";
ALTER TABLE "cuentas" VALIDATE CONSTRAINT "cuentas_icono_largo";
