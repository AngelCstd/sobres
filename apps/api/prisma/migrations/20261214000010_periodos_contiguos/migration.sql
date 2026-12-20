CREATE FUNCTION fn_periodo_contiguo() RETURNS trigger
LANGUAGE plpgsql AS $$
DECLARE
  v_ultimo date;
BEGIN
  PERFORM 1 FROM perfiles WHERE id = NEW.usuario_id FOR UPDATE;
  SELECT max(termina) INTO v_ultimo FROM periodos WHERE usuario_id = NEW.usuario_id;
  IF v_ultimo IS NOT NULL AND NEW.inicia <> v_ultimo + 1 THEN
    RAISE EXCEPTION 'Un periodo nuevo debe empezar el día después de que termina el último' USING ERRCODE = 'P0209';
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_periodo_contiguo
  BEFORE INSERT ON periodos
  FOR EACH ROW EXECUTE FUNCTION fn_periodo_contiguo();
