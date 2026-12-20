DROP POLICY "perfiles_leer_propios" ON "perfiles";
DROP POLICY "perfiles_crear_propios" ON "perfiles";
DROP POLICY "perfiles_editar_propios" ON "perfiles";
CREATE POLICY "perfiles_leer_propios" ON "perfiles" FOR SELECT TO authenticated USING ("id" = (SELECT auth.uid()));
DROP POLICY "cuentas_leer_propios" ON "cuentas";
DROP POLICY "cuentas_crear_propios" ON "cuentas";
DROP POLICY "cuentas_editar_propios" ON "cuentas";
CREATE POLICY "cuentas_leer_propios" ON "cuentas" FOR SELECT TO authenticated USING ("usuario_id" = (SELECT auth.uid()));
DROP POLICY "transacciones_leer_propios" ON "transacciones";
DROP POLICY "transacciones_crear_propios" ON "transacciones";
DROP POLICY "transacciones_editar_propios" ON "transacciones";
CREATE POLICY "transacciones_leer_propios" ON "transacciones" FOR SELECT TO authenticated USING ("usuario_id" = (SELECT auth.uid()));
DROP POLICY "movimientos_leer_propios" ON "movimientos";
DROP POLICY "movimientos_crear_propios" ON "movimientos";
CREATE POLICY "movimientos_leer_propios" ON "movimientos" FOR SELECT TO authenticated USING ("usuario_id" = (SELECT auth.uid()));
DROP POLICY "sobres_leer_propios" ON "sobres";
DROP POLICY "sobres_crear_propios" ON "sobres";
DROP POLICY "sobres_editar_propios" ON "sobres";
CREATE POLICY "sobres_leer_propios" ON "sobres" FOR SELECT TO authenticated USING ("usuario_id" = (SELECT auth.uid()));
DROP POLICY "periodos_leer_propios" ON "periodos";
DROP POLICY "periodos_crear_propios" ON "periodos";
DROP POLICY "periodos_editar_propios" ON "periodos";
CREATE POLICY "periodos_leer_propios" ON "periodos" FOR SELECT TO authenticated USING ("usuario_id" = (SELECT auth.uid()));
DROP POLICY "movimientos_presupuesto_leer_propios" ON "movimientos_presupuesto";
DROP POLICY "movimientos_presupuesto_crear_propios" ON "movimientos_presupuesto";
CREATE POLICY "movimientos_presupuesto_leer_propios" ON "movimientos_presupuesto" FOR SELECT TO authenticated USING ("usuario_id" = (SELECT auth.uid()));
REVOKE INSERT, UPDATE, DELETE, TRUNCATE ON "perfiles", "cuentas", "transacciones", "movimientos", "sobres", "periodos", "movimientos_presupuesto" FROM authenticated, anon;

CREATE OR REPLACE FUNCTION fn_movimiento_presupuesto_valido() RETURNS trigger
LANGUAGE plpgsql AS $$
DECLARE
  v_cerrado timestamptz;
BEGIN
  SELECT cerrado_en INTO v_cerrado FROM periodos WHERE id = NEW.periodo_id AND usuario_id = NEW.usuario_id FOR SHARE;
  IF NOT FOUND OR NOT EXISTS (SELECT 1 FROM sobres WHERE id = NEW.sobre_id AND usuario_id = NEW.usuario_id) THEN
    RAISE EXCEPTION 'El movimiento, su sobre y su periodo deben ser del mismo usuario' USING ERRCODE = 'P0202';
  END IF;
  IF v_cerrado IS NOT NULL THEN
    RAISE EXCEPTION 'No se puede registrar en un periodo cerrado' USING ERRCODE = 'P0203';
  END IF;
  RETURN NEW;
END;
$$;

CREATE FUNCTION fn_cerrar_en_orden() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  IF OLD.cerrado_en IS NULL AND NEW.cerrado_en IS NOT NULL AND EXISTS (
    SELECT 1 FROM periodos
     WHERE usuario_id = NEW.usuario_id AND cerrado_en IS NULL AND inicia < NEW.inicia AND id <> NEW.id
  ) THEN
    RAISE EXCEPTION 'Primero cierra el periodo abierto más antiguo' USING ERRCODE = 'P0206';
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_cerrar_en_orden
  BEFORE UPDATE ON periodos
  FOR EACH ROW EXECUTE FUNCTION fn_cerrar_en_orden();

CREATE FUNCTION fn_revisar_cuadre_de_transaccion(p_transaccion uuid) RETURNS void
LANGUAGE plpgsql AS $$
DECLARE
  v_movimientos integer;
  v_suma numeric;
  v_efectivo numeric;
  v_presupuesto numeric;
BEGIN
  SELECT count(*), COALESCE(sum(monto_centavos), 0) INTO v_movimientos, v_suma FROM movimientos WHERE transaccion_id = p_transaccion;
  IF v_movimientos < 2 OR v_suma <> 0 THEN
    RETURN;
  END IF;
  SELECT COALESCE(sum(m.monto_centavos), 0) INTO v_efectivo
    FROM movimientos AS m JOIN cuentas AS c ON c.id = m.cuenta_id
   WHERE m.transaccion_id = p_transaccion AND c.tipo = 'efectivo';
  SELECT COALESCE(sum(monto_centavos), 0) INTO v_presupuesto FROM movimientos_presupuesto WHERE transaccion_id = p_transaccion;
  IF v_efectivo <> v_presupuesto THEN
    RAISE EXCEPTION 'Los sobres cambian % pero el efectivo y débito cambian %', v_presupuesto, v_efectivo USING ERRCODE = 'P0207';
  END IF;
END;
$$;

CREATE FUNCTION fn_movimiento_cuadra_con_presupuesto() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  PERFORM fn_revisar_cuadre_de_transaccion(NEW.transaccion_id);
  RETURN NULL;
END;
$$;

CREATE CONSTRAINT TRIGGER trg_movimiento_cuadra_con_presupuesto
  AFTER INSERT ON movimientos
  DEFERRABLE INITIALLY DEFERRED
  FOR EACH ROW EXECUTE FUNCTION fn_movimiento_cuadra_con_presupuesto();

CREATE FUNCTION fn_presupuesto_cuadra() RETURNS trigger
LANGUAGE plpgsql AS $$
DECLARE
  v_suma numeric;
BEGIN
  IF NEW.transaccion_id IS NOT NULL THEN
    PERFORM fn_revisar_cuadre_de_transaccion(NEW.transaccion_id);
    RETURN NULL;
  END IF;
  SELECT COALESCE(sum(monto_centavos), 0) INTO v_suma
    FROM movimientos_presupuesto WHERE grupo_id = NEW.grupo_id AND transaccion_id IS NULL;
  IF v_suma <> 0 THEN
    RAISE EXCEPTION 'Los movimientos entre sobres suman % en lugar de cero', v_suma USING ERRCODE = 'P0208';
  END IF;
  RETURN NULL;
END;
$$;

CREATE CONSTRAINT TRIGGER trg_presupuesto_cuadra
  AFTER INSERT ON movimientos_presupuesto
  DEFERRABLE INITIALLY DEFERRED
  FOR EACH ROW EXECUTE FUNCTION fn_presupuesto_cuadra();

CREATE UNIQUE INDEX "cuentas_una_de_sistema_por_tipo" ON "cuentas"("usuario_id", "tipo") WHERE "es_sistema";
ALTER TABLE "perfiles" ADD CONSTRAINT "perfiles_dia_de_pago_valido" CHECK ("dia_de_pago" BETWEEN 1 AND 31);
