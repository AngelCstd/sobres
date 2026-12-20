ALTER TABLE "cuentas" ADD COLUMN "rol_de_sistema" TEXT;

UPDATE "cuentas" SET "rol_de_sistema" = 'sin_categoria' WHERE "es_sistema" AND "tipo" = 'gasto';
UPDATE "cuentas" SET "rol_de_sistema" = 'capital' WHERE "es_sistema" AND "tipo" = 'capital';

CREATE OR REPLACE FUNCTION fn_rol_de_sistema_por_defecto() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.es_sistema AND NEW.rol_de_sistema IS NULL THEN
    NEW.rol_de_sistema := CASE NEW.tipo WHEN 'gasto' THEN 'sin_categoria' WHEN 'capital' THEN 'capital' END;
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_rol_de_sistema_por_defecto
  BEFORE INSERT ON "cuentas"
  FOR EACH ROW EXECUTE FUNCTION fn_rol_de_sistema_por_defecto();

ALTER TABLE "cuentas" ADD CONSTRAINT "cuentas_rol_de_sistema_valido"
  CHECK ("rol_de_sistema" IS NULL OR ("es_sistema" AND "rol_de_sistema" IN ('sin_categoria', 'capital', 'ajuste')));

DROP INDEX IF EXISTS "cuentas_una_de_sistema_por_tipo";
CREATE UNIQUE INDEX "cuentas_una_de_sistema_por_rol"
  ON "cuentas" ("usuario_id", "tipo", coalesce("rol_de_sistema", ''))
  WHERE "es_sistema";

DROP INDEX IF EXISTS "cuentas_nombre_activo_key";
CREATE UNIQUE INDEX "cuentas_nombre_activo_key"
  ON "cuentas" ("usuario_id", lower(btrim("nombre")))
  WHERE "archivada_en" IS NULL AND NOT "es_sistema";

INSERT INTO "cuentas" ("usuario_id", "nombre", "tipo", "es_sistema", "rol_de_sistema")
SELECT "id", 'Ajuste', 'gasto', true, 'ajuste' FROM "perfiles"
ON CONFLICT DO NOTHING;

INSERT INTO "cuentas" ("usuario_id", "nombre", "tipo", "es_sistema", "rol_de_sistema")
SELECT "id", 'Ajuste', 'ingreso', true, 'ajuste' FROM "perfiles"
ON CONFLICT DO NOTHING;
