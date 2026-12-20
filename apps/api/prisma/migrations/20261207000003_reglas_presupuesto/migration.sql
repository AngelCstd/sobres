CREATE EXTENSION IF NOT EXISTS btree_gist;

ALTER TABLE "movimientos_presupuesto" ADD CONSTRAINT "movimientos_presupuesto_monto_distinto_de_cero" CHECK ("monto_centavos" <> 0);
ALTER TABLE "periodos" ADD CONSTRAINT "periodos_rango_valido" CHECK ("termina" >= "inicia");
ALTER TABLE "periodos" ADD CONSTRAINT "periodos_sin_solapes"
  EXCLUDE USING gist ("usuario_id" WITH =, daterange("inicia", "termina", '[]') WITH &&);
ALTER TABLE "sobres" ADD CONSTRAINT "sobres_tarjeta_solo_en_pago_de_tarjeta"
  CHECK (("tipo" = 'pago_tarjeta') = ("cuenta_tarjeta_id" IS NOT NULL));
ALTER TABLE "sobres" ADD CONSTRAINT "sobres_objetivo_no_negativo" CHECK ("monto_objetivo_centavos" >= 0);
CREATE UNIQUE INDEX "sobres_un_por_repartir_por_usuario" ON "sobres"("usuario_id") WHERE "tipo" = 'por_repartir';

CREATE FUNCTION fn_sobre_de_tarjeta_valido() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.cuenta_tarjeta_id IS NOT NULL AND NOT EXISTS (
    SELECT 1 FROM cuentas WHERE id = NEW.cuenta_tarjeta_id AND usuario_id = NEW.usuario_id AND tipo = 'tarjeta'
  ) THEN
    RAISE EXCEPTION 'El Pago de tarjeta debe apuntar a una tarjeta del mismo usuario' USING ERRCODE = 'P0201';
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_sobre_de_tarjeta_valido
  BEFORE INSERT OR UPDATE ON sobres
  FOR EACH ROW EXECUTE FUNCTION fn_sobre_de_tarjeta_valido();

CREATE FUNCTION fn_movimiento_presupuesto_valido() RETURNS trigger
LANGUAGE plpgsql AS $$
DECLARE
  v_cerrado timestamptz;
BEGIN
  SELECT cerrado_en INTO v_cerrado FROM periodos WHERE id = NEW.periodo_id AND usuario_id = NEW.usuario_id;
  IF NOT FOUND OR NOT EXISTS (SELECT 1 FROM sobres WHERE id = NEW.sobre_id AND usuario_id = NEW.usuario_id) THEN
    RAISE EXCEPTION 'El movimiento, su sobre y su periodo deben ser del mismo usuario' USING ERRCODE = 'P0202';
  END IF;
  IF v_cerrado IS NOT NULL THEN
    RAISE EXCEPTION 'No se puede registrar en un periodo cerrado' USING ERRCODE = 'P0203';
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_movimiento_presupuesto_valido
  BEFORE INSERT ON movimientos_presupuesto
  FOR EACH ROW EXECUTE FUNCTION fn_movimiento_presupuesto_valido();

CREATE FUNCTION fn_movimientos_presupuesto_inmutables() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION 'Los movimientos de presupuesto no se editan ni se borran: se corrigen con otro movimiento' USING ERRCODE = 'P0204';
END;
$$;

CREATE TRIGGER trg_movimientos_presupuesto_inmutables
  BEFORE UPDATE OR DELETE ON movimientos_presupuesto
  FOR EACH ROW EXECUTE FUNCTION fn_movimientos_presupuesto_inmutables();

CREATE FUNCTION fn_periodo_cerrado_fijo() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  IF OLD.cerrado_en IS NOT NULL AND (
    NEW.inicia IS DISTINCT FROM OLD.inicia
    OR NEW.termina IS DISTINCT FROM OLD.termina
    OR NEW.cerrado_en IS DISTINCT FROM OLD.cerrado_en
  ) THEN
    RAISE EXCEPTION 'Un periodo cerrado no cambia de fechas ni se reabre' USING ERRCODE = 'P0205';
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_periodo_cerrado_fijo
  BEFORE UPDATE ON periodos
  FOR EACH ROW EXECUTE FUNCTION fn_periodo_cerrado_fijo();
