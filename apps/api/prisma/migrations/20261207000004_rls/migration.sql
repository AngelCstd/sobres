ALTER TABLE "perfiles" ENABLE ROW LEVEL SECURITY;
CREATE POLICY "perfiles_leer_propios" ON "perfiles" FOR SELECT TO authenticated USING ("id" = auth.uid());
CREATE POLICY "perfiles_crear_propios" ON "perfiles" FOR INSERT TO authenticated WITH CHECK ("id" = auth.uid());
CREATE POLICY "perfiles_editar_propios" ON "perfiles" FOR UPDATE TO authenticated USING ("id" = auth.uid()) WITH CHECK ("id" = auth.uid());

ALTER TABLE "cuentas" ENABLE ROW LEVEL SECURITY;
CREATE POLICY "cuentas_leer_propios" ON "cuentas" FOR SELECT TO authenticated USING ("usuario_id" = auth.uid());
CREATE POLICY "cuentas_crear_propios" ON "cuentas" FOR INSERT TO authenticated WITH CHECK ("usuario_id" = auth.uid());
CREATE POLICY "cuentas_editar_propios" ON "cuentas" FOR UPDATE TO authenticated USING ("usuario_id" = auth.uid()) WITH CHECK ("usuario_id" = auth.uid());

ALTER TABLE "transacciones" ENABLE ROW LEVEL SECURITY;
CREATE POLICY "transacciones_leer_propios" ON "transacciones" FOR SELECT TO authenticated USING ("usuario_id" = auth.uid());
CREATE POLICY "transacciones_crear_propios" ON "transacciones" FOR INSERT TO authenticated WITH CHECK ("usuario_id" = auth.uid());
CREATE POLICY "transacciones_editar_propios" ON "transacciones" FOR UPDATE TO authenticated USING ("usuario_id" = auth.uid()) WITH CHECK ("usuario_id" = auth.uid());

ALTER TABLE "movimientos" ENABLE ROW LEVEL SECURITY;
CREATE POLICY "movimientos_leer_propios" ON "movimientos" FOR SELECT TO authenticated USING ("usuario_id" = auth.uid());
CREATE POLICY "movimientos_crear_propios" ON "movimientos" FOR INSERT TO authenticated WITH CHECK ("usuario_id" = auth.uid());

ALTER TABLE "sobres" ENABLE ROW LEVEL SECURITY;
CREATE POLICY "sobres_leer_propios" ON "sobres" FOR SELECT TO authenticated USING ("usuario_id" = auth.uid());
CREATE POLICY "sobres_crear_propios" ON "sobres" FOR INSERT TO authenticated WITH CHECK ("usuario_id" = auth.uid());
CREATE POLICY "sobres_editar_propios" ON "sobres" FOR UPDATE TO authenticated USING ("usuario_id" = auth.uid()) WITH CHECK ("usuario_id" = auth.uid());

ALTER TABLE "periodos" ENABLE ROW LEVEL SECURITY;
CREATE POLICY "periodos_leer_propios" ON "periodos" FOR SELECT TO authenticated USING ("usuario_id" = auth.uid());
CREATE POLICY "periodos_crear_propios" ON "periodos" FOR INSERT TO authenticated WITH CHECK ("usuario_id" = auth.uid());
CREATE POLICY "periodos_editar_propios" ON "periodos" FOR UPDATE TO authenticated USING ("usuario_id" = auth.uid()) WITH CHECK ("usuario_id" = auth.uid());

ALTER TABLE "movimientos_presupuesto" ENABLE ROW LEVEL SECURITY;
CREATE POLICY "movimientos_presupuesto_leer_propios" ON "movimientos_presupuesto" FOR SELECT TO authenticated USING ("usuario_id" = auth.uid());
CREATE POLICY "movimientos_presupuesto_crear_propios" ON "movimientos_presupuesto" FOR INSERT TO authenticated WITH CHECK ("usuario_id" = auth.uid());
