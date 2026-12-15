-- Puesta en marcha del aviso «¡Ya está aquí vuestro Ratta Wrapped!».
--
-- NO es una migración: se ejecuta una sola vez, a mano, en el SQL Editor
-- de Supabase, DESPUÉS de aplicar 20261010100000_wrapped.sql y de que la
-- app nueva esté publicada en Vercel (si no, el aviso llegaría a una app
-- que aún no tiene /api/wrapped y se perdería: solo se manda una vez).
--
-- Usa la misma clave de Vault que el Momento Ratta (moment_cron_secret):
-- no hay que crear ni copiar ninguna clave nueva.

-- Cada hora, en el minuto 20. La función solo avisa de 10:00 a 22:59 de
-- Madrid, en diciembre y enero (el Wrapped del año) y en la semana del
-- aniversario (del 6 al 12 de marzo), y una sola vez por edición.
select cron.schedule('ratta-wrapped', '20 * * * *', $$ select public.wrapped_tick(); $$);

-- ---------------------------------------------------------------------
-- Utilidades (opcionales)
-- ---------------------------------------------------------------------
-- Ver qué ediciones ya se avisaron:
--   select edition, sent_at from public.wrapped_announcements order by sent_at desc;
-- Ver las últimas llamadas a la app (código 200 = avisos enviados):
--   select status_code, content, created from net._http_response
--   order by created desc limit 5;
-- Pararlo:
--   select cron.unschedule('ratta-wrapped');
