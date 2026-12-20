ALTER TABLE "transacciones" ADD COLUMN "relacionada_id" UUID;
ALTER TABLE "transacciones" ADD CONSTRAINT "transacciones_relacionada_id_fkey" FOREIGN KEY ("relacionada_id") REFERENCES "transacciones"("id") ON DELETE RESTRICT ON UPDATE NO ACTION;
ALTER TABLE "transacciones" ADD CONSTRAINT "transacciones_devolucion_con_original" CHECK (("clase" = 'devolucion') = ("relacionada_id" IS NOT NULL));
CREATE INDEX "transacciones_relacionada_id_idx" ON "transacciones"("relacionada_id");

CREATE OR REPLACE FUNCTION fn_transacciones_inmutables() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'DELETE'
     OR NEW.fecha IS DISTINCT FROM OLD.fecha
     OR NEW.usuario_id IS DISTINCT FROM OLD.usuario_id
     OR NEW.clase IS DISTINCT FROM OLD.clase
     OR NEW.clave_idempotencia IS DISTINCT FROM OLD.clave_idempotencia
     OR NEW.revierte_id IS DISTINCT FROM OLD.revierte_id
     OR NEW.periodo_id IS DISTINCT FROM OLD.periodo_id
     OR NEW.relacionada_id IS DISTINCT FROM OLD.relacionada_id THEN
    RAISE EXCEPTION 'De una transacción solo se puede cambiar la descripción' USING ERRCODE = 'P0106';
  END IF;
  RETURN NEW;
END;
$$;

CREATE FUNCTION fn_devolucion_valida() RETURNS trigger
LANGUAGE plpgsql AS $$
DECLARE
  v_original transacciones%ROWTYPE;
BEGIN
  SELECT * INTO v_original FROM transacciones WHERE id = NEW.relacionada_id FOR UPDATE;
  IF NOT FOUND
     OR v_original.usuario_id <> NEW.usuario_id
     OR v_original.clase NOT IN ('gasto', 'pago_dividido')
     OR EXISTS (SELECT 1 FROM transacciones WHERE revierte_id = v_original.id) THEN
    RAISE EXCEPTION 'Una devolución corrige un gasto o un pago dividido vigente del mismo usuario' USING ERRCODE = 'P0112';
  END IF;
  IF EXISTS (
    WITH devoluciones AS (
      SELECT id FROM transacciones WHERE relacionada_id = v_original.id
      UNION ALL
      SELECT r.id FROM transacciones AS r JOIN transacciones AS d ON r.revierte_id = d.id WHERE d.relacionada_id = v_original.id
    ),
    original AS (
      SELECT cuenta_id, sum(monto_centavos) AS suma FROM movimientos WHERE transaccion_id = v_original.id GROUP BY cuenta_id
    ),
    devuelto AS (
      SELECT cuenta_id, sum(monto_centavos) AS suma FROM movimientos
       WHERE transaccion_id IN (SELECT id FROM devoluciones) GROUP BY cuenta_id
    )
    SELECT 1 FROM devuelto LEFT JOIN original USING (cuenta_id)
     WHERE devuelto.suma <> 0
       AND (original.suma IS NULL OR sign(devuelto.suma) = sign(original.suma) OR abs(devuelto.suma) > abs(original.suma))
  ) OR EXISTS (
    WITH devoluciones AS (
      SELECT id FROM transacciones WHERE relacionada_id = v_original.id
      UNION ALL
      SELECT r.id FROM transacciones AS r JOIN transacciones AS d ON r.revierte_id = d.id WHERE d.relacionada_id = v_original.id
    ),
    original AS (
      SELECT sobre_id, sum(monto_centavos) AS suma FROM movimientos_presupuesto WHERE transaccion_id = v_original.id GROUP BY sobre_id
    ),
    devuelto AS (
      SELECT sobre_id, sum(monto_centavos) AS suma FROM movimientos_presupuesto
       WHERE transaccion_id IN (SELECT id FROM devoluciones) GROUP BY sobre_id
    )
    SELECT 1 FROM devuelto LEFT JOIN original USING (sobre_id)
     WHERE devuelto.suma <> 0
       AND (original.suma IS NULL OR sign(devuelto.suma) = sign(original.suma) OR abs(devuelto.suma) > abs(original.suma))
  ) THEN
    RAISE EXCEPTION 'Las devoluciones no pueden regresar más de lo que movió el gasto original en cada cuenta y cada sobre' USING ERRCODE = 'P0113';
  END IF;
  RETURN NULL;
END;
$$;

CREATE CONSTRAINT TRIGGER trg_devolucion_valida
  AFTER INSERT ON transacciones
  DEFERRABLE INITIALLY DEFERRED
  FOR EACH ROW WHEN (NEW.clase = 'devolucion')
  EXECUTE FUNCTION fn_devolucion_valida();

CREATE FUNCTION fn_reversa_sin_devoluciones() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM transacciones AS d
     WHERE d.relacionada_id = NEW.revierte_id
       AND NOT EXISTS (SELECT 1 FROM transacciones AS r WHERE r.revierte_id = d.id)
  ) THEN
    RAISE EXCEPTION 'Un gasto con devoluciones vigentes no se revierte: revierte primero las devoluciones' USING ERRCODE = 'P0114';
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_reversa_sin_devoluciones
  BEFORE INSERT ON transacciones
  FOR EACH ROW WHEN (NEW.clase = 'reversa')
  EXECUTE FUNCTION fn_reversa_sin_devoluciones();
