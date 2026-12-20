DROP INDEX "movimientos_presupuesto_usuario_id_sobre_id_idx";

ALTER TABLE "cuentas" ADD CONSTRAINT "cuentas_solo_mxn" CHECK ("moneda" = 'MXN') NOT VALID;

ALTER TABLE "cuentas" ADD CONSTRAINT "cuentas_nombre_no_vacio" CHECK (length(btrim("nombre")) > 0);
ALTER TABLE "sobres" ADD CONSTRAINT "sobres_nombre_no_vacio" CHECK (length(btrim("nombre")) > 0);
ALTER TABLE "periodos" ADD CONSTRAINT "periodos_nombre_no_vacio" CHECK (length(btrim("nombre")) > 0);
CREATE UNIQUE INDEX "cuentas_nombre_sin_mayusculas_key" ON "cuentas"("usuario_id", lower(btrim("nombre")));
CREATE UNIQUE INDEX "sobres_nombre_sin_mayusculas_key" ON "sobres"("usuario_id", lower(btrim("nombre")));

ALTER TABLE "movimientos_presupuesto" ADD CONSTRAINT "movimientos_presupuesto_clase_y_transaccion"
  CHECK (("clase" IN ('asignacion', 'mover', 'cierre', 'cobertura')) = ("transaccion_id" IS NULL)) NOT VALID;

ALTER TABLE "movimientos_presupuesto" ADD COLUMN "clave_idempotencia" TEXT;
CREATE UNIQUE INDEX "movimientos_presupuesto_usuario_id_clave_idempotencia_sobre_key"
  ON "movimientos_presupuesto"("usuario_id", "clave_idempotencia", "sobre_id");

CREATE FUNCTION fn_reversa_espejo() RETURNS trigger
LANGUAGE plpgsql AS $$
DECLARE
  v_original transacciones%ROWTYPE;
BEGIN
  SELECT * INTO v_original FROM transacciones WHERE id = NEW.revierte_id;
  IF NOT FOUND OR v_original.usuario_id <> NEW.usuario_id THEN
    RAISE EXCEPTION 'Una reversa solo puede corregir una transacción del mismo usuario' USING ERRCODE = 'P0107';
  END IF;
  IF v_original.clase = 'reversa' THEN
    RAISE EXCEPTION 'Una reversa no se revierte' USING ERRCODE = 'P0107';
  END IF;
  IF EXISTS (
    SELECT cuenta_id FROM movimientos WHERE transaccion_id IN (NEW.id, NEW.revierte_id)
     GROUP BY cuenta_id HAVING sum(monto_centavos) <> 0
  ) OR EXISTS (
    SELECT sobre_id FROM movimientos_presupuesto WHERE transaccion_id IN (NEW.id, NEW.revierte_id)
     GROUP BY sobre_id HAVING sum(monto_centavos) <> 0
  ) THEN
    RAISE EXCEPTION 'Una reversa debe ser el espejo exacto de la transacción que corrige' USING ERRCODE = 'P0108';
  END IF;
  RETURN NULL;
END;
$$;

CREATE CONSTRAINT TRIGGER trg_reversa_espejo
  AFTER INSERT ON transacciones
  DEFERRABLE INITIALLY DEFERRED
  FOR EACH ROW WHEN (NEW.clase = 'reversa')
  EXECUTE FUNCTION fn_reversa_espejo();

CREATE FUNCTION fn_archivar_sin_saldo() RETURNS trigger
LANGUAGE plpgsql AS $$
DECLARE
  v_saldo numeric;
BEGIN
  IF OLD.archivada_en IS NULL AND NEW.archivada_en IS NOT NULL THEN
    SELECT COALESCE(sum(monto_centavos), 0) INTO v_saldo FROM movimientos WHERE cuenta_id = NEW.id;
    IF v_saldo <> 0 THEN
      RAISE EXCEPTION 'Solo se archiva una cuenta con saldo en cero' USING ERRCODE = 'P0109';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_archivar_cuenta_sin_saldo
  BEFORE UPDATE ON cuentas
  FOR EACH ROW EXECUTE FUNCTION fn_archivar_sin_saldo();

CREATE FUNCTION fn_archivar_sobre_sin_saldo() RETURNS trigger
LANGUAGE plpgsql AS $$
DECLARE
  v_saldo numeric;
BEGIN
  IF OLD.archivado_en IS NULL AND NEW.archivado_en IS NOT NULL THEN
    SELECT COALESCE(sum(monto_centavos), 0) INTO v_saldo FROM movimientos_presupuesto WHERE sobre_id = NEW.id;
    IF v_saldo <> 0 THEN
      RAISE EXCEPTION 'Solo se archiva un sobre con saldo en cero' USING ERRCODE = 'P0210';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_archivar_sobre_sin_saldo
  BEFORE UPDATE ON sobres
  FOR EACH ROW EXECUTE FUNCTION fn_archivar_sobre_sin_saldo();

CREATE FUNCTION fn_movimiento_en_cuenta_activa() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  IF EXISTS (SELECT 1 FROM cuentas WHERE id = NEW.cuenta_id AND archivada_en IS NOT NULL)
     AND NOT EXISTS (SELECT 1 FROM transacciones WHERE id = NEW.transaccion_id AND clase = 'reversa') THEN
    RAISE EXCEPTION 'Una cuenta archivada solo recibe reversas' USING ERRCODE = 'P0110';
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_movimiento_en_cuenta_activa
  BEFORE INSERT ON movimientos
  FOR EACH ROW EXECUTE FUNCTION fn_movimiento_en_cuenta_activa();

CREATE FUNCTION fn_presupuesto_en_sobre_activo() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  IF EXISTS (SELECT 1 FROM sobres WHERE id = NEW.sobre_id AND archivado_en IS NOT NULL)
     AND NOT EXISTS (SELECT 1 FROM transacciones WHERE id = NEW.transaccion_id AND clase = 'reversa') THEN
    RAISE EXCEPTION 'Un sobre archivado solo recibe reversas' USING ERRCODE = 'P0211';
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_presupuesto_en_sobre_activo
  BEFORE INSERT ON movimientos_presupuesto
  FOR EACH ROW EXECUTE FUNCTION fn_presupuesto_en_sobre_activo();
