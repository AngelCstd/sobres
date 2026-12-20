CREATE OR REPLACE FUNCTION fn_periodo_contiguo() RETURNS trigger
LANGUAGE plpgsql AS $$
DECLARE
  v_ultimo date;
BEGIN
  PERFORM 1 FROM perfiles WHERE id = NEW.usuario_id FOR UPDATE;
  IF TG_OP = 'INSERT' THEN
    SELECT max(termina) INTO v_ultimo FROM periodos WHERE usuario_id = NEW.usuario_id;
  ELSE
    SELECT max(termina) INTO v_ultimo FROM periodos WHERE usuario_id = NEW.usuario_id AND id <> NEW.id AND inicia < OLD.inicia;
  END IF;
  IF v_ultimo IS NOT NULL AND NEW.inicia <> v_ultimo + 1 THEN
    RAISE EXCEPTION 'Un periodo debe empezar el día después de que termina el anterior' USING ERRCODE = 'P0209';
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_periodo_contiguo_al_editar
  BEFORE UPDATE OF "inicia" ON periodos
  FOR EACH ROW WHEN (NEW.inicia IS DISTINCT FROM OLD.inicia)
  EXECUTE FUNCTION fn_periodo_contiguo();

CREATE TABLE "reversas_de_grupo" (
  "grupo_id" UUID NOT NULL,
  "reversa_grupo_id" UUID NOT NULL,
  "usuario_id" UUID NOT NULL,
  "fecha" DATE NOT NULL,
  "creada_en" TIMESTAMPTZ(6) NOT NULL DEFAULT now(),
  CONSTRAINT "reversas_de_grupo_pkey" PRIMARY KEY ("grupo_id"),
  CONSTRAINT "reversas_de_grupo_distintos" CHECK ("grupo_id" <> "reversa_grupo_id"),
  CONSTRAINT "reversas_de_grupo_usuario_id_fkey" FOREIGN KEY ("usuario_id") REFERENCES "perfiles"("id") ON DELETE RESTRICT ON UPDATE NO ACTION
);
CREATE UNIQUE INDEX "reversas_de_grupo_reversa_grupo_id_key" ON "reversas_de_grupo"("reversa_grupo_id");
CREATE INDEX "reversas_de_grupo_usuario_id_idx" ON "reversas_de_grupo"("usuario_id");

CREATE FUNCTION fn_reversa_de_grupo_valida() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM movimientos_presupuesto
     WHERE grupo_id = NEW.grupo_id AND usuario_id = NEW.usuario_id AND transaccion_id IS NULL
  ) THEN
    RAISE EXCEPTION 'Solo se deshace un movimiento entre sobres del mismo usuario' USING ERRCODE = 'P0214';
  END IF;
  IF EXISTS (SELECT 1 FROM reversas_de_grupo WHERE reversa_grupo_id = NEW.grupo_id) THEN
    RAISE EXCEPTION 'Una reversa no se deshace' USING ERRCODE = 'P0215';
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_reversa_de_grupo_valida
  BEFORE INSERT ON reversas_de_grupo
  FOR EACH ROW EXECUTE FUNCTION fn_reversa_de_grupo_valida();

CREATE FUNCTION fn_reversas_de_grupo_inmutables() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION 'Una reversa de movimiento entre sobres no se cambia ni se borra' USING ERRCODE = 'P0216';
END;
$$;

CREATE TRIGGER trg_reversas_de_grupo_inmutables
  BEFORE UPDATE OR DELETE ON reversas_de_grupo
  FOR EACH ROW EXECUTE FUNCTION fn_reversas_de_grupo_inmutables();

ALTER TABLE "reversas_de_grupo" ENABLE ROW LEVEL SECURITY;
CREATE POLICY "reversas_de_grupo_leer_propias" ON "reversas_de_grupo" FOR SELECT TO authenticated USING ("usuario_id" = (SELECT auth.uid()));
REVOKE INSERT, UPDATE, DELETE, TRUNCATE ON "reversas_de_grupo" FROM authenticated, anon;
