ALTER TABLE "transacciones" ADD COLUMN "corrige_id" UUID;

ALTER TABLE "transacciones" ADD CONSTRAINT "transacciones_corrige_id_fkey"
  FOREIGN KEY ("corrige_id") REFERENCES "transacciones"("id") ON DELETE RESTRICT ON UPDATE NO ACTION;

CREATE UNIQUE INDEX "transacciones_corrige_id_key" ON "transacciones"("corrige_id");

CREATE OR REPLACE FUNCTION fn_correccion_con_original_deshecha() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.corrige_id IS NOT NULL AND NOT EXISTS (
    SELECT 1 FROM transacciones r WHERE r.revierte_id = NEW.corrige_id AND r.usuario_id = NEW.usuario_id
  ) THEN
    RAISE EXCEPTION 'Una corrección necesita que la original quede deshecha en la misma operación'
      USING ERRCODE = 'P0116';
  END IF;
  IF NEW.corrige_id IS NOT NULL AND NEW.clase = 'reversa' THEN
    RAISE EXCEPTION 'Una reversa no puede ser corrección' USING ERRCODE = 'P0116';
  END IF;
  RETURN NULL;
END;
$$;

CREATE CONSTRAINT TRIGGER trg_correccion_con_original_deshecha
  AFTER INSERT ON "transacciones"
  DEFERRABLE INITIALLY DEFERRED
  FOR EACH ROW EXECUTE FUNCTION fn_correccion_con_original_deshecha();
