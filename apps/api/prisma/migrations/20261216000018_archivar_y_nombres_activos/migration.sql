DROP INDEX IF EXISTS "cuentas_usuario_id_nombre_key";
DROP INDEX IF EXISTS "sobres_usuario_id_nombre_key";
DROP INDEX IF EXISTS "cuentas_nombre_sin_mayusculas_key";
DROP INDEX IF EXISTS "sobres_nombre_sin_mayusculas_key";

CREATE UNIQUE INDEX "cuentas_nombre_activo_key"
  ON "cuentas" ("usuario_id", lower(btrim("nombre")))
  WHERE "archivada_en" IS NULL;

CREATE UNIQUE INDEX "sobres_nombre_activo_key"
  ON "sobres" ("usuario_id", lower(btrim("nombre")))
  WHERE "archivado_en" IS NULL;

CREATE OR REPLACE FUNCTION fn_archivar_sin_saldo() RETURNS trigger
LANGUAGE plpgsql AS $$
DECLARE
  v_saldo numeric;
BEGIN
  IF OLD.archivada_en IS NULL AND NEW.archivada_en IS NOT NULL AND NEW.tipo IN ('efectivo', 'tarjeta', 'persona') THEN
    SELECT COALESCE(sum(monto_centavos), 0) INTO v_saldo FROM movimientos WHERE cuenta_id = NEW.id;
    IF v_saldo <> 0 THEN
      RAISE EXCEPTION 'Solo se archiva una cuenta con saldo en cero' USING ERRCODE = 'P0109';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION fn_cuenta_de_sistema_intacta() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  IF OLD.es_sistema AND (NEW.archivada_en IS DISTINCT FROM OLD.archivada_en OR NEW.nombre IS DISTINCT FROM OLD.nombre) THEN
    RAISE EXCEPTION 'Las cuentas de sistema no se renombran ni se archivan' USING ERRCODE = 'P0115';
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_antes_cuenta_de_sistema_intacta
  BEFORE UPDATE ON cuentas
  FOR EACH ROW EXECUTE FUNCTION fn_cuenta_de_sistema_intacta();

CREATE OR REPLACE FUNCTION fn_sobre_de_sistema_intacto() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  IF OLD.tipo IN ('por_repartir', 'pago_tarjeta') AND NEW.archivado_en IS DISTINCT FROM OLD.archivado_en THEN
    IF OLD.tipo = 'pago_tarjeta' AND EXISTS (
      SELECT 1 FROM cuentas WHERE id = OLD.cuenta_tarjeta_id AND archivada_en IS NOT DISTINCT FROM NEW.archivado_en
    ) THEN
      RETURN NEW;
    END IF;
    RAISE EXCEPTION 'Por repartir y los Pagos de tarjeta no se archivan solos' USING ERRCODE = 'P0213';
  END IF;
  IF OLD.tipo = 'por_repartir' AND NEW.nombre IS DISTINCT FROM OLD.nombre THEN
    RAISE EXCEPTION 'Por repartir no se renombra' USING ERRCODE = 'P0213';
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_antes_sobre_de_sistema_intacto
  BEFORE UPDATE ON sobres
  FOR EACH ROW EXECUTE FUNCTION fn_sobre_de_sistema_intacto();
