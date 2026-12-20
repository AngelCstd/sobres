ALTER TABLE "transacciones" DISABLE TRIGGER "trg_transacciones_inmutables";
UPDATE "transacciones" AS t
   SET "periodo_id" = p."id"
  FROM "periodos" AS p
 WHERE t."periodo_id" IS NULL
   AND p."usuario_id" = t."usuario_id"
   AND t."fecha" BETWEEN p."inicia" AND p."termina";
ALTER TABLE "transacciones" ENABLE TRIGGER "trg_transacciones_inmutables";

DO $$
DECLARE
  v_sin_periodo integer;
  v_ajenas integer;
BEGIN
  SELECT count(*) INTO v_sin_periodo FROM "transacciones" WHERE "periodo_id" IS NULL;
  SELECT count(*) INTO v_ajenas
    FROM "transacciones" AS t JOIN "periodos" AS p ON p."id" = t."periodo_id"
   WHERE p."usuario_id" <> t."usuario_id";
  IF v_sin_periodo > 0 OR v_ajenas > 0 THEN
    RAISE EXCEPTION '% transacciones no caen en ningún periodo y % apuntan al periodo de otro usuario: corrige esos datos antes de aplicar esta migración', v_sin_periodo, v_ajenas;
  END IF;
END;
$$;

ALTER TABLE "transacciones" ALTER COLUMN "periodo_id" SET NOT NULL;

CREATE FUNCTION fn_transaccion_en_periodo_abierto() RETURNS trigger
LANGUAGE plpgsql AS $$
DECLARE
  v_cerrado timestamptz;
BEGIN
  IF NEW.periodo_id IS NULL THEN
    RETURN NEW;
  END IF;
  SELECT cerrado_en INTO v_cerrado FROM periodos WHERE id = NEW.periodo_id AND usuario_id = NEW.usuario_id FOR SHARE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'La transacción y su periodo deben ser del mismo usuario' USING ERRCODE = 'P0111';
  END IF;
  IF v_cerrado IS NOT NULL THEN
    RAISE EXCEPTION 'No se puede registrar en un periodo cerrado' USING ERRCODE = 'P0203';
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_transaccion_en_periodo_abierto
  BEFORE INSERT ON transacciones
  FOR EACH ROW EXECUTE FUNCTION fn_transaccion_en_periodo_abierto();

CREATE OR REPLACE FUNCTION fn_movimiento_presupuesto_valido() RETURNS trigger
LANGUAGE plpgsql AS $$
DECLARE
  v_cerrado timestamptz;
BEGIN
  SELECT cerrado_en INTO v_cerrado FROM periodos WHERE id = NEW.periodo_id AND usuario_id = NEW.usuario_id FOR SHARE;
  IF NOT FOUND OR NOT EXISTS (SELECT 1 FROM sobres WHERE id = NEW.sobre_id AND usuario_id = NEW.usuario_id) THEN
    RAISE EXCEPTION 'El movimiento, su sobre y su periodo deben ser del mismo usuario' USING ERRCODE = 'P0202';
  END IF;
  IF NEW.transaccion_id IS NOT NULL AND NOT EXISTS (
    SELECT 1 FROM transacciones WHERE id = NEW.transaccion_id AND periodo_id = NEW.periodo_id
  ) THEN
    RAISE EXCEPTION 'El movimiento de presupuesto debe estar en el mismo periodo que su transacción' USING ERRCODE = 'P0212';
  END IF;
  IF v_cerrado IS NOT NULL THEN
    RAISE EXCEPTION 'No se puede registrar en un periodo cerrado' USING ERRCODE = 'P0203';
  END IF;
  RETURN NEW;
END;
$$;
