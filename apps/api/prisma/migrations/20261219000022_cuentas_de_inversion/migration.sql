ALTER TABLE "cuentas"
  ADD COLUMN "es_inversion" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN "oculta" BOOLEAN NOT NULL DEFAULT false;

ALTER TABLE "cuentas"
  ADD CONSTRAINT "cuentas_inversion_es_efectivo" CHECK (NOT "es_inversion" OR "tipo" = 'efectivo');

ALTER TABLE "cuentas"
  ADD CONSTRAINT "cuentas_solo_se_ocultan_las_de_dinero" CHECK (NOT "oculta" OR "tipo" IN ('efectivo', 'tarjeta'));

CREATE OR REPLACE FUNCTION fn_inversion_no_cambia() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.es_inversion IS DISTINCT FROM OLD.es_inversion THEN
    RAISE EXCEPTION 'Una cuenta no cambia de ser o no ser de inversión' USING ERRCODE = 'P0117';
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_inversion_no_cambia
  BEFORE UPDATE OF "es_inversion" ON "cuentas"
  FOR EACH ROW EXECUTE FUNCTION fn_inversion_no_cambia();
