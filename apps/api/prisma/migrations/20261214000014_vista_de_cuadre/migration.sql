CREATE VIEW "descuadre_por_usuario" WITH (security_invoker = true) AS
SELECT p."id" AS "usuario_id",
       COALESCE((SELECT sum(mp."monto_centavos") FROM "movimientos_presupuesto" AS mp WHERE mp."usuario_id" = p."id"), 0)
       - COALESCE((
           SELECT sum(m."monto_centavos")
             FROM "movimientos" AS m JOIN "cuentas" AS c ON c."id" = m."cuenta_id"
            WHERE m."usuario_id" = p."id" AND c."tipo" = 'efectivo'
         ), 0) AS "descuadre_centavos"
  FROM "perfiles" AS p;

REVOKE ALL ON "descuadre_por_usuario" FROM anon, authenticated;
GRANT SELECT ON "descuadre_por_usuario" TO authenticated;
