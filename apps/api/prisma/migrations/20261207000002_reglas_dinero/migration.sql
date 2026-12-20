ALTER TABLE "movimientos" ADD CONSTRAINT "movimientos_monto_distinto_de_cero" CHECK ("monto_centavos" <> 0);
ALTER TABLE "transacciones" ADD CONSTRAINT "transacciones_descripcion_no_vacia" CHECK (length(trim("descripcion")) > 0);
ALTER TABLE "transacciones" ADD CONSTRAINT "transacciones_reversa_con_origen" CHECK (("clase" = 'reversa') = ("revierte_id" IS NOT NULL));

CREATE FUNCTION fn_transaccion_cuadra() RETURNS trigger
LANGUAGE plpgsql AS $$
DECLARE
  v_transaccion_id uuid := COALESCE(NEW.transaccion_id, OLD.transaccion_id);
  v_cantidad int;
  v_suma bigint;
  v_monedas int;
BEGIN
  SELECT count(*), COALESCE(sum(m.monto_centavos), 0), count(DISTINCT c.moneda)
    INTO v_cantidad, v_suma, v_monedas
    FROM movimientos m
    JOIN cuentas c ON c.id = m.cuenta_id
   WHERE m.transaccion_id = v_transaccion_id;

  IF v_cantidad < 2 THEN
    RAISE EXCEPTION 'Una transacción necesita al menos dos movimientos' USING ERRCODE = 'P0101';
  END IF;
  IF v_suma <> 0 THEN
    RAISE EXCEPTION 'Los movimientos de la transacción suman % en lugar de cero', v_suma USING ERRCODE = 'P0102';
  END IF;
  IF v_monedas > 1 THEN
    RAISE EXCEPTION 'Una transacción no puede mezclar monedas' USING ERRCODE = 'P0103';
  END IF;
  RETURN NULL;
END;
$$;

CREATE CONSTRAINT TRIGGER trg_transaccion_cuadra
  AFTER INSERT ON movimientos
  DEFERRABLE INITIALLY DEFERRED
  FOR EACH ROW EXECUTE FUNCTION fn_transaccion_cuadra();

CREATE FUNCTION fn_transaccion_tiene_movimientos() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM movimientos WHERE transaccion_id = NEW.id) THEN
    RAISE EXCEPTION 'Una transacción necesita al menos dos movimientos' USING ERRCODE = 'P0101';
  END IF;
  RETURN NULL;
END;
$$;

CREATE CONSTRAINT TRIGGER trg_transaccion_tiene_movimientos
  AFTER INSERT ON transacciones
  DEFERRABLE INITIALLY DEFERRED
  FOR EACH ROW EXECUTE FUNCTION fn_transaccion_tiene_movimientos();

CREATE FUNCTION fn_movimiento_del_mismo_usuario() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM transacciones WHERE id = NEW.transaccion_id AND usuario_id = NEW.usuario_id)
     OR NOT EXISTS (SELECT 1 FROM cuentas WHERE id = NEW.cuenta_id AND usuario_id = NEW.usuario_id) THEN
    RAISE EXCEPTION 'El movimiento, su transacción y su cuenta deben ser del mismo usuario' USING ERRCODE = 'P0104';
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_movimiento_del_mismo_usuario
  BEFORE INSERT ON movimientos
  FOR EACH ROW EXECUTE FUNCTION fn_movimiento_del_mismo_usuario();

CREATE FUNCTION fn_movimientos_inmutables() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION 'Los movimientos no se editan ni se borran: se corrigen con una reversa' USING ERRCODE = 'P0105';
END;
$$;

CREATE TRIGGER trg_movimientos_inmutables
  BEFORE UPDATE OR DELETE ON movimientos
  FOR EACH ROW EXECUTE FUNCTION fn_movimientos_inmutables();

CREATE FUNCTION fn_transacciones_inmutables() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'DELETE'
     OR NEW.fecha IS DISTINCT FROM OLD.fecha
     OR NEW.usuario_id IS DISTINCT FROM OLD.usuario_id
     OR NEW.clase IS DISTINCT FROM OLD.clase
     OR NEW.clave_idempotencia IS DISTINCT FROM OLD.clave_idempotencia
     OR NEW.revierte_id IS DISTINCT FROM OLD.revierte_id THEN
    RAISE EXCEPTION 'De una transacción solo se puede cambiar la descripción' USING ERRCODE = 'P0106';
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_transacciones_inmutables
  BEFORE UPDATE OR DELETE ON transacciones
  FOR EACH ROW EXECUTE FUNCTION fn_transacciones_inmutables();
