DO $$
DECLARE
  v_usuarios integer;
BEGIN
  SELECT count(*) INTO v_usuarios
    FROM (SELECT usuario_id FROM periodos WHERE cerrado_en IS NULL GROUP BY usuario_id HAVING count(*) > 1) AS repetidos;
  IF v_usuarios > 0 THEN
    RAISE EXCEPTION '% usuarios tienen más de un periodo abierto: ciérralos desde la API antes de aplicar esta migración', v_usuarios;
  END IF;
END;
$$;

CREATE UNIQUE INDEX "periodos_un_abierto_por_usuario" ON "periodos"("usuario_id") WHERE "cerrado_en" IS NULL;
